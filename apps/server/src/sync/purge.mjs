/**
 * Hard delete (30 October 2026, docs/20261030-live-cleanup/CHANGE_GRAPH.md).
 *
 * Two kinds: a job created by mistake (job.purge) and an archived demo client
 * (client.purge). Both are sync events in apply.mjs, so they are idempotent by
 * UUID, carry the person, and sit in Recent activity; the preview routes in
 * app.mjs read the same state so the app and the script can say exactly what
 * a purge would remove before it runs.
 *
 * Rows go in dependency order because job.client_id, certificate.job_id,
 * retention_clock.certificate_id, peer_review*.job_id and
 * evidence.supersedes_id carry no ON DELETE. sync_event rows are never
 * touched: the audit trail is the database (IPS 22).
 *
 * Evidence bytes are content-addressed (one object per distinct bytes, shared
 * across rows and clients), so a purge names an object for removal only when
 * no surviving evidence row still points at it. The removal itself happens
 * after commit, in the route, and never rolls the purge back.
 */

/** A rejection the client can fix: recorded, not thrown up as a 500. */
function reject(reason, code = '22P02') {
  const e = new Error(reason);
  e.code = code;
  return e;
}

const bareKey = (k) => String(k ?? '').replace(/^evidence\//, '');

async function jobCounts(db, jobId) {
  const r = await db.query(
    `SELECT
       (SELECT count(*) FROM inspection WHERE job_id = $1)::int AS inspections,
       (SELECT count(*) FROM finding f JOIN inspection i ON i.id = f.inspection_id WHERE i.job_id = $1)::int AS findings,
       (SELECT count(*) FROM corrective_action ca JOIN finding f ON f.id = ca.finding_id
          JOIN inspection i ON i.id = f.inspection_id WHERE i.job_id = $1)::int AS "correctiveActions",
       (SELECT count(*) FROM evidence WHERE job_id = $1)::int AS evidence,
       (SELECT count(*) FROM evidence WHERE job_id = $1 AND review_state = 'accepted')::int AS "acceptedEvidence",
       (SELECT count(*) FROM communication WHERE job_id = $1)::int AS communications,
       (SELECT count(*) FROM job_stage_transition WHERE job_id = $1)::int AS transitions,
       (SELECT count(*) FROM interest_declaration WHERE job_id = $1)::int AS "interestDeclarations",
       (SELECT count(*) FROM certificate WHERE job_id = $1)::int AS certificates,
       (SELECT count(*) FROM peer_review WHERE job_id = $1)::int AS "peerReviews",
       (SELECT count(*) FROM peer_review_comment WHERE job_id = $1)::int AS "peerReviewComments",
       (SELECT count(*) FROM job_unit WHERE job_id = $1)::int AS units,
       (SELECT count(*) FROM inspection WHERE job_id = $1
          AND (declaration_signed_at IS NOT NULL OR scope_confirmed_at IS NOT NULL))::int AS "signedInspections"`,
    [jobId]
  );
  return r.rows[0];
}

/**
 * What a job.purge would remove, and what stops it. null when the job does
 * not exist. The blockers are the records that have become attestations by
 * a person; working notes (findings, communications, submitted evidence) are
 * not blockers.
 */
export async function jobPurgeState(db, jobId) {
  const j = await db.query(
    `SELECT j.id, j.client_id, j.hs_location_id, j.stage, j.class_key, c.legal_name, l.name AS location, l.site_id
     FROM job j JOIN client c ON c.id = j.client_id LEFT JOIN hs_location l ON l.id = j.hs_location_id
     WHERE j.id = $1`, [jobId]);
  if (!j.rows.length) return null;
  const row = j.rows[0];
  const counts = await jobCounts(db, jobId);
  const blockers = [];
  if (counts.certificates > 0) {
    blockers.push({ clause: 'IPS 8', reason: `job ${jobId} has a certificate: a job with a certificate cannot be deleted; close it instead` });
  }
  if (counts.signedInspections > 0) {
    blockers.push({ clause: 'IPS 21(5)', reason: `job ${jobId} has a signed declaration or scope confirmation: a signed record cannot be deleted` });
  }
  if (counts.interestDeclarations > 0) {
    blockers.push({ clause: 'IPS 23', reason: `job ${jobId} has a register-of-interests entry: a statutory register entry cannot be deleted` });
  }
  if (counts.peerReviews > 0) {
    blockers.push({ clause: 'reg 17.91', reason: `job ${jobId} has a peer review decision: a decision by another person cannot be deleted` });
  }
  if (counts.acceptedEvidence > 0) {
    blockers.push({ clause: 'IPS 21(1)(e)', reason: `job ${jobId} has evidence accepted as showing compliance: a reviewed record cannot be deleted` });
  }
  return {
    jobId: row.id, clientId: row.client_id, legalName: row.legal_name, location: row.location,
    hsLocationId: row.hs_location_id, siteId: row.site_id, stage: row.stage, classKey: row.class_key,
    counts, blockers, canPurge: blockers.length === 0,
  };
}

/**
 * What a client.purge would remove. The one blocker is "not archived": the
 * client must already have left every screen before it can be destroyed.
 */
export async function clientPurgeState(db, clientId) {
  const c = await db.query(`SELECT id, legal_name, archived_at FROM client WHERE id = $1`, [clientId]);
  if (!c.rows.length) return null;
  const row = c.rows[0];
  const ids = (await db.query(`SELECT id FROM job WHERE client_id = $1 ORDER BY id`, [clientId])).rows.map((r) => r.id);
  const jobs = [];
  const counts = {};
  for (const id of ids) {
    const st = await jobPurgeState(db, id);
    jobs.push({ jobId: id, location: st.location, stage: st.stage, counts: st.counts, blockers: st.blockers });
    for (const [k, v] of Object.entries(st.counts)) counts[k] = (counts[k] ?? 0) + v;
  }
  counts.jobs = ids.length;
  counts.contacts = (await db.query(`SELECT count(*)::int AS n FROM contact WHERE client_id = $1`, [clientId])).rows[0].n;
  counts.locations = (await db.query(`SELECT count(*)::int AS n FROM hs_location l JOIN site s ON s.id = l.site_id WHERE s.client_id = $1`, [clientId])).rows[0].n;
  counts.sites = (await db.query(`SELECT count(*)::int AS n FROM site WHERE client_id = $1`, [clientId])).rows[0].n;
  const blockers = [];
  if (!row.archived_at) blockers.push({ clause: null, reason: `client ${clientId} is not archived: archive it first, then delete it` });
  return {
    clientId: row.id, legalName: row.legal_name, archived: !!row.archived_at, archivedAt: row.archived_at,
    jobs, counts, blockers, canPurge: blockers.length === 0,
  };
}

/**
 * Delete one job's rows in dependency order. Returns the evidence keys the
 * job named (for the Blob rule) and whether its location and site went too.
 * Caller has already checked the blockers (or, for a client purge, chosen to
 * take certificates and signatures with the client).
 */
export async function deleteJobRows(db, st) {
  const id = st.jobId;
  const keys = (await db.query(`SELECT DISTINCT storage_key FROM evidence WHERE job_id = $1`, [id])).rows.map((r) => r.storage_key);
  await db.query(`DELETE FROM peer_review_comment WHERE job_id = $1`, [id]);
  await db.query(`DELETE FROM peer_review WHERE job_id = $1`, [id]);
  await db.query(`DELETE FROM certificate_condition WHERE certificate_id IN (SELECT id FROM certificate WHERE job_id = $1)`, [id]);
  await db.query(`DELETE FROM retention_clock WHERE job_id = $1`, [id]);
  await db.query(`DELETE FROM certificate WHERE job_id = $1`, [id]);
  // Every version of the job's evidence goes in one statement, so the
  // supersedes_id chain (no cascade) never points at a missing row.
  await db.query(`DELETE FROM evidence WHERE job_id = $1`, [id]);
  // Cascades: stage transitions, communications, interests, inspections
  // (templates, excluded sections, findings, corrective actions), units,
  // retention clock.
  await db.query(`DELETE FROM job WHERE id = $1`, [id]);
  let locationRemoved = false;
  let siteRemoved = false;
  if (st.hsLocationId != null) {
    const l = await db.query(
      `DELETE FROM hs_location WHERE id = $1
         AND NOT EXISTS (SELECT 1 FROM job WHERE hs_location_id = $1)
         AND NOT EXISTS (SELECT 1 FROM inspection WHERE hs_location_id = $1)
       RETURNING id`, [st.hsLocationId]);
    locationRemoved = l.rows.length > 0;
    if (locationRemoved && st.siteId != null) {
      const s = await db.query(
        `DELETE FROM site WHERE id = $1 AND NOT EXISTS (SELECT 1 FROM hs_location WHERE site_id = $1) RETURNING id`,
        [st.siteId]);
      siteRemoved = s.rows.length > 0;
    }
  }
  return { keys, locationRemoved, siteRemoved };
}

/** Of [keys], those no evidence row still names (bare or evidence/-prefixed). */
export async function unreferencedKeys(db, keys) {
  if (!keys.length) return [];
  const bare = [...new Set(keys.map(bareKey))];
  const used = await db.query(
    `SELECT DISTINCT regexp_replace(storage_key, '^evidence/', '') AS k FROM evidence
     WHERE regexp_replace(storage_key, '^evidence/', '') = ANY($1)`, [bare]);
  const still = new Set(used.rows.map((r) => r.k));
  return bare.filter((k) => !still.has(k));
}

/** job.purge: the handler body. Throws a rejection with the clause of the first blocker. */
export async function purgeJob(db, jobId) {
  const st = await jobPurgeState(db, jobId);
  if (!st) throw reject(`job ${jobId} not found`);
  if (st.blockers.length) throw reject(`${st.blockers[0].clause}: ${st.blockers[0].reason}`, 'P0001');
  const d = await deleteJobRows(db, st);
  const blobsToRemove = await unreferencedKeys(db, d.keys);
  return {
    jobId: st.jobId, clientId: st.clientId, legalName: st.legalName, location: st.location,
    stage: st.stage, classKey: st.classKey, counts: st.counts,
    locationRemoved: d.locationRemoved, siteRemoved: d.siteRemoved,
    blobsToRemove, blobsKept: new Set(d.keys.map(bareKey)).size - blobsToRemove.length,
  };
}

/** client.purge: the handler body. Archive is the one precondition. */
export async function purgeClient(db, clientId) {
  const st = await clientPurgeState(db, clientId);
  if (!st) throw reject(`client ${clientId} not found`);
  if (st.blockers.length) throw reject(st.blockers[0].reason, 'P0001');
  const keys = [];
  let locationsRemoved = 0;
  for (const j of st.jobs) {
    const js = await jobPurgeState(db, j.jobId);
    const d = await deleteJobRows(db, js);
    keys.push(...d.keys);
    if (d.locationRemoved) locationsRemoved++;
  }
  // Whatever the jobs did not take with them: locations without a job, sites,
  // contacts, then the client row itself.
  await db.query(`DELETE FROM site WHERE client_id = $1`, [clientId]);
  await db.query(`DELETE FROM contact WHERE client_id = $1`, [clientId]);
  await db.query(`DELETE FROM client WHERE id = $1`, [clientId]);
  const blobsToRemove = await unreferencedKeys(db, keys);
  return {
    clientId: st.clientId, legalName: st.legalName, jobs: st.jobs.map((j) => j.jobId), counts: st.counts,
    locationsRemoved, blobsToRemove, blobsKept: new Set(keys.map(bareKey)).size - blobsToRemove.length,
  };
}
