// SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
// SPDX-License-Identifier: AGPL-3.0-or-later
// TAGS: ['states']
// INFO: The chat_attachments table: message attachments with the stored bytes.

use anyhow::Result;
use anyhow::anyhow;
use diesel::prelude::*;
use diesel::sqlite::SqliteConnection;

use crate::Store;

/// The attachment content kind, resolved at the insert. Serialized
/// lowercase; an unknown stored value reads as `Text` — broken data
/// must not pass for a normal attachment.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ChatAttachmentKind {
    /// A text file; `source` carries its path.
    Text,
    /// A fetched text page; `source` carries the URL — the row stays
    /// prompt-internal, the shell never renders it.
    TextUrl,
    /// An image file or a clipboard image; `source` carries the file
    /// path, `None` = clipboard.
    Image,
    /// A fetched image page; `source` carries the URL — the row stays
    /// prompt-internal, the shell never renders it.
    ImageUrl,
}

impl ChatAttachmentKind {
    /// The string form stored in the `kind` column.
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Text => "text",
            Self::TextUrl => "text_url",
            Self::Image => "image",
            Self::ImageUrl => "image_url",
        }
    }

    /// Parses the stored string; an unknown value falls back to `Text`.
    pub fn from_value(value: &str) -> Self {
        match value {
            "text_url" => Self::TextUrl,
            "image" => Self::Image,
            "image_url" => Self::ImageUrl,
            _ => Self::Text,
        }
    }
}

/// A file attached to a user message. The bytes never leave the
/// crate: the wire carries the metadata, the prompt reads the bytes
/// through the blob access.
#[derive(Debug, Clone, PartialEq)]
pub struct ChatAttachmentData {
    /// Row id; `None` = not stored yet.
    pub id: Option<i32>,
    /// Id of the message the attachment belongs to.
    pub message_id: i32,
    /// The original file name; a url attachment carries the domain.
    pub name: String,
    /// The content origin: the file path or the fetched URL; `None`
    /// = clipboard image.
    pub source: Option<String>,
    /// The content kind resolved at the insert.
    pub kind: ChatAttachmentKind,
    /// The MIME type resolved by the content sniff.
    pub mime: String,
    /// Size of the stored content, bytes.
    pub size: i32,
}

diesel::table! {
    chat_attachments (id) {
        id -> Integer,
        message_id -> Integer,
        name -> Text,
        source -> Nullable<Text>,
        kind -> Text,
        mime -> Text,
        size -> Integer,
        data -> Blob,
    }
}

/// The stored bytes of one attachment with its name and kind:
/// everything the prompt builder needs.
#[derive(Debug, Clone)]
pub struct ChatAttachmentBlob {
    /// The original file name; a url attachment carries the domain.
    pub name: String,
    /// The content origin: the file path or the fetched URL; `None`
    /// = clipboard image.
    pub source: Option<String>,
    /// The content kind resolved at the insert.
    pub kind: ChatAttachmentKind,
    /// The MIME type resolved by the content sniff.
    pub mime: String,
    /// The stored content.
    pub data: Vec<u8>,
}

/// Validated attachment content, ready to store. The bytes are the
/// single source for the prompt — the original file is never re-read.
#[derive(Debug, Clone)]
pub struct ChatAttachmentNewData {
    /// The original file name; a url attachment carries the domain.
    pub name: String,
    /// The content origin: the file path or the fetched URL; `None`
    /// = clipboard image.
    pub source: Option<String>,
    /// The content kind resolved at the insert.
    pub kind: ChatAttachmentKind,
    /// The MIME type resolved by the content sniff.
    pub mime: String,
    /// Size of the content, bytes.
    pub size: i32,
    /// The content itself.
    pub data: Vec<u8>,
}

/// Insert values: the id is owned by SQLite, the message link comes
/// from the insert call.
#[derive(Debug, Clone, Insertable)]
#[diesel(table_name = chat_attachments)]
struct ChatAttachmentInsert {
    message_id: i32,
    name: String,
    source: Option<String>,
    kind: String,
    mime: String,
    size: i32,
    data: Vec<u8>,
}

impl Store {
    /// Metadata of the attachments of the given messages, in id
    /// order — the wire never carries the bytes.
    pub(crate) fn get_chat_attachments(&self, message_ids: &[i32]) -> Result<Vec<ChatAttachmentData>> {
        if message_ids.is_empty() {
            return Ok(Vec::new());
        }
        let mut conn = self.lock();
        // metadata only — the bytes never leave the store on the wire
        let rows: Vec<(i32, i32, String, Option<String>, String, String, i32)> = chat_attachments::table
            .filter(chat_attachments::message_id.eq_any(message_ids))
            .order_by(chat_attachments::id.asc())
            .select((
                chat_attachments::id,
                chat_attachments::message_id,
                chat_attachments::name,
                chat_attachments::source,
                chat_attachments::kind,
                chat_attachments::mime,
                chat_attachments::size,
            ))
            .load(&mut *conn)?;
        Ok(rows
            .into_iter()
            .map(|(id, message_id, name, source, kind, mime, size)| ChatAttachmentData {
                id: Some(id),
                message_id,
                name,
                source,
                kind: ChatAttachmentKind::from_value(&kind),
                mime,
                size,
            })
            .collect())
    }

    /// Inserts the validated attachments over the given connection —
    /// the transaction in `chat_history` shares it with the message
    /// insert.
    pub(crate) fn insert_chat_attachments(
        conn: &mut SqliteConnection,
        message_id: i32,
        rows: &[ChatAttachmentNewData],
    ) -> Result<()> {
        if rows.is_empty() {
            return Ok(());
        }
        let values: Vec<ChatAttachmentInsert> = rows
            .iter()
            .map(|row| ChatAttachmentInsert {
                message_id,
                name: row.name.clone(),
                source: row.source.clone(),
                kind: row.kind.as_str().to_string(),
                mime: row.mime.clone(),
                size: row.size,
                data: row.data.clone(),
            })
            .collect();
        diesel::insert_into(chat_attachments::table)
            .values(&values)
            .execute(conn)?;
        Ok(())
    }

    /// The stored bytes of one message's attachments, in id order —
    /// the prompt is built from what is stored, never re-read.
    pub(crate) fn get_chat_attachment_blobs(&self, message_id: i32) -> Result<Vec<ChatAttachmentBlob>> {
        let mut conn = self.lock();
        let rows: Vec<(String, Option<String>, String, String, Vec<u8>)> = chat_attachments::table
            .filter(chat_attachments::message_id.eq(message_id))
            .order_by(chat_attachments::id.asc())
            .select((
                chat_attachments::name,
                chat_attachments::source,
                chat_attachments::kind,
                chat_attachments::mime,
                chat_attachments::data,
            ))
            .load(&mut *conn)?;
        Ok(rows
            .into_iter()
            .map(|(name, source, kind, mime, data)| ChatAttachmentBlob {
                name,
                source,
                kind: ChatAttachmentKind::from_value(&kind),
                mime,
                data,
            })
            .collect())
    }

    /// The stored bytes of one attachment by its id — the source for
    /// the temp copy; a missing row is an error.
    pub(crate) fn get_chat_attachment_blob(&self, id: i32) -> Result<ChatAttachmentBlob> {
        let mut conn = self.lock();
        let (name, source, kind, mime, data): (String, Option<String>, String, String, Vec<u8>) =
            chat_attachments::table
                .find(id)
                .select((
                    chat_attachments::name,
                    chat_attachments::source,
                    chat_attachments::kind,
                    chat_attachments::mime,
                    chat_attachments::data,
                ))
                .first(&mut *conn)
                .optional()?
                .ok_or_else(|| anyhow!("Attachment {id} not found."))?;
        Ok(ChatAttachmentBlob {
            name,
            source,
            kind: ChatAttachmentKind::from_value(&kind),
            mime,
            data,
        })
    }
}
