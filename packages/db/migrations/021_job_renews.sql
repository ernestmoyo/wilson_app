-- A renewal knows the certificate it renews (docs/20261129-landing, Phase 5;
-- adviser round 3, 19): so a renewal is started once, the reminder stops
-- while it is under way, and renewals won and lost can be counted.
-- Additive and re-runnable (cold starts can race migrate()); nothing backfilled.

ALTER TABLE job ADD COLUMN IF NOT EXISTS renews_certificate_id bigint REFERENCES certificate(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS job_renews_certificate_idx ON job (renews_certificate_id) WHERE renews_certificate_id IS NOT NULL;
