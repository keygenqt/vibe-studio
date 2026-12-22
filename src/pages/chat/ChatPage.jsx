/*
 * SPDX-FileCopyrightText: 2026 Vitaliy Zarubin <keygenqt@yandex.ru>
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * TAGS: ['components']
 * INFO: The chat page: the message history and the composer draft.
 */
import * as React from 'react'
import { useParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { Chip, Stack } from '@mui/material'
import DeleteSweep from '@mui/icons-material/DeleteSweep'

import { AttachmentChip } from './components'
import { DeleteDialog } from '../components/dialogs'
import { OutletLayout, ScrollLayout } from '../../layouts'
import {
  AppMethod,
  ChatMethod,
  GroupsChatMethod,
  UiMethod,
  useChats,
  useChat,
  useComposer,
  useGroupsChat,
  useModels,
  usePrompts,
  useSettings,
  useStream,
  useTranslate,
  WorkspaceMethod,
} from '../../core'
import { CHAT_INPUT_SIZE_MIN } from '../../constants'
import { AppUtils } from '../../utils'
import { scrollToBottom, scrollToTop, watchBottom, watchOverflow } from '../../init'
import { useBubbleSteps } from './hooks/useBubbleSteps'
import { useCacheReset } from './hooks/useCacheReset'

import { ChatTitleView } from './elements/ChatTitleView'
import { ContextLimitView } from './elements/ContextLimitView'
import { CompressBubble } from './elements/CompressBubble'
import { UserBubble } from './elements/UserBubble'
import { ModelBubble } from './elements/ModelBubble'
import { InputView } from './elements/InputView'

export function ChatPage() {
  const { chatId } = useParams()
  const { t, i18n } = useTranslation()
  const cid = Number(chatId)
  const { ready: chatsReady } = useChats()
  const { groupsChat, ready: groupsReady } = useGroupsChat()
  const { models } = useModels()
  const { prompts } = usePrompts()
  const { settings } = useSettings()
  const { chat, stats, history, ready: chatReady, error: chatError } = useChat({ chatId: cid })
  const { draft, chatAttachments } = useComposer({ chatId: cid })
  const { stream, streaming } = useStream(cid)
  const { translateStream } = useTranslate()
  // the sending flags by chat: the page survives the chat switch —
  // a send in one chat must not hold the composer of another
  const [sendings, setSendings] = React.useState({})
  const sending = sendings[cid] ?? false
  // the pending confirmation: {action: 'delete' | 'resend', messageId}
  const [confirm, setConfirm] = React.useState(null)
  // the clear-all confirmation: the wipe touches the whole draft set
  const [confirmClear, setConfirmClear] = React.useState(false)
  // the group's model: the capability badges near the quick actions
  // and the vision gate of the attachments
  const group = (groupsChat ?? []).find(item => item.id === chat?.groupChatId) ?? null
  // the custom prompts of the quick menu: the stored order
  const customPrompts = (prompts ?? []).filter(prompt => prompt.kind === 'custom')
  const groupModel = (models ?? []).find(item => item.id === group?.modelId) ?? null
  // the model accepts images: the image attachments pass the gate
  const vision = groupModel?.capabilities?.input_vision === true
  // the composer writes live in the block; the send is a page gesture
  const setDraft = value => ChatMethod.setDraft(value)
  // the per-file attachment limit in bytes: the gate and the chip tint
  const attachmentLimitBytes = settings.chatAttachmentLimit * 1024 * 1024
  // the draft item size: the file size from Rust, the clipboard
  // image from its base64 length
  const attachmentSize = item =>
    item.kind === 'file' ? (item.size ?? 0) : Math.round((item.png.length * 3) / 4)
  const attachmentName = item => (item.kind === 'file' ? item.path.split('/').pop() : 'image.png')
  // the rejection reason of one draft item: over the limit, content
  // the send cannot carry, an image for a non-vision model
  const attachmentReason = item => {
    const isImage = item.kind === 'image' || item.mime?.startsWith('image/')
    if (attachmentSize(item) > attachmentLimitBytes) return 'too_large'
    if (item.kind === 'file' && !item.supported) return 'unsupported'
    if (isImage && !vision) return 'no_vision'
    return null
  }
  // the attachment gate: rejected items never enter the draft — the
  // rest is added, the toast names the rejected by their reasons
  const addAttachments = items => {
    const rejected = { too_large: [], unsupported: [], no_vision: [] }
    const passed = []
    items.forEach(item => {
      const reason = attachmentReason(item)
      if (reason == null) {
        passed.push(item)
      } else {
        rejected[reason].push(attachmentName(item))
      }
    })
    const groups = [
      ['chat.t_attachments_too_large', rejected.too_large],
      ['chat.t_attachments_unsupported', rejected.unsupported],
      ['chat.t_attachments_no_vision', rejected.no_vision],
    ].filter(([, files]) => files.length > 0)
    // the snackbar holds one message: the reason groups share it
    if (groups.length > 0) {
      UiMethod.showErrorMessage(
        groups.map(([key, files]) => t(key, { files: files.join(', ') })).join(' ')
      )
    }
    if (passed.length > 0) ChatMethod.addAttachments(cid, passed)
  }
  const removeAttachment = item => ChatMethod.removeAttachment(cid, item)
  const clearAttachments = () => ChatMethod.clearAttachments(cid)
  const send = (translate, expandLinks) => {
    setSendings(current => ({ ...current, [cid]: true }))
    // clear input data
    WorkspaceMethod.save({ chatInputSize: CHAT_INPUT_SIZE_MIN })
    // scroll to bottom chat
    scrollToBottom(scrollKey)
    // send data
    ChatMethod.sendMessage(cid, draft, translate, expandLinks, chatAttachments)
      .catch(err => UiMethod.showErrorMessage(String(err)))
      .finally(() => setSendings(current => ({ ...current, [cid]: false })))
  }
  const stop = () => ChatMethod.cancelSend(cid)
  const remove = messageId => ChatMethod.deleteMessage(cid, messageId)
  const copyMessage = messageId => ChatMethod.copyMessage(cid, messageId)
  const downloadMessage = messageId => ChatMethod.downloadMessage(cid, messageId)
  const resend = messageId => ChatMethod.resendMessage(cid, messageId)
  // one open per gesture: the command resolves in ms — an in-flight
  // guard never overlaps, the time window is the only lockout
  const openAt = React.useRef(new Map())
  // the stored file opens with the OS: the failure surfaces in the toast
  const openAttachment = attachmentId => {
    const now = Date.now()
    if (now - (openAt.current.get(attachmentId) ?? 0) < 750) return
    openAt.current.set(attachmentId, now)
    ChatMethod.openAttachment(attachmentId).catch(err => UiMethod.showErrorMessage(String(err)))
  }
  // the translation view shows the stored one, an empty column
  // generates once — the errors surface in the view
  const translate = messageId => ChatMethod.translateMessage(cid, messageId)
  // the picker answers with the selected paths or null on the cancel
  const onAttach = () =>
    AppMethod.dialogOpenFiles()
      .then(paths => paths && AppMethod.attachmentItems(paths).then(addAttachments))
      .catch(console.error)
  // the message text size: the store resolves the untouched value
  const fontSize = settings.appearanceChatFontSize
  // the translate actions live only with the translation model set
  const canTranslate = settings.translationModel !== null
  // the summary view lives only with the light task model set: the
  // summary is its job
  const canSummarize = settings.tasksModelLight !== null
  const setShowType = (messageId, showType) =>
    ChatMethod.setMessageShowType(cid, messageId, showType)
  const setCollapsed = (messageId, collapsed) =>
    ChatMethod.setMessageCollapsed(cid, messageId, collapsed)
  // the newest progress row owns the live stream
  const progressRow = (history ?? []).findLast(item => item.status === 'progress') ?? null
  // the running compress: the history hides, the attempt paints alone
  const compressAttempt =
    (history ?? []).find(item => item.messageType === 'compress' && item.status === 'progress') ??
    null

  // the context limit plate: the measured context of each answer
  // (full input) — the plate paints after the first answer whose
  // call crossed the limit
  const contextLimitId = React.useMemo(() => {
    if (!history || !settings.chatContextLimit) return null
    const limit = settings.chatContextLimit * 1000
    const crossed = history.find(
      message => message.messageType === 'assistant' && message.tokensFullInput > limit
    )
    return crossed?.id ?? null
  }, [history, settings.chatContextLimit])

  // the chat opens at the bottom: this many last messages render
  // markdown at once — the rest upgrade lazily on the scroll up
  const VISIBLE_TAIL = 4

  // the cache reset flag: the stats line paints red when the fresh
  // answer's cache share collapsed
  const cacheReset = useCacheReset(cid, history)

  // the per-chat scroll key: the follow state and the saved position
  const scrollKey = `chat.history:${cid}`
  // the follow state of the history: the down button reads it
  const [atBottom, setAtBottom] = React.useState(true)
  React.useEffect(() => watchBottom(scrollKey, setAtBottom), [scrollKey])
  // the history overflow: the up button lives only with a scroll zone
  const [overflow, setOverflow] = React.useState(false)
  React.useEffect(() => watchOverflow(scrollKey, setOverflow), [scrollKey])
  // the bubble steps: the edge flags and the walk by bubbles
  const { canStepUp, canStepDown, stepUp, stepDown } = useBubbleSteps(
    scrollKey,
    groupsReady && chatsReady && chatReady
  )

  const viewMessage = message => ({
    ...message,
    author: message.model ?? t('chat.t_you'),
    time: AppUtils.formatTime(i18n.language, message.createdAt),
  })

  const renderMessage = (message, key, immediate = false) => {
    const view = viewMessage(message)
    return message.messageType === 'compress' ? (
      <CompressBubble
        key={key}
        message={{
          ...view,
          // the live snapshots paint the growing attempt only: the
          // finished base never merges — a send's stream belongs to
          // the answer bubble, not to the context
          text: message.status === 'progress' ? (stream?.text ?? message.text) : message.text,
          thinking:
            message.status === 'progress'
              ? (stream?.thinking ?? message.thinking)
              : message.thinking,
        }}
        fontSize={fontSize}
        immediate={immediate}
        onCopy={copyMessage}
        onDownload={downloadMessage}
        onDelete={() => setConfirm({ action: 'delete', messageId: message.id })}
        onShowType={setShowType}
        onSetCollapsed={setCollapsed}
      />
    ) : message.messageType === 'user' ? (
      <UserBubble
        key={key}
        message={view}
        fontSize={fontSize}
        onCopy={copyMessage}
        onDownload={downloadMessage}
        onRefresh={() => setConfirm({ action: 'resend', messageId: message.id })}
        onDelete={() => setConfirm({ action: 'delete', messageId: message.id })}
        onShowType={setShowType}
        onSetCollapsed={setCollapsed}
        onOpen={openAttachment}
      />
    ) : (
      <ModelBubble
        key={key}
        message={view}
        fontSize={fontSize}
        immediate={immediate}
        chatId={cid}
        translation={
          translateStream && translateStream.messageId === message.id
            ? translateStream.text
            : message.translate
        }
        translating={translateStream?.messageId === message.id}
        onTranslate={canTranslate ? translate : undefined}
        onCopy={copyMessage}
        onDownload={downloadMessage}
        onDelete={() => setConfirm({ action: 'delete', messageId: message.id })}
        onShowType={setShowType}
        canSummarize={canSummarize}
        onSetCollapsed={setCollapsed}
      />
    )
  }

  return (
    <OutletLayout
      ready={groupsReady && chatsReady && chatReady}
      error={chatReady ? null : chatError}
      sx={{
        flexGrow: 1,
        minWidth: 0,
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
      }}
    >
      {chat && (
        <>
          <ChatTitleView
            name={t(chat.name)}
            canStepUp={canStepUp}
            onStepUp={stepUp}
            canStepDown={canStepDown}
            onStepDown={stepDown}
            canScrollDown={!atBottom}
            onScrollDown={() => scrollToBottom(scrollKey)}
            canScrollUp={atBottom && overflow}
            onScrollUp={() => scrollToTop(scrollKey)}
            canRename={(history ?? []).length > 0 && settings.tasksModelLight !== null}
            onRegenerate={() => GroupsChatMethod.chatRegenerateName(cid)}
            onRename={name => GroupsChatMethod.chatRename(cid, name)}
            canCompress={(history ?? []).length > 0}
            hasTaskModel={settings.tasksModelHeavy !== null}
            onCompress={useTaskModel => ChatMethod.compressMessage(cid, useTaskModel)}
          />
          <ScrollLayout
            scrollKey={scrollKey}
            follow
            ready={chatReady}
            sx={{ flexGrow: 1, flexShrink: 1, flexBasis: 0, minHeight: 150 }}
          >
            <Stack
              spacing={1.5}
              sx={{
                WebkitUserSelect: 'text !important',
                userSelect: 'text !important',
                '& *': {
                  WebkitUserSelect: 'text !important',
                  userSelect: 'text !important',
                },
              }}
            >
              {compressAttempt ? (
                // the running compress: the history hides, the attempt shows
                renderMessage(compressAttempt, 'message-compress', true)
              ) : (
                <>
                  {/* the progress row renders only uncovered by the live
                    bubble — the gap and the duplicate are both gone */}
                  {(history ?? [])
                    .filter(message => message.status !== 'progress' || !stream)
                    .map((message, index, list) => (
                      <React.Fragment key={`message-${message.id}`}>
                        {renderMessage(
                          message,
                          `message-${message.id}`,
                          index >= list.length - VISIBLE_TAIL
                        )}
                        {message.id === contextLimitId && (
                          <ContextLimitView limit={settings.chatContextLimit} />
                        )}
                      </React.Fragment>
                    ))}
                  {stream &&
                    progressRow &&
                    renderMessage(
                      {
                        id: progressRow?.id ?? -1,
                        messageType: 'assistant',
                        provider: progressRow?.provider ?? null,
                        model: progressRow?.model ?? null,
                        status: 'progress',
                        showType: progressRow?.showType ?? 'text',
                        text: stream.text,
                        thinking: stream.thinking,
                        createdAt: progressRow?.createdAt ?? Date.now(),
                      },
                      'message-stream',
                      true
                    )}
                </>
              )}
            </Stack>
          </ScrollLayout>

          <InputView
            draft={draft}
            setDraft={setDraft}
            send={(translate, expandLinks) => {
              // the running compress owns the chat: the send waits
              if (!compressAttempt) send(translate, expandLinks)
            }}
            sending={sending}
            streaming={streaming}
            stop={stop}
            onAttach={onAttach}
            addAttachments={addAttachments}
            chatAttachments={chatAttachments}
            prompts={customPrompts}
            canTranslate={canTranslate}
            groupModel={groupModel}
            stats={stats}
            contextLimit={settings.chatContextLimit}
            cacheReset={cacheReset}
            chatId={cid}
          />

          {chatAttachments.length > 0 && (
            // the attachments bar: a scroll zone — long lists scroll inside the cap
            <ScrollLayout
              scrollKey={`chat.attachments:${cid}`}
              sx={{
                flexGrow: 0,
                flexShrink: 1,
                minHeight: 48,
                maxHeight: '30%',
              }}
            >
              <Stack direction={'row'} spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
                <Chip
                  size={'small'}
                  variant={'outlined'}
                  icon={<DeleteSweep sx={{ fontSize: 12 }} />}
                  label={t('chat.t_attachments_clear')}
                  onClick={() => setConfirmClear(true)}
                  sx={{ p: 1 }}
                />
                {chatAttachments.map((attachment, index) => (
                  <AttachmentChip
                    key={index}
                    attachment={
                      attachment.kind === 'file'
                        ? {
                            name: attachment.path.split('/').pop(),
                            source: attachment.path,
                            mime: attachment.mime ?? null,
                            size: attachment.size ?? null,
                          }
                        : {
                            name: 'image.png',
                            mime: 'image/png',
                            size: Math.round((attachment.png.length * 3) / 4),
                          }
                    }
                    limitBytes={attachmentLimitBytes}
                    onDelete={() => removeAttachment(attachment)}
                  />
                ))}
              </Stack>
            </ScrollLayout>
          )}
          <DeleteDialog
            open={confirm !== null}
            title={t(
              confirm?.action === 'resend'
                ? 'chat.t_message_resend_title'
                : 'chat.t_message_delete_title'
            )}
            text={t(
              confirm?.action === 'resend'
                ? 'chat.t_message_resend_text'
                : 'chat.t_message_delete_text'
            )}
            confirmText={confirm?.action === 'resend' ? t('chat.t_message_resend') : undefined}
            onCancel={() => setConfirm(null)}
            onConfirm={() => {
              if (confirm?.action === 'resend') resend(confirm.messageId)
              if (confirm?.action === 'delete') remove(confirm.messageId)
              setConfirm(null)
            }}
          />
          <DeleteDialog
            open={confirmClear}
            title={t('chat.t_attachments_clear_title')}
            text={t('chat.t_attachments_clear_text')}
            confirmText={t('chat.t_attachments_clear')}
            onCancel={() => setConfirmClear(false)}
            onConfirm={() => {
              clearAttachments()
              setConfirmClear(false)
            }}
          />
        </>
      )}
    </OutletLayout>
  )
}
