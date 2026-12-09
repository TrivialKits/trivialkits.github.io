CREATE TABLE IF NOT EXISTS counters (
  name  TEXT PRIMARY KEY,
  value INTEGER NOT NULL DEFAULT 0
);
INSERT OR IGNORE INTO counters (name, value) VALUES ('files', 0), ('saved', 0), ('pdf', 0), ('image', 0), ('tasks', 0);
