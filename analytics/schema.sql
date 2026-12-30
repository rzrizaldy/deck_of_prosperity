-- Times are Unix milliseconds. Days are counted in Jakarta time (UTC+7).
CREATE TABLE IF NOT EXISTS sessions (
  sid TEXT PRIMARY KEY, pid TEXT NOT NULL, game TEXT NOT NULL, start INTEGER NOT NULL, last INTEGER NOT NULL,
  day INTEGER NOT NULL, active INTEGER NOT NULL DEFAULT 0, hands INTEGER NOT NULL DEFAULT 0, lesson INTEGER NOT NULL DEFAULT 0,
  shared INTEGER NOT NULL DEFAULT 0, installed INTEGER NOT NULL DEFAULT 0, touch INTEGER NOT NULL DEFAULT 0,
  lang TEXT, country TEXT, ref TEXT
);
CREATE INDEX IF NOT EXISTS sessions_day ON sessions (day, game);
CREATE INDEX IF NOT EXISTS sessions_pid ON sessions (pid, game, day);
CREATE TABLE IF NOT EXISTS runs (
  rid TEXT PRIMARY KEY, pid TEXT NOT NULL, game TEXT NOT NULL, start INTEGER NOT NULL, last INTEGER NOT NULL, day INTEGER NOT NULL,
  mode TEXT NOT NULL, difficulty TEXT NOT NULL, companion TEXT NOT NULL, round INTEGER NOT NULL, score INTEGER NOT NULL,
  hands INTEGER NOT NULL, outcome TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS runs_day ON runs (day, game);
CREATE INDEX IF NOT EXISTS runs_score ON runs (score DESC);
