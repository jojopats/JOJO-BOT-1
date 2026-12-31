CREATE TABLE IF NOT EXISTS account_snapshot (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  balance REAL NOT NULL,
  equity REAL NOT NULL,
  currency TEXT NOT NULL,
  margin REAL,
  free_margin REAL,
  positions INTEGER NOT NULL DEFAULT 0,
  terminal_connected INTEGER NOT NULL DEFAULT 0,
  received_at TEXT NOT NULL
);