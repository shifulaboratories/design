CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL) STRICT;

CREATE TABLE people (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('owner', 'editor', 'member', 'viewer')),
  created_at INTEGER NOT NULL
) STRICT;

-- Browser sessions, invitation links and access keys. Only a hash of each is kept.
CREATE TABLE keys (
  hash TEXT PRIMARY KEY,
  id TEXT NOT NULL UNIQUE,
  person TEXT NOT NULL REFERENCES people (id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('session', 'invite', 'key')),
  label TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  expires_at INTEGER
) STRICT;
CREATE INDEX keys_person ON keys (person, kind);

CREATE TABLE sign_in_failures (address TEXT NOT NULL, at INTEGER NOT NULL) STRICT;
CREATE INDEX sign_in_failures_at ON sign_in_failures (address, at);

-- What is in the library. `data` is JSON: code for a component, tokens for a style, text for a skill or guide.
CREATE TABLE items (
  name TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('component', 'style', 'skill', 'guide')),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  tags TEXT NOT NULL DEFAULT '[]',
  data TEXT NOT NULL,
  source TEXT,
  license TEXT,
  -- 1 when it may be shown and given to people outside the company.
  shareable INTEGER NOT NULL DEFAULT 0,
  removed INTEGER NOT NULL DEFAULT 0,
  version INTEGER NOT NULL DEFAULT 1,
  updated_at INTEGER NOT NULL,
  updated_by TEXT NOT NULL
) STRICT;
CREATE INDEX items_kind ON items (removed, kind);

-- Every state each item has been in, so any change can be undone.
CREATE TABLE versions (
  name TEXT NOT NULL,
  version INTEGER NOT NULL,
  action TEXT NOT NULL,
  snapshot TEXT NOT NULL,
  at INTEGER NOT NULL,
  by TEXT NOT NULL,
  PRIMARY KEY (name, version)
) STRICT;

CREATE TABLE suggestions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  action TEXT NOT NULL CHECK (action IN ('save', 'remove')),
  names TEXT NOT NULL,
  payload TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  by TEXT NOT NULL,
  at INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'accepted', 'declined')),
  decided_by TEXT
) STRICT;
