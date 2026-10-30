-- Phase 0 inventory for the 30 October 2026 live cleanup.
-- READ-ONLY: every statement is a SELECT. Run against Neon by the owner only,
-- with the owner's own credentials (psql or the Neon SQL editor). Nothing
-- here is run by an agent. See CHANGE_GRAPH.md in this folder.
--
-- int_or_null() exists on live since migration 011 (the dashboard uses it).

-- ── 0. Counts before anything changes (keep this output; Phase 3 compares to it)
SELECT (SELECT count(*) FROM client)                                AS clients,
       (SELECT count(*) FROM client WHERE archived_at IS NOT NULL)  AS clients_archived,
       (SELECT count(*) FROM job)                                   AS jobs,
       (SELECT count(*) FROM inspection)                            AS inspections,
       (SELECT count(*) FROM finding)                               AS findings,
       (SELECT count(*) FROM evidence)                              AS evidence_rows,
       (SELECT count(DISTINCT storage_key) FROM evidence)           AS evidence_objects,
       (SELECT count(*) FROM certificate)                           AS certificates,
       (SELECT count(*) FROM sync_event)                            AS sync_events,
       (SELECT count(*) FROM app_user)                              AS people,
       (SELECT count(*) FROM device)                                AS devices;

-- ── 1. One row per client: what hangs off it and who touched it.
-- Classify each row DEMO / REAL-OWNER-LOADED / TATENDA-ADDED from
-- legal_name, created_at, first_person / last_person and people.
WITH job_people AS (
  SELECT j.client_id, j.id AS job_id, x.user_id, x.at
  FROM job j
  JOIN LATERAL (
    SELECT e.user_id, e.received_at AS at
      FROM sync_event e
      WHERE e.outcome = 'applied'
        AND (int_or_null(e.payload->>'jobId') = j.id
             OR int_or_null(e.payload->>'inspectionId') IN (SELECT id FROM inspection WHERE job_id = j.id)
             OR int_or_null(e.payload->>'clientId') = j.client_id)
    UNION ALL SELECT t.actor_id,   t.occurred_at FROM job_stage_transition t WHERE t.job_id = j.id
    UNION ALL SELECT ev.uploaded_by, ev.uploaded_at FROM evidence ev WHERE ev.job_id = j.id
    UNION ALL SELECT f.decided_by,  f.decided_at  FROM finding f JOIN inspection i ON i.id = f.inspection_id WHERE i.job_id = j.id
    UNION ALL SELECT i.certifier_id, i.inspected_at FROM inspection i WHERE i.job_id = j.id
    UNION ALL SELECT c.recorded_by, c.occurred_at FROM communication c WHERE c.job_id = j.id
    UNION ALL SELECT ce.issued_by,  ce.created_at FROM certificate ce WHERE ce.job_id = j.id
  ) x ON true
  WHERE x.user_id IS NOT NULL AND x.at IS NOT NULL
)
SELECT c.id                                                         AS client_id,
       c.legal_name,
       c.trading_name,
       c.archived_at,
       (SELECT full_name FROM app_user WHERE id = c.archived_by)    AS archived_by,
       c.created_at,
       (SELECT count(*) FROM job j WHERE j.client_id = c.id)        AS jobs,
       (SELECT string_agg(j.id::text || ':' || j.stage::text, ' ' ORDER BY j.id)
          FROM job j WHERE j.client_id = c.id)                      AS job_stages,
       (SELECT string_agg(l.name || ' @ ' || s.address, ' | ' ORDER BY l.id)
          FROM site s JOIN hs_location l ON l.site_id = s.id
          WHERE s.client_id = c.id)                                 AS locations,
       (SELECT count(*) FROM finding f JOIN inspection i ON i.id = f.inspection_id
          JOIN job j ON j.id = i.job_id WHERE j.client_id = c.id)   AS findings,
       (SELECT count(*) FROM evidence e JOIN job j ON j.id = e.job_id
          WHERE j.client_id = c.id)                                 AS evidence_rows,
       (SELECT count(*) FROM certificate ce JOIN job j ON j.id = ce.job_id
          WHERE j.client_id = c.id)                                 AS certificates,
       (SELECT string_agg(ce.decision::text || ' ' || COALESCE(ce.register_number, ce.certificate_number, '?'), ', ')
          FROM certificate ce JOIN job j ON j.id = ce.job_id
          WHERE j.client_id = c.id)                                 AS certificate_numbers,
       (SELECT min(at) FROM job_people p WHERE p.client_id = c.id)  AS first_activity,
       (SELECT max(at) FROM job_people p WHERE p.client_id = c.id)  AS last_activity,
       (SELECT u.full_name FROM job_people p JOIN app_user u ON u.id = p.user_id
          WHERE p.client_id = c.id ORDER BY p.at ASC LIMIT 1)       AS first_person,
       (SELECT u.full_name FROM job_people p JOIN app_user u ON u.id = p.user_id
          WHERE p.client_id = c.id ORDER BY p.at DESC LIMIT 1)      AS last_person,
       (SELECT string_agg(DISTINCT u.full_name, ', ')
          FROM job_people p JOIN app_user u ON u.id = p.user_id
          WHERE p.client_id = c.id)                                 AS people
FROM client c
ORDER BY c.archived_at NULLS FIRST, c.created_at, c.id;

-- ── 2. One row per job (to see Tatenda's recent work and the two Argentas)
SELECT j.id AS job_id, j.client_id, c.legal_name, l.name AS location, s.address,
       j.stage, j.class_key, j.created_at, j.opened_at, j.closed_at,
       (SELECT count(*) FROM sync_event e WHERE e.outcome = 'applied'
          AND int_or_null(e.payload->>'jobId') = j.id)              AS job_events,
       (SELECT max(e.received_at) FROM sync_event e WHERE e.outcome = 'applied'
          AND int_or_null(e.payload->>'jobId') = j.id)              AS last_job_event,
       (SELECT decision FROM certificate WHERE job_id = j.id)       AS certificate
FROM job j
JOIN client c ON c.id = j.client_id
LEFT JOIN hs_location l ON l.id = j.hs_location_id
LEFT JOIN site s ON s.id = l.site_id
ORDER BY j.created_at, j.id;

-- ── 3. People: who exists, who can sign in, who has done anything
SELECT u.id, u.full_name, u.email, u.role, u.active, u.can_administer, u.is_certificate_holder,
       u.authorisation_number, u.created_at,
       (u.passcode_hash IS NOT NULL)                                AS can_sign_in,
       (SELECT count(*) FROM sync_event e WHERE e.user_id = u.id)   AS events,
       (SELECT max(received_at) FROM sync_event e WHERE e.user_id = u.id) AS last_event,
       (SELECT count(*) FROM auth_token t WHERE t.user_id = u.id AND t.revoked_at IS NULL) AS open_tokens
FROM app_user u
ORDER BY u.id;

-- ── 4. Devices: every install that has synced (web builds all share 'web-demo-001')
SELECT d.id AS device_id, d.user_id, (SELECT full_name FROM app_user WHERE id = d.user_id) AS last_user,
       d.created_at, d.last_seen_at,
       (SELECT count(*) FROM sync_event e WHERE e.device_id = d.id) AS events
FROM device d
ORDER BY d.created_at;

-- ── 5. Evidence objects shared between clients.
-- Blob keys are content-addressed (evidence/<sha256>.<ext>): the same bytes
-- under two clients is ONE object. Any future hard delete must leave a key
-- alone while another client's row still names it.
SELECT e.storage_key,
       count(*)                                     AS rows_using_it,
       count(DISTINCT j.client_id)                  AS clients,
       string_agg(DISTINCT j.client_id::text, ',')  AS client_ids
FROM evidence e JOIN job j ON j.id = e.job_id
GROUP BY e.storage_key
HAVING count(DISTINCT j.client_id) > 1;

-- ── 6. Sync events that name a client directly (archive / unarchive history)
SELECT e.received_at, e.type, e.payload, e.outcome, u.full_name
FROM sync_event e LEFT JOIN app_user u ON u.id = e.user_id
WHERE e.type = 'client.archive'
ORDER BY e.received_at;

-- ── Phase 3 (after the archive batch): rerun 0 and 1. Expected:
--   * every count in 0 unchanged except clients_archived (+ the approved N)
--   * in 1, archived_at set and archived_by = the certifier for exactly the
--     approved ids, NULL for every other row
--   * 6 shows one client.archive row per approved id, outcome 'applied'
