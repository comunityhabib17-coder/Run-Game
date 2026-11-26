CREATE TABLE IF NOT EXISTS leaderboard_runs (
    run_id uuid PRIMARY KEY,
    nickname varchar(20) NOT NULL CHECK (char_length(nickname) BETWEEN 2 AND 20),
    score integer NOT NULL CHECK (score BETWEEN 1 AND 1000000),
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS leaderboard_runs_rank_idx
    ON leaderboard_runs (score DESC, created_at, run_id);
