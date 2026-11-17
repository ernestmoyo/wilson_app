-- Document tickets (17 Nov 2026). A document the browser opens in a new tab
-- carries no header; the HttpOnly cookie opens it in a normal browser, but an
-- iPad home-screen app keeps its cookies apart from Safari. So the job screen
-- also gets a ticket: random, stored as its hash, for ONE job's documents,
-- GET only, two hours, and dead the moment the session it came from is.
-- No foreign key to job: a ticket never holds a job back from deletion.
CREATE TABLE IF NOT EXISTS doc_ticket (
  ticket_hash  text PRIMARY KEY,
  token_hash   text NOT NULL REFERENCES auth_token(token_hash) ON DELETE CASCADE,
  job_id       bigint NOT NULL,
  expires_at   timestamptz NOT NULL,
  created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS doc_ticket_expires ON doc_ticket (expires_at);
