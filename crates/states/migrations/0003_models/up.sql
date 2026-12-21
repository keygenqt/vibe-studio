CREATE TABLE models (
    id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
    provider_id INTEGER NOT NULL REFERENCES providers(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    params TEXT,
    context_length INTEGER,
    capabilities TEXT,
    display_name TEXT NOT NULL,
    system_prompt TEXT NOT NULL,
    -- NULL = not sent, the provider default applies; the value is
    -- the user's choice, restored from the catalog on re-enable
    temperature REAL,
    seed INTEGER,
    top_p REAL,
    top_k INTEGER,
    min_p REAL,
    stop TEXT NOT NULL,
    num_ctx INTEGER,
    num_predict INTEGER,
    effort TEXT,
    reasoning_max_tokens INTEGER,
    think BOOLEAN,
    UNIQUE(provider_id, name)
);
