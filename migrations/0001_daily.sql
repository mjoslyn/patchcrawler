-- One best score per player per day for the daily run.
CREATE TABLE IF NOT EXISTS daily_scores (
  day TEXT NOT NULL,
  pid TEXT NOT NULL,
  name TEXT NOT NULL,
  score INTEGER NOT NULL,
  char TEXT NOT NULL,
  floor INTEGER NOT NULL,
  win INTEGER NOT NULL DEFAULT 0,
  at INTEGER NOT NULL,
  PRIMARY KEY (day, pid)
);
CREATE INDEX IF NOT EXISTS daily_scores_rank ON daily_scores (day, score DESC);
