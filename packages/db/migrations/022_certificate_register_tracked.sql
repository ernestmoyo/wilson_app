-- The WorkSafe register (docs/20261129-register): a certificate issued since
-- the app computes 15 working days and records the entry is "tracked"; one
-- issued before (a 21-calendar-day estimate, no way to record the entry) is
-- not, so it is never shown as overdue on deploy (adviser round 1, 2).
-- Additive and re-runnable; existing rows are untracked by the default.

ALTER TABLE certificate ADD COLUMN IF NOT EXISTS register_tracked boolean NOT NULL DEFAULT false;
