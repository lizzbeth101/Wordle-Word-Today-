CREATE TABLE IF NOT EXISTS puzzles (
  date TEXT PRIMARY KEY,                 -- YYYY-MM-DD
  puzzle INTEGER NOT NULL UNIQUE,
  answer TEXT NOT NULL,
  difficulty TEXT NOT NULL,
  difficulty_comment TEXT NOT NULL DEFAULT '',
  hint1 TEXT NOT NULL DEFAULT '', hint2 TEXT NOT NULL DEFAULT '', hint3 TEXT NOT NULL DEFAULT '',
  hint4 TEXT NOT NULL DEFAULT '', hint5 TEXT NOT NULL DEFAULT '', hint6 TEXT NOT NULL DEFAULT '',
  hint7 TEXT NOT NULL DEFAULT '',
  definition TEXT NOT NULL DEFAULT '',
  part_of_speech TEXT NOT NULL DEFAULT '',
  example TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_puzzles_answer ON puzzles(answer);
CREATE TABLE IF NOT EXISTS word_pool (word TEXT PRIMARY KEY);
