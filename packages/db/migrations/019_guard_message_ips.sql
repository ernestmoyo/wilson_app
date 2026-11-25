-- 019: the "not yet assessed" guard cites the requirement that applies to
-- every kind of job (25 Nov 2026, docs/20261125-scs B9). It said "reg 13.39",
-- a class 6 and 8 location regulation, for every job, including handler,
-- cylinder and now stationary container jobs. IPS cl 21(1)(c) requires a
-- result for every requirement assessed. Same function body as 013; only that
-- message changes.
CREATE OR REPLACE FUNCTION assert_can_issue_certificate(p_job_id bigint)
RETURNS void
LANGUAGE plpgsql
AS $$
DECLARE
  v_open_nc     integer;
  v_pending     integer;
  v_unanswered  integer;
  v_declared    integer;
  v_incomplete  integer;
BEGIN
  -- IPS 23(1): the conflict-of-interest question must have been asked and
  -- answered for this job before a certificate can issue.
  SELECT count(*) INTO v_declared
  FROM interest_declaration WHERE job_id = p_job_id;

  IF v_declared = 0 THEN
    RAISE EXCEPTION
      'IPS 23(1): no interest declaration recorded for job % — a certificate cannot issue without one',
      p_job_id
      USING ERRCODE = 'check_violation';
  END IF;

  -- IPS 21(1)(f): every non-compliance must state why it failed.
  SELECT count(*) INTO v_incomplete
  FROM finding_in_scope f
  JOIN inspection i ON i.id = f.inspection_id
  WHERE i.job_id = p_job_id
    AND f.status = 'non_compliant'
    AND (f.failure_reason IS NULL OR length(trim(f.failure_reason)) = 0);

  IF v_incomplete > 0 THEN
    RAISE EXCEPTION
      'IPS 21(1)(f): % non-compliant finding(s) on job % have no stated reason',
      v_incomplete, p_job_id
      USING ERRCODE = 'check_violation';
  END IF;

  -- Unassessed items mean the inspection is not finished, whatever the
  -- certificate says: an item marked pending, or an item in scope with no
  -- finding at all.
  SELECT count(*) INTO v_pending
  FROM finding_in_scope f
  JOIN inspection i ON i.id = f.inspection_id
  WHERE i.job_id = p_job_id AND f.status = 'pending';

  SELECT count(*) INTO v_unanswered
  FROM inspection_item_in_scope s
  JOIN inspection i ON i.id = s.inspection_id
  LEFT JOIN finding f ON f.inspection_id = s.inspection_id AND f.item_id = s.item_id
  WHERE i.job_id = p_job_id AND f.id IS NULL;

  IF v_pending + v_unanswered > 0 THEN
    RAISE EXCEPTION
      'IPS 21(1)(c): % check sheet item(s) on job % are not yet assessed',
      v_pending + v_unanswered, p_job_id
      USING ERRCODE = 'check_violation';
  END IF;

  SELECT count(*) INTO v_open_nc
  FROM finding_in_scope f
  JOIN inspection i ON i.id = f.inspection_id
  LEFT JOIN corrective_action ca ON ca.finding_id = f.id
  WHERE i.job_id = p_job_id
    AND f.status = 'non_compliant'
    AND (ca.id IS NULL OR ca.status <> 'verified');

  -- A full grant requires no unresolved non-compliances. A conditional
  -- certificate is the mechanism for carrying them (reg 6.24), so the caller
  -- decides which; this function reports.
  IF v_open_nc > 0 THEN
    RAISE NOTICE
      'reg 6.24: job % has % unresolved non-compliance(s) — only a conditional certificate or a refusal is available',
      p_job_id, v_open_nc;
  END IF;
END;
$$;
