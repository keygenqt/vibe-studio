CREATE TABLE prompts (
    id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
    key TEXT UNIQUE NOT NULL,
    -- NULL = the embedded default; a stored text (even empty) is
    -- used as is; the custom rows must not be blank
    text TEXT,
    -- the row kind: 'global' | 'system' | 'custom'
    kind TEXT NOT NULL,
    position INTEGER NOT NULL DEFAULT 0
);

-- the app rows are born with the NULL text: the app reads the
-- embedded default until the user overrides it
INSERT INTO prompts (key, text, kind, position) VALUES ('app_global', NULL, 'global', 1);
INSERT INTO prompts (key, text, kind, position) VALUES ('app_translate', NULL, 'system', 2);
INSERT INTO prompts (key, text, kind, position) VALUES ('app_summary', NULL, 'system', 3);
INSERT INTO prompts (key, text, kind, position) VALUES ('app_compress', NULL, 'system', 4);
INSERT INTO prompts (key, text, kind, position) VALUES ('app_chat_name', NULL, 'system', 5);
