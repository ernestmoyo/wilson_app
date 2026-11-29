/**
 * Apply client events to the database.
 *
 * This is the bridge between the field app's model and the schema. The app
 * identifies a check sheet item by (templateCode, sectionOrdinal, itemOrdinal)
 * — stable across template revisions and meaningful offline — while the
 * database uses item_id. Resolution happens here, once, so neither side has to
 * know the other's keys.
 *
 * Every handler runs inside a savepoint. A rejected event rolls back only
 * itself; the rest of the batch still applies. The rejection carries the
 * regulatory clause so the app can tell the inspector what to fix.
 */

import { explain, isClientError } from './errors.mjs';
import { canDecide, checkEventRole } from '../roles.mjs';
import { QUANTITY_KEYS, excludedSections, parseQuantity, peerReviewFor, sheetSet } from '../scope.mjs';
import { jobSnapshotHash } from '../peer-review.mjs';
import { purgeJob, purgeClient } from './purge.mjs';
import { evidenceLabel } from '../export/naming.mjs';
import { NZ_REGIONS, addressKeySql, inNz } from '../places.mjs';

/**
 * An inspection is pinned to the template revisions it was opened against
 * (inspection_template). Items are resolved inside that pin, so a re-seed
 * that supersedes a revision never splits one inspection's findings across
 * two item rows — which is exactly what happened to the G2 job when rev 2
 * landed. An inspection with no pin for the code falls back to the current
 * revision.
 */
/** A rejection the client can fix: recorded, not thrown up as a 500. */
function reject(reason, code = '22P02') {
  const e = new Error(reason);
  e.code = code;
  return e;
}

/**
 * The check sheet item a (code, section, item) names. An inspection with
 * pinned templates resolves only inside them (17 Nov 2026, F1): an item only
 * a newer revision has, or a code the inspection was never opened on, is
 * refused. Filing it against the current template would put the answer off
 * the check sheet PDF while still counting it as an open non-compliance.
 * Without an inspection, or one with no pins (old data), the current
 * template is used as before.
 */
async function resolveItemId(db, inspectionId, templateCode, sectionOrdinal, itemOrdinal) {
  if (inspectionId != null) {
    const pinned = await db.query(
      `SELECT t.code, t.revision FROM inspection_template p JOIN checksheet_template t ON t.id = p.template_id
       WHERE p.inspection_id = $1`, [inspectionId]);
    if (pinned.rows.length) {
      const r = await db.query(
        `SELECT i.id FROM checksheet_item i
         JOIN checksheet_section s ON s.id = i.section_id
         JOIN inspection_template p ON p.template_id = s.template_id AND p.inspection_id = $1
         JOIN checksheet_template t ON t.id = s.template_id
         WHERE t.code = $2 AND s.ordinal = $3 AND i.ordinal = $4`,
        [inspectionId, templateCode, sectionOrdinal, itemOrdinal]);
      if (r.rows.length) return r.rows[0].id;
      const pin = pinned.rows.find((x) => x.code === templateCode);
      throw reject(pin
        ? `item ${sectionOrdinal}.${itemOrdinal} is not on the check sheet this inspection was opened on (${templateCode} rev ${pin.revision}): nothing was recorded`
        : `${templateCode} is not one of the check sheets this inspection was opened on: nothing was recorded`);
    }
  }
  // No pins (older data): never onto a sheet that arrived after pins did.
  if (inspectionId != null && templateCode === 'site-plan') {
    throw reject('site-plan is not one of the check sheets this inspection was opened on: nothing was recorded');
  }
  const r = await db.query(
    `SELECT i.id
     FROM checksheet_item i
     JOIN checksheet_section s ON s.id = i.section_id
     JOIN checksheet_template t ON t.id = s.template_id
     LEFT JOIN inspection_template p ON p.template_id = t.id AND p.inspection_id = $1
     WHERE t.code = $2 AND s.ordinal = $3 AND i.ordinal = $4
       AND (p.inspection_id IS NOT NULL OR t.status IN ('current', 'draft'))
     ORDER BY (p.inspection_id IS NOT NULL) DESC, t.revision DESC
     LIMIT 1`,
    [inspectionId ?? null, templateCode, sectionOrdinal, itemOrdinal]
  );
  return r.rows[0]?.id ?? null;
}

/** Free text from a payload: trimmed, empty becomes null, never a non-string. */
const textOrNull = (v) => (typeof v === 'string' && v.trim() ? v.trim() : null);

const isPlainObject = (v) => v != null && typeof v === 'object' && !Array.isArray(v);

// Ids in a payload must be positive integers, so history queries can cast
// them and a typo cannot poison every job's history (review finding).
const ID_FIELDS = ['jobId', 'inspectionId', 'correctiveActionId', 'findingId', 'hsLocationId', 'itemId', 'ordinal', 'evidenceId', 'clientId', 'siteId', 'certificateId'];
function badIdField(p) {
  for (const k of ID_FIELDS) {
    const v = p?.[k];
    if (v === undefined || v === null) continue;
    if (!(Number.isInteger(v) && v > 0) && !(typeof v === 'string' && /^[1-9][0-9]{0,17}$/.test(v))) return k;
  }
  return null;
}
const validWhen = (v) => (v == null ? null : Number.isNaN(Date.parse(String(v))) ? undefined : String(v));

const handlers = {
  /** Open an inspection against a location, pinned to named template codes. */
  async 'inspection.open'(db, p, ctx) {
    const own = await db.query(`SELECT 1 FROM job WHERE id = $1 AND hs_location_id = $2`, [p.jobId, p.hsLocationId]);
    if (!own.rows.length) throw reject(`hsLocationId ${p.hsLocationId} is not the location of job ${p.jobId}`);
    const r = await db.query(
      `INSERT INTO inspection
         (job_id, hs_location_id, certifier_id, conducted_by_id, supervised,
          inspected_at, equipment_used)
       VALUES ($1,$2,$3,$4,$5,$6,$7)
       RETURNING id`,
      [p.jobId, p.hsLocationId, p.certifierId ?? ctx.userId,
       p.conductedById ?? null, p.supervised ?? null,
       p.inspectedAt ?? new Date().toISOString(), p.equipmentUsed]
    );
    const inspectionId = r.rows[0].id;

    if (Array.isArray(p.templateCodes) && p.templateCodes.length) {
      await db.query(
        `INSERT INTO inspection_template (inspection_id, template_id)
         SELECT $1, id FROM checksheet_template
         WHERE code = ANY($2::text[]) AND status IN ('current','draft')
         ON CONFLICT DO NOTHING`,
        [inspectionId, p.templateCodes]
      );
    }

    // Sections this job does not assess: scope choices not picked, and work
    // outside the authorisation (scope of work 19 Oct 2026, B3/B4). Resolved
    // against the revisions just pinned, so they stay put through a re-seed.
    const jk = await db.query(`SELECT class_key, scope_choices FROM job WHERE id = $1`, [p.jobId]);
    const set = sheetSet(jk.rows[0]?.class_key);
    const excluded = set ? excludedSections(set, jk.rows[0].scope_choices, Array.isArray(p.templateCodes) ? p.templateCodes : null) : [];
    if (excluded.length) {
      await db.query(
        `INSERT INTO inspection_section_excluded (inspection_id, section_id, reason)
         SELECT $1, s.id, x.reason
         FROM jsonb_to_recordset($2::jsonb) AS x(template text, ordinal int, reason text)
         JOIN checksheet_template t ON t.code = x.template
         JOIN inspection_template pin ON pin.template_id = t.id AND pin.inspection_id = $1
         JOIN checksheet_section s ON s.template_id = t.id AND s.ordinal = x.ordinal
         ON CONFLICT DO NOTHING`,
        [inspectionId, JSON.stringify(excluded)]
      );
    }
    return { inspectionId };
  },

  /**
   * Put a job already open onto a sheet its set gained later (the site plan
   * tab; owner, 17 Nov 2026, Q4). The plan is planAddTemplate's; nothing
   * recorded changes. Certifier only (roles.mjs).
   */
  async 'inspection.add_template'(db, p) {
    const plan = await planAddTemplate(db, p.inspectionId, p.templateCode);
    await db.query(`INSERT INTO inspection_template (inspection_id, template_id) VALUES ($1, $2)`, [p.inspectionId, plan.templateId]);
    if (plan.leaveOut.length) {
      await db.query(
        `INSERT INTO inspection_section_excluded (inspection_id, section_id, reason)
         SELECT $1, s.id, 'not_chosen'
         FROM jsonb_to_recordset($2::jsonb) AS x(template text, ordinal int)
         JOIN checksheet_template t ON t.code = x.template
         JOIN inspection_template pin ON pin.template_id = t.id AND pin.inspection_id = $1
         JOIN checksheet_section s ON s.template_id = t.id AND s.ordinal = x.ordinal
         ON CONFLICT DO NOTHING`,
        [p.inspectionId, JSON.stringify(plan.leaveOut)]);
    }
    const { templateId, leaveOut, ...result } = plan;
    return result;
  },

  /** Record or update the result against one item. IPS 21(1)(c),(e),(f). */
  async 'finding.upsert'(db, p, ctx) {
    // A move onto a new sheet (inspection.add_template) holds this row FOR
    // UPDATE: an answer waits for it, then sees what the move left out.
    if (p.inspectionId != null) await db.query(`SELECT 1 FROM inspection WHERE id = $1 FOR SHARE`, [p.inspectionId]);
    let itemId = null;
    if (p.templateCode) {
      itemId = await resolveItemId(db, p.inspectionId, p.templateCode, p.sectionOrdinal, p.itemOrdinal);
    } else if (p.itemId) {
      // A bare item id must belong to a template this inspection is pinned to,
      // or a finding could land on another sheet's item.
      const ok = await db.query(
        `SELECT i.id FROM checksheet_item i JOIN checksheet_section s ON s.id = i.section_id
         JOIN inspection_template p ON p.template_id = s.template_id AND p.inspection_id = $1
         WHERE i.id = $2`, [p.inspectionId, p.itemId]);
      itemId = ok.rows[0]?.id ?? null;
    }
    if (!itemId) {
      const e = new Error(`no check sheet item for ${p.templateCode} s${p.sectionOrdinal}/i${p.itemOrdinal}`);
      e.code = '22P02';
      throw e;
    }
    // A section outside this job's scope is not assessed: no finding lands there.
    const out = await db.query(
      `SELECT 1 FROM inspection_section_excluded x JOIN checksheet_item i ON i.section_id = x.section_id
       WHERE x.inspection_id = $1 AND i.id = $2`, [p.inspectionId, itemId]);
    if (out.rows.length) throw reject('this item is not assessed on this job: its section is outside the scope chosen at job start');
    const r = await db.query(
      `INSERT INTO finding
         (inspection_id, item_id, status, comment, verification_method, failure_reason,
          decided_by, decided_at, general_comment, na_reason)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       ON CONFLICT (inspection_id, item_id) DO UPDATE SET
         status              = EXCLUDED.status,
         comment             = EXCLUDED.comment,
         verification_method = EXCLUDED.verification_method,
         failure_reason      = EXCLUDED.failure_reason,
         -- An event that does not carry a field leaves it as stored; an
         -- older device must not wipe what a newer one recorded.
         general_comment     = CASE WHEN $11::boolean THEN EXCLUDED.general_comment ELSE finding.general_comment END,
         na_reason           = CASE WHEN EXCLUDED.status <> 'not_applicable' THEN NULL
                                    WHEN $12::boolean THEN EXCLUDED.na_reason ELSE finding.na_reason END,
         decided_by          = EXCLUDED.decided_by,
         decided_at          = EXCLUDED.decided_at,
         updated_at          = now()
       RETURNING id, status`,
      [p.inspectionId, itemId, p.status ?? 'pending',
       p.comment ?? null, p.verificationMethod ?? null, p.failureReason ?? null,
       ctx.userId ?? null, p.decidedAt ?? new Date().toISOString(),
       textOrNull(p.generalComment), p.status === 'not_applicable' ? textOrNull(p.naReason) : null,
       'generalComment' in p, 'naReason' in p]
    );
    return { findingId: r.rows[0].id, itemId, status: r.rows[0].status };
  },

  /** Attach captured evidence. IPS 21(4) provenance is enforced by the schema. */
  async 'evidence.attach'(db, p, ctx) {
    // The record points at the content-addressed object for its own hash and
    // nothing else: a key is never a path (review, 19 Oct 2026).
    const digest = typeof p.sha256 === 'string' ? p.sha256.toLowerCase() : '';
    if (!/^[0-9a-f]{64}$/.test(digest)) throw reject('sha256 must be the 64-hex digest of the evidence bytes');
    p.sha256 = digest;
    if (p.storageKey != null) {
      // The full hash, or the 16+ character prefix the migrated workbook images use.
      const m = /^(?:evidence\/)?([0-9a-f]{16,64})\.[a-z0-9]{1,4}$/.exec(String(p.storageKey));
      if (!m || !digest.startsWith(m[1])) throw reject('storageKey must be the stored object of this sha256 (evidence/<sha256>.<ext>)');
    }
    if (p.inspectionId) {
      const own = await db.query(`SELECT job_id FROM inspection WHERE id = $1`, [p.inspectionId]);
      if (!own.rows.length) throw reject(`inspection ${p.inspectionId} not found`);
      if (p.jobId == null) p.jobId = own.rows[0].job_id;
      else if (Number(own.rows[0].job_id) !== Number(p.jobId)) throw reject(`inspection ${p.inspectionId} is not part of job ${p.jobId}`);
    }
    // A new version of a file already on record (Q3/Q4, 20 Oct 2026): same
    // job, same finding, version + 1; the replaced row stays as it is.
    const prior = p.supersedesId == null ? null : await priorVersion(db, p);
    if (p.findingId) {
      const own = await db.query(`SELECT i.job_id, f.inspection_id FROM finding f JOIN inspection i ON i.id = f.inspection_id WHERE f.id = $1`, [p.findingId]);
      if (!own.rows.length) throw reject(`finding ${p.findingId} not found`);
      if (Number(own.rows[0].job_id) !== Number(p.jobId)) throw reject(`finding ${p.findingId} is not part of job ${p.jobId}`);
      if (p.inspectionId && Number(own.rows[0].inspection_id) !== Number(p.inspectionId)) throw reject(`finding ${p.findingId} is not in inspection ${p.inspectionId}`);
    }
    let findingId = p.findingId ?? null;
    let warning = null;
    if (!findingId && p.templateCode && p.inspectionId) {
      // An item outside the inspection's sheets: the photograph is still kept
      // on the job (unfiled), never refused and lost (17 Nov 2026).
      const itemId = await resolveItemId(db, p.inspectionId, p.templateCode, p.sectionOrdinal, p.itemOrdinal)
        .catch((e) => { if (e.code !== '22P02') throw e; warning = `kept on the job but not filed against an item: ${e.message}`; return null; });
      if (itemId) {
        const f = await db.query(
          `SELECT id FROM finding WHERE inspection_id = $1 AND item_id = $2`,
          [p.inspectionId, itemId]
        );
        findingId = f.rows[0]?.id ?? null;
      }
    }
    if (prior) {
      // No finding named: the new version files where the old one did.
      if (findingId == null && !p.findingId && !p.templateCode) findingId = prior.finding_id;
      if (String(findingId ?? '') !== String(prior.finding_id ?? '')) {
        throw reject(`a new version must be on the same finding as the version it replaces (evidence ${prior.id})`);
      }
      if (p.inspectionId == null) p.inspectionId = prior.inspection_id;
      if (p.appendixCategory === undefined) p.appendixCategory = prior.appendix_category;
      // A replaced photo keeps its name, so it keeps its place in the PDF and the ZIP.
      if (p.label === undefined) p.label = prior.label;
    }
    const r = await db.query(
      `INSERT INTO evidence
         (job_id, inspection_id, finding_id, kind, sha256, storage_key, mime, bytes,
          captured_by_name, captured_by_occupation, captured_at, captured_where,
          gps_lat, gps_lon, device_info, provenance, appendix_category, original_name,
          supersedes_id, version, uploaded_by, label)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22)
       RETURNING id`,
      [p.jobId, p.inspectionId ?? null, findingId,
       p.kind ?? 'photo', p.sha256, p.storageKey ?? p.sha256, p.mime, p.bytes,
       p.capturedByName ?? null, p.capturedByOccupation ?? null,
       p.capturedAt ?? null, p.capturedWhere ?? null,
       p.gpsLat ?? null, p.gpsLon ?? null, p.deviceInfo ?? ctx.deviceId ?? null,
       p.provenance ?? 'app', p.appendixCategory ?? null,
       // The name a document arrived with ("ERP rev 2.pdf"), so lists and the
       // export bundle can show it instead of a hash.
       textOrNull(p.originalName),
       prior?.id ?? null, prior ? Number(prior.version) + 1 : 1, ctx.userId ?? null,
       // "Bund wall north" (Tatenda, 17 Nov 2026): the name the file goes by.
       evidenceLabel(p.label)]
    );
    return { evidenceId: r.rows[0].id, findingId, ...(warning ? { warning } : {}), ...(prior ? { supersedesId: prior.id, version: Number(prior.version) + 1 } : {}) };
  },

  /**
   * Name (or rename) a piece of evidence (Tatenda, 17 Nov 2026). Only the
   * current version; once the certificate has issued, the names in the check
   * sheet PDF and the ZIP that went out are fixed. The old and new names are
   * the result, so the audit trail shows the rename.
   */
  async 'evidence.label'(db, p, ctx) {
    if (p.evidenceId == null) throw reject('evidenceId is required');
    const cur = await db.query(
      `SELECT e.id, e.job_id, e.label, EXISTS (SELECT 1 FROM evidence n WHERE n.supersedes_id = e.id) AS replaced,
              EXISTS (SELECT 1 FROM certificate c WHERE c.job_id = e.job_id) AS issued
       FROM evidence e WHERE e.id = $1`, [p.evidenceId]);
    if (!cur.rows.length) throw reject(`evidence ${p.evidenceId} not found`);
    const e = cur.rows[0];
    if (p.jobId != null && Number(e.job_id) !== Number(p.jobId)) throw reject(`evidence ${p.evidenceId} is not part of job ${p.jobId}`);
    if (e.replaced) throw reject(`evidence ${p.evidenceId} has been replaced by a later version: name the current version`);
    if (e.issued) throw reject('the certificate for this job has issued: evidence names stay as they were sent');
    const to = evidenceLabel(p.label);
    // Something typed that leaves nothing a file name can carry is refused,
    // never taken as "clear the name".
    if (to == null && String(p.label ?? '').trim() !== '') throw reject('the name has no letters or numbers a file name can carry (A-Z, 0-9)');
    await db.query(`UPDATE evidence SET label = $2 WHERE id = $1`, [p.evidenceId, to]);
    return { evidenceId: e.id, jobId: e.job_id, from: e.label ?? null, to };
  },

  /**
   * The reviewer's assessment of one piece of evidence (Q3, 20 Oct 2026):
   * accepted as showing compliance, or not accepted with the reason. Only the
   * current version is reviewed; who and when come from the session.
   */
  async 'evidence.review'(db, p, ctx) {
    if (ctx.role && !EVIDENCE_REVIEWERS.has(ctx.role)) {
      throw reject(`Role: reviewing evidence needs a reviewer or a compliance certifier; signed in as ${ctx.role}`, 'P0001');
    }
    if (p.evidenceId == null) throw reject('evidenceId is required');
    if (p.state !== 'accepted' && p.state !== 'not_accepted') throw reject("state must be 'accepted' or 'not_accepted'");
    const note = textOrNull(p.note);
    if (p.state === 'not_accepted' && !note) {
      throw reject('IPS 21(1)(e): evidence that is not accepted must say why (a note for the person who supplied it)', 'P0001');
    }
    if (!ctx.userId) throw reject('IPS 21(1)(e): a review needs an authenticated reviewer', 'P0001');
    const cur = await db.query(
      `SELECT e.id, e.job_id, EXISTS (SELECT 1 FROM evidence n WHERE n.supersedes_id = e.id) AS replaced
       FROM evidence e WHERE e.id = $1`, [p.evidenceId]);
    if (!cur.rows.length) throw reject(`evidence ${p.evidenceId} not found`);
    const e = cur.rows[0];
    if (p.jobId != null && Number(e.job_id) !== Number(p.jobId)) throw reject(`evidence ${p.evidenceId} is not part of job ${p.jobId}`);
    if (e.replaced) throw reject(`evidence ${p.evidenceId} has been replaced (superseded) by a later version: review the current version`);
    const r = await db.query(
      `UPDATE evidence SET review_state = $2, review_note = $3, reviewed_by = $4,
                           reviewed_at = COALESCE($5::timestamptz, now())
       WHERE id = $1 RETURNING id, review_state`,
      [p.evidenceId, p.state, note, ctx.userId, ctx.occurredAt ?? null]);
    return { evidenceId: r.rows[0].id, state: r.rows[0].review_state, jobId: e.job_id };
  },

  /** Move a job through the process flow. The DB trigger enforces legality. */
  async 'job.transition'(db, p, ctx) {
    const moved = await db.query(`UPDATE job SET stage = $2 WHERE id = $1 AND stage IS DISTINCT FROM $2 RETURNING id`, [p.jobId, p.toStage]);
    if (!moved.rows.length) throw reject(`job ${p.jobId} not found or already at ${p.toStage}`);
    await db.query(
      `UPDATE job_stage_transition
         SET actor_id = $2, reason = $3, occurred_at = COALESCE($4::timestamptz, occurred_at)
       WHERE id = (SELECT max(id) FROM job_stage_transition WHERE job_id = $1)`,
      [p.jobId, ctx.userId ?? null, p.reason ?? null, ctx.occurredAt ?? null]
    );
    return { jobId: p.jobId, stage: p.toStage };
  },

  /** IPS 23: declare (or deny) a conflict of interest for a job. */
  async 'interest.declare'(db, p, ctx) {
    const r = await db.query(
      `INSERT INTO interest_declaration (job_id, certifier_id, conflict_found, description, mitigation)
       VALUES ($1,$2,$3,$4,$5)
       ON CONFLICT (job_id, certifier_id) DO UPDATE SET
         conflict_found = EXCLUDED.conflict_found,
         description    = EXCLUDED.description,
         mitigation     = EXCLUDED.mitigation,
         declared_at    = now()
       RETURNING id`,
      [p.jobId, p.certifierId ?? ctx.userId, !!p.conflictFound, p.description ?? null, p.mitigation ?? null]
    );
    return { declarationId: r.rows[0].id };
  },

  /**
   * IPS 21(5): sign the sheet's declaration, or confirm scope of authorisation.
   * A signature is a (who, when) pair; the who is the authenticated user, never
   * a payload field, so a device cannot sign as someone else.
   */
  async 'inspection.sign'(db, p, ctx) {
    const which = p.which === 'scope' ? 'scope' : 'declaration';
    if (!ctx.userId) {
      const e = new Error('IPS 21(5): a signature needs an authenticated signer');
      e.code = 'P0001';
      throw e;
    }
    const col = which === 'scope' ? 'scope_confirmed' : 'declaration_signed';
    const r = await db.query(
      `UPDATE inspection
         SET ${col}_at = $2, ${col}_by = $3
       WHERE id = $1
       RETURNING id, ${col}_at AS signed_at, ${col}_by AS signed_by`,
      [p.inspectionId, p.signedAt ?? new Date().toISOString(), ctx.userId]
    );
    if (!r.rows.length) {
      const e = new Error(`inspection ${p.inspectionId} not found`);
      e.code = '22P02';
      throw e;
    }
    return { inspectionId: r.rows[0].id, which, signedAt: r.rows[0].signed_at, signedBy: r.rows[0].signed_by };
  },

  /**
   * Process flow stage 5: a non-compliance becomes a corrective action with a
   * severity (critical / major / minor, the flow's own words), a description
   * of what must change, and a due date. Addressed by finding id, or by the
   * same (inspection, sheet, section, item) key the app uses for findings.
   */
  async 'corrective_action.raise'(db, p, ctx) {
    let findingId = p.findingId ?? null;
    if (!findingId && p.inspectionId && p.templateCode) {
      const itemId = await resolveItemId(db, p.inspectionId, p.templateCode, p.sectionOrdinal, p.itemOrdinal);
      if (itemId) {
        const f = await db.query(`SELECT id FROM finding WHERE inspection_id = $1 AND item_id = $2`,
          [p.inspectionId, itemId]);
        findingId = f.rows[0]?.id ?? null;
      }
    }
    if (!findingId) {
      const e = new Error('a corrective action must name the finding it addresses');
      e.code = '22P02';
      throw e;
    }
    const r = await db.query(
      `INSERT INTO corrective_action (finding_id, severity, description, due_date, status)
       VALUES ($1,$2,$3,$4,'open') RETURNING id`,
      [findingId, p.severity, p.description, p.dueDate ?? null]
    );
    return { correctiveActionId: r.rows[0].id, findingId };
  },

  /**
   * Move a corrective action through open → in_progress → resolved → verified.
   * 'verified' is a claim that a named person re-checked the control (reg
   * 6.24, process flow stage 6), so the verifier is the authenticated user.
   */
  async 'corrective_action.update'(db, p, ctx) {
    const status = p.status;
    const cur = await db.query(`SELECT status FROM corrective_action WHERE id = $1`, [p.correctiveActionId]);
    if (!cur.rows.length) throw reject(`corrective action ${p.correctiveActionId} not found`);
    if (cur.rows[0].status === 'verified' && status !== 'verified' && !canDecide(ctx.role)) {
      throw reject(`Role: reopening a verified corrective action needs a compliance certifier; signed in as ${ctx.role}`, 'P0001');
    }
    if (status === 'verified' && !ctx.userId) {
      const e = new Error('reg 6.24: verifying a corrective action needs an authenticated verifier');
      e.code = 'P0001';
      throw e;
    }
    const r = await db.query(
      `UPDATE corrective_action
         SET status        = $2,
             description   = COALESCE($3, description),
             due_date      = COALESCE($4, due_date),
             reverified_by = CASE WHEN $2 = 'verified' THEN $5 ELSE reverified_by END,
             reverified_at = CASE WHEN $2 = 'verified' THEN COALESCE($6, now()) ELSE reverified_at END
       WHERE id = $1
       RETURNING id, status`,
      [p.correctiveActionId, status, p.description ?? null, p.dueDate ?? null,
       ctx.userId ?? null, p.verifiedAt ?? null]
    );
    if (!r.rows.length) {
      const e = new Error(`corrective action ${p.correctiveActionId} not found`);
      e.code = '22P02';
      throw e;
    }
    return { correctiveActionId: r.rows[0].id, status: r.rows[0].status };
  },

  /**
   * The subject block of a form sheet (applicant, PCBU): label → value,
   * merged so a device that edited one field does not blank the others.
   */
  async 'job.subject.set'(db, p, ctx) {
    if (!isPlainObject(p.fields)) throw reject('fields must be an object of label → value');
    // A maximum quantity is a number (kg or L, as the field says), or empty
    // to clear it: "about 5 tonnes" cannot be checked against a limit.
    for (const [k, v] of Object.entries(p.fields)) {
      if (QUANTITY_KEYS.has(k) && Number.isNaN(parseQuantity(v))) throw reject(`IPS 8: ${k} must be a number, e.g. 4500`);
    }
    // The certificate prints from the subject (form kinds; r 17.97(1) for a
    // container): once it has issued, the subject stays as it was issued.
    const issued = await db.query(`SELECT 1 FROM certificate WHERE job_id = $1`, [p.jobId]);
    if (issued.rows.length) throw reject('the certificate for this job has issued: its details stay as they were issued');
    const r = await db.query(
      `UPDATE job SET subject = subject || $2::jsonb WHERE id = $1 RETURNING subject`,
      [p.jobId, JSON.stringify(p.fields ?? {})]
    );
    if (!r.rows.length) { const e = new Error(`job ${p.jobId} not found`); e.code = '22P02'; throw e; }
    return { jobId: p.jobId, subject: r.rows[0].subject };
  },

  /** One unit of a job (a cylinder batch), by ordinal; fields label → value. */
  async 'job.unit.upsert'(db, p, ctx) {
    if (p.fields != null && !isPlainObject(p.fields)) throw reject('fields must be an object of label → value');
    const r = await db.query(
      `INSERT INTO job_unit (job_id, ordinal, fields) VALUES ($1,$2,$3::jsonb)
       ON CONFLICT (job_id, ordinal) DO UPDATE SET fields = job_unit.fields || EXCLUDED.fields, updated_at = now()
       RETURNING id, ordinal, fields`,
      [p.jobId, p.ordinal, JSON.stringify(p.fields ?? {})]
    );
    return { unitId: r.rows[0].id, ordinal: r.rows[0].ordinal };
  },

  /**
   * Removing a unit closes the gap: the units after it move up one, as they
   * do in the app's list, so the next edit to "unit 2" lands on the same
   * batch on both sides. Two steps because (job_id, ordinal) is unique.
   */
  async 'job.unit.remove'(db, p, ctx) {
    const r = await db.query(`DELETE FROM job_unit WHERE job_id = $1 AND ordinal = $2`, [p.jobId, p.ordinal]);
    await db.query(`UPDATE job_unit SET ordinal = -ordinal WHERE job_id = $1 AND ordinal > $2`, [p.jobId, p.ordinal]);
    await db.query(`UPDATE job_unit SET ordinal = -ordinal - 1, updated_at = now() WHERE job_id = $1 AND ordinal < 0`, [p.jobId]);
    return { jobId: p.jobId, ordinal: p.ordinal, removed: r.rowCount ?? r.affectedRows ?? 0 };
  },

  /** IPS 21(2)(a): a communication with the applicant is a statutory record. */
  async 'communication.record'(db, p, ctx) {
    const r = await db.query(
      `INSERT INTO communication (job_id, direction, medium, party, summary, body, occurred_at, recorded_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,
      [p.jobId, p.direction, p.medium, p.party, p.summary, p.body ?? null,
       p.occurredAt ?? new Date().toISOString(), ctx.userId ?? null]
    );
    return { communicationId: r.rows[0].id };
  },

  /**
   * Archive (or bring back) a client: it leaves the board and the reminders;
   * its jobs and documents stay readable. Certifier only (roles.mjs).
   */
  async 'client.archive'(db, p, ctx) {
    if (p.clientId == null) throw reject('clientId is required');
    if (p.archived !== undefined && typeof p.archived !== 'boolean') throw reject('archived must be true or false');
    const archived = p.archived !== false;
    const r = await db.query(
      `UPDATE client SET archived_at = CASE WHEN $2 THEN COALESCE(archived_at, now()) END,
                         archived_by = CASE WHEN $2 THEN COALESCE(archived_by, $3) END
       WHERE id = $1 RETURNING id, archived_at`,
      [p.clientId, archived, ctx.userId ?? null]
    );
    if (!r.rows.length) throw reject(`client ${p.clientId} not found`);
    return { clientId: r.rows[0].id, archived };
  },

  // ── hard delete (30 Oct 2026, docs/20261030-live-cleanup) ─────────────────

  /**
   * Delete a job created by mistake (Tatenda Katai, 30 Oct 2026). Certifier
   * or admin (roles.mjs). Refused once the job holds an attestation by a
   * person: a certificate (IPS 8), a signed declaration or scope (IPS 21(5)),
   * a register-of-interests entry (IPS 23), a peer review (reg 17.91) or
   * evidence accepted as showing compliance (IPS 21(1)(e)). The job's own
   * location and site go with it when nothing else uses them. Evidence
   * objects nobody else names are listed in the result; the route removes
   * them after commit. The job's earlier sync events stay (IPS 22).
   */
  async 'job.purge'(db, p) {
    if (p.jobId == null) throw reject('jobId is required');
    return purgeJob(db, p.jobId);
  },

  /**
   * Delete an archived client permanently, certificates and all: the demo
   * set. An administrator or the certificate holder only, because the
   * certificates it destroys are in the holder's name (migration 016).
   * Refused unless the client is already archived, so a purge never removes
   * something a person can still see on a screen.
   */
  async 'client.purge'(db, p, ctx) {
    if (p.clientId == null) throw reject('clientId is required');
    if (ctx.role) {
      const u = ctx.userId != null
        ? await db.query(`SELECT is_certificate_holder FROM app_user WHERE id = $1`, [ctx.userId])
        : { rows: [] };
      const allowed = ctx.role === 'admin' || (ctx.role === 'certifier' && u.rows[0]?.is_certificate_holder === true);
      if (!allowed) {
        throw reject(`Role: deleting a client permanently needs an administrator or the certificate holder; signed in as ${ctx.role}`, 'P0001');
      }
    }
    return purgeClient(db, p.clientId);
  },

  // ── peer review and conditions (phase 2, package B; Tatenda Katai, 20 Oct 2026) ──

  /**
   * Q5: a job on a reg 17.91 report of an existing stationary container
   * system needs a peer review. Set at New job; a certifier can change it.
   */
  async 'job.peer_review_required'(db, p, ctx) {
    if (typeof p.required !== 'boolean') throw reject('required must be true or false');
    if (p.required === false) {
      const k = await db.query(`SELECT class_key FROM job WHERE id = $1`, [p.jobId]);
      if (peerReviewFor(sheetSet(k.rows[0]?.class_key), false).locked) throw reject('reg 17.91: every job on this sheet set is peer reviewed; the flag cannot be switched off', 'P0001');
    }
    const r = await db.query(`UPDATE job SET peer_review_required = $2 WHERE id = $1 RETURNING id`, [p.jobId, p.required]);
    if (!r.rows.length) throw reject(`job ${p.jobId} not found`);
    return { jobId: p.jobId, peerReviewRequired: p.required };
  },

  /** A comment in the peer review thread, by the peer reviewer or the team. */
  async 'peer_review.comment'(db, p, ctx) {
    await flaggedJob(db, p.jobId);
    const body = textOrNull(p.body);
    if (!body) throw reject('a comment needs some text');
    if (!ctx.userId) throw reject('reg 17.91: a peer review comment needs an authenticated author', 'P0001');
    if (p.findingId != null) {
      const own = await db.query(
        `SELECT 1 FROM finding f JOIN inspection i ON i.id = f.inspection_id WHERE f.id = $1 AND i.job_id = $2`,
        [p.findingId, p.jobId]);
      if (!own.rows.length) throw reject(`finding ${p.findingId} is not part of job ${p.jobId}`);
    }
    const r = await db.query(
      `INSERT INTO peer_review_comment (job_id, author_id, finding_id, body) VALUES ($1,$2,$3,$4) RETURNING id`,
      [p.jobId, ctx.userId, p.findingId ?? null, body]);
    return { commentId: r.rows[0].id };
  },

  /**
   * The peer reviewer's formal decision on the job as it stands now: the
   * snapshot hash is the server's, never the device's, so an approval cannot
   * be claimed for a version nobody saw.
   */
  async 'peer_review.decide'(db, p, ctx) {
    await flaggedJob(db, p.jobId);
    if (!['approved', 'changes_requested'].includes(p.decision)) throw reject("decision must be 'approved' or 'changes_requested'");
    const comment = textOrNull(p.comment);
    if (p.decision === 'changes_requested' && !comment) {
      throw reject('reg 17.91: a request for changes must say what needs to change', 'P0001');
    }
    if (!ctx.userId) throw reject('reg 17.91: a peer review decision needs an authenticated peer reviewer', 'P0001');
    const hash = await jobSnapshotHash(db, p.jobId);
    const r = await db.query(
      `INSERT INTO peer_review (job_id, reviewer_id, decision, comment, snapshot_hash) VALUES ($1,$2,$3,$4,$5) RETURNING id`,
      [p.jobId, ctx.userId, p.decision, comment, hash]);
    return { peerReviewId: r.rows[0].id, decision: p.decision, snapshotHash: hash };
  },

  /**
   * Q7: a condition of a conditional certificate is met, verified by a
   * certifier (roles.mjs), who and when recorded. The job leaves
   * certificate_issued only once every condition is verified (migration 016).
   */
  async 'condition.verify'(db, p, ctx) {
    const id = p.conditionId;
    if (!(Number.isInteger(id) && id > 0) && !(typeof id === 'string' && /^[1-9][0-9]{0,17}$/.test(id))) {
      throw reject('conditionId must be a positive integer');
    }
    if (!ctx.userId) throw reject('reg 6.24: verifying a condition needs an authenticated certifier', 'P0001');
    const cur = await db.query(
      `SELECT cc.verified_at, c.job_id FROM certificate_condition cc JOIN certificate c ON c.id = cc.certificate_id WHERE cc.id = $1`, [id]);
    if (!cur.rows.length) throw reject(`condition ${id} not found`);
    if (p.jobId != null && Number(cur.rows[0].job_id) !== Number(p.jobId)) throw reject(`condition ${id} is not part of job ${p.jobId}`);
    if (cur.rows[0].verified_at) throw reject(`reg 6.24: condition ${id} is already verified`, 'P0001');
    const r = await db.query(
      `UPDATE certificate_condition SET verified_by = $2, verified_at = COALESCE($3::timestamptz, now()), verification_note = $4
       WHERE id = $1 RETURNING id, verified_at`,
      [id, ctx.userId, ctx.occurredAt ?? null, textOrNull(p.note)]);
    return { conditionId: r.rows[0].id, verifiedAt: r.rows[0].verified_at };
  },

  /**
   * The certificate was entered in WorkSafe's register (reg 6.22(5), 6.24(3);
   * a refusal: WorkSafe was notified, IPS cl 11). Records the day, and the
   * register number when the certificate has none yet. Recorded once.
   */
  async 'certificate.register'(db, p, ctx) {
    if (p.certificateId == null) throw reject('certificateId is required');
    const on = String(p.registeredOn ?? '');
    const day = /^\d{4}-\d{2}-\d{2}$/.test(on) ? new Date(`${on}T00:00:00Z`) : null;
    if (!day || Number.isNaN(day.getTime()) || day.toISOString().slice(0, 10) !== on) throw reject('registeredOn must be a date (yyyy-mm-dd)');
    const c = await db.query(
      `SELECT job_id, issue_date::text AS issued, (worksafe_registered_at AT TIME ZONE 'Pacific/Auckland')::date::text AS done
       FROM certificate WHERE id = $1`, [p.certificateId]);
    if (!c.rows.length) throw reject(`certificate ${p.certificateId} not found`);
    if (p.jobId != null && Number(c.rows[0].job_id) !== Number(p.jobId)) throw reject(`certificate ${p.certificateId} is not job ${p.jobId}'s`);
    // A correction (a mistyped date or number) is a certifier's, with a reason;
    // the event log keeps both (roles.mjs; adviser round 1 on the register, 3).
    const correction = typeof p.correction === 'string' && p.correction.trim() ? p.correction.trim() : null;
    if (c.rows[0].done && !correction) throw reject(`already recorded as entered in the register on ${c.rows[0].done}: to correct it, give the reason`);
    if (on < c.rows[0].issued) throw reject(`the register entry cannot be before the certificate was issued (${c.rows[0].issued})`);
    const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Pacific/Auckland' });
    if (on > today) throw reject('the register entry date cannot be in the future');
    const number = typeof p.registerNumber === 'string' && p.registerNumber.trim() ? p.registerNumber.trim() : null;
    await db.query(
      // Noon in New Zealand: the same calendar day wherever it is read.
      `UPDATE certificate SET worksafe_registered_at = ($2::date + time '12:00') AT TIME ZONE 'Pacific/Auckland',
              register_number = CASE WHEN $4 THEN COALESCE($3, register_number) ELSE COALESCE(register_number, $3) END
       WHERE id = $1`,
      [p.certificateId, on, number, correction != null]);
    return { certificateId: Number(p.certificateId), registeredOn: on };
  },

  /**
   * Put a client's site on the map (docs/20261129-landing, Phase 2). The
   * position is the looked-up or hand-placed result, chosen in the dialog;
   * the lookup is not repeated here, so the event replays offline (B13).
   * Keyed by client + address key: every job at that address shares the pin,
   * and purging one job leaves it (adviser round 3, 1). The newest by
   * occurredAt wins, so a placement queued offline days ago cannot overwrite
   * a later correction (adviser round 3, 8).
   */
  async 'site.place'(db, p, ctx) {
    if (p.siteId == null) throw reject('siteId is required');
    const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
    const lat = num(p.lat), lon = num(p.lon);
    if (lat == null || lat < -53 || lat > -28) throw reject('lat must be a number within New Zealand (-53 to -28)');
    if (lon == null || !inNz(lat, lon)) throw reject('lon must be a number within New Zealand (165 to 180, or -180 to -175 for the Chatham Islands)');
    const region = p.region == null || p.region === '' ? null : String(p.region);
    if (region != null && !NZ_REGIONS.includes(region)) throw reject(`region "${region}" is not one of: ${NZ_REGIONS.join(', ')}`);
    if (!['lookup', 'adjusted', 'hand'].includes(p.source)) throw reject('source must be lookup, adjusted or hand');
    // The key is computed in SQL, exactly as /api/places and the job page join
    // on it (adviser round 4, 1: JS trim() also strips tabs and newlines).
    const s = await db.query(
      `SELECT s.client_id, s.address, ${addressKeySql('s.address')} AS akey, c.archived_at
       FROM site s JOIN client c ON c.id = s.client_id WHERE s.id = $1`, [p.siteId]);
    if (!s.rows.length) throw reject(`site ${p.siteId} not found`);
    if (s.rows[0].archived_at) throw reject('the client is archived: restore it before placing its sites');
    if (!s.rows[0].akey) throw reject('the site has no address to place');
    // A device clock running ahead must not lock the pin against later corrections (adviser round 4, 2).
    const r = await db.query(
      `INSERT INTO site_place (client_id, address_key, lat, lon, region, source, placed_address, placed_at, placed_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, LEAST(COALESCE($8::timestamptz, now()), now()), $9)
       ON CONFLICT (client_id, address_key) DO UPDATE
         SET lat = EXCLUDED.lat, lon = EXCLUDED.lon, region = EXCLUDED.region, source = EXCLUDED.source,
             placed_address = EXCLUDED.placed_address, placed_at = EXCLUDED.placed_at, placed_by = EXCLUDED.placed_by
         WHERE site_place.placed_at <= EXCLUDED.placed_at
       RETURNING client_id`,
      [s.rows[0].client_id, s.rows[0].akey, lat, lon, region, p.source, s.rows[0].address, ctx.occurredAt ?? null, ctx.userId ?? null]);
    // A newer placement is already stored: recorded as applied, nothing changed.
    return { siteId: Number(p.siteId), placed: r.rows.length > 0 };
  },
};

/** Who may accept evidence (Q3): not a viewer, not a peer reviewer. */
export const EVIDENCE_REVIEWERS = new Set(['reviewer', 'admin', 'certifier']);

/**
 * What putting an open inspection onto one more sheet would do, without
 * doing it (the preview route reads it; inspection.add_template applies it).
 * The sheet must be current and in the job's set; the job must not have a
 * certificate. The set's omits for the new sheet are left out (site plan §3
 * on a location). An omitted section of a sheet already pinned (general §8,
 * which the tab replaces) is left out only if nothing on it was answered: an
 * answered section stays, so nothing recorded leaves the PDF.
 */
export async function planAddTemplate(db, inspectionId, code) {
  if (inspectionId == null) throw reject('inspectionId is required');
  const i = await db.query(
    `SELECT i.job_id, j.class_key, EXISTS (SELECT 1 FROM certificate c WHERE c.job_id = i.job_id) AS issued
     FROM inspection i JOIN job j ON j.id = i.job_id WHERE i.id = $1 FOR UPDATE OF i`, [inspectionId]);
  if (!i.rows.length) throw reject(`inspection ${inspectionId} not found`);
  const { job_id: jobId, class_key: classKey, issued } = i.rows[0];
  if (issued) throw reject('the certificate for this job has issued: its check sheets stay as they were');
  const set = sheetSet(classKey);
  if (!set?.templates?.includes(code)) throw reject(`${code} is not one of the check sheets for this job's class`);
  const t = await db.query(`SELECT id, revision FROM checksheet_template WHERE code = $1 AND status = 'current' ORDER BY revision DESC LIMIT 1`, [code]);
  if (!t.rows.length) throw reject(`no current ${code} check sheet`);
  const pinned = await db.query(
    `SELECT t.code FROM inspection_template p JOIN checksheet_template t ON t.id = p.template_id WHERE p.inspection_id = $1`, [inspectionId]);
  const pinnedCodes = pinned.rows.map((r) => r.code);
  if (pinnedCodes.includes(code)) throw reject(`this inspection is already on ${code}`);
  const leaveOut = [], keeps = [];
  for (const s of set.omit ?? []) {
    for (const ordinal of s.ordinals ?? []) {
      if (s.template === code) { leaveOut.push({ template: code, ordinal }); continue; }
      if (s.when && s.when !== code && !pinnedCodes.includes(s.when)) continue;
      if (!pinnedCodes.includes(s.template)) continue;
      const st = await db.query(
        `SELECT EXISTS (SELECT 1 FROM inspection_section_excluded x WHERE x.inspection_id = $1 AND x.section_id = s.id) AS out,
                EXISTS (SELECT 1 FROM finding f JOIN checksheet_item it ON it.id = f.item_id
                        WHERE f.inspection_id = $1 AND it.section_id = s.id) AS answered
         FROM checksheet_section s JOIN checksheet_template t ON t.id = s.template_id
         JOIN inspection_template p ON p.template_id = t.id AND p.inspection_id = $1
         WHERE t.code = $2 AND s.ordinal = $3`, [inspectionId, s.template, ordinal]);
      const row = st.rows[0];
      if (!row || row.out) continue;
      if (row.answered) keeps.push(`${s.template}#${ordinal}`);
      else leaveOut.push({ template: s.template, ordinal });
    }
  }
  const key = (x) => `${x.template}#${x.ordinal}`;
  return {
    jobId, inspectionId, adds: code, revision: t.rows[0].revision, templateId: t.rows[0].id, leaveOut,
    leavesOut: leaveOut.map(key).sort(),
    keeps: keeps.sort(),
    keepsWhy: keeps.length ? 'answered on this job: kept on the record and the check sheet PDF' : null,
  };
}

/** The version [p.supersedesId] names, checked: same job, not already replaced. */
async function priorVersion(db, p) {
  const id = p.supersedesId;
  if (!(Number.isInteger(id) && id > 0) && !(typeof id === 'string' && /^[1-9][0-9]{0,17}$/.test(id))) {
    throw reject('supersedesId must be a positive integer');
  }
  const r = await db.query(
    `SELECT e.id, e.job_id, e.inspection_id, e.finding_id, e.version, e.appendix_category, e.label,
            EXISTS (SELECT 1 FROM evidence n WHERE n.supersedes_id = e.id) AS replaced
     FROM evidence e WHERE e.id = $1`, [id]);
  if (!r.rows.length) throw reject(`evidence ${id} not found: nothing to replace`);
  const prior = r.rows[0];
  if (p.jobId == null) p.jobId = prior.job_id;
  else if (Number(prior.job_id) !== Number(p.jobId)) {
    throw reject(`a new version must be on the same job as the version it replaces (evidence ${id} is on job ${prior.job_id})`);
  }
  if (prior.replaced) throw reject(`evidence ${id} is already replaced by a later version: replace the current version`);
  return prior;
}

/** The job, if it is flagged for a peer review; a refusal otherwise. */
async function flaggedJob(db, jobId) {
  if (jobId == null) throw reject('jobId is required');
  const j = await db.query(`SELECT peer_review_required FROM job WHERE id = $1`, [jobId]);
  if (!j.rows.length) throw reject(`job ${jobId} not found`);
  if (!j.rows[0].peer_review_required) throw reject(`reg 17.91: job ${jobId} is not flagged for a peer review`, 'P0001');
}

export const EVENT_TYPES = Object.keys(handlers);

/**
 * Apply a batch of client events idempotently.
 *
 * @param db      pg Pool/Client or PGlite — anything with query(sql, params)
 * @param ctx     { deviceId, userId }
 * @param events  [{ id, type, payload, occurredAt }]
 * @returns       { applied: [...], rejected: [...], duplicate: [...] }
 */
export async function applyEvents(db, ctx, events) {
  const applied = [];
  const rejected = [];
  const duplicate = [];

  await db.query(
    `INSERT INTO device (id, user_id, last_seen_at) VALUES ($1, $2, now())
     ON CONFLICT (id) DO UPDATE SET last_seen_at = now(), user_id = COALESCE(EXCLUDED.user_id, device.user_id)`,
    [ctx.deviceId, ctx.userId ?? null]
  );

  for (const ev of events) {
    // Idempotency: the client UUID is the primary key. A replay is a no-op.
    const seen = await db.query(
      `SELECT outcome, reject_clause, reject_reason, result FROM sync_event WHERE id = $1`, [ev.id]);
    if (seen.rows.length) {
      const s = seen.rows[0];
      // A replay of a rejected event is still rejected, and the app still
      // needs the clause. Only the outcome label changes.
      duplicate.push({
        id: ev.id,
        previousOutcome: s.outcome,
        ...(s.outcome === 'rejected' ? { clause: s.reject_clause, reason: s.reject_reason } : {}),
        ...(s.outcome === 'applied' && s.result != null ? { result: s.result } : {}),
      });
      continue;
    }

    // Shape first: a payload the history queries cannot read is rejected
    // before anything is written, with a reason the device can act on.
    const badId = badIdField(ev.payload);
    const when = validWhen(ev.occurredAt);
    if (badId || when === undefined) {
      const reason = badId ? `${badId} must be a positive integer` : `occurredAt "${ev.occurredAt}" is not a date`;
      rejected.push({ id: ev.id, type: ev.type, clause: null, reason });
      await recordSync(db, { ...ev, occurredAt: when ?? null }, ctx, 'rejected', null, reason);
      continue;
    }

    const handler = handlers[ev.type];
    if (!handler) {
      rejected.push({ id: ev.id, clause: null, reason: `unknown event type "${ev.type}"` });
      await recordSync(db, ev, ctx, 'rejected', null, `unknown event type "${ev.type}"`);
      continue;
    }

    await db.query('SAVEPOINT ev');
    try {
      // Role first: a reviewer's signature must never reach the database.
      checkEventRole(ev.type, ev.payload ?? {}, ctx.role);
      const result = await handler(db, ev.payload ?? {}, { ...ctx, occurredAt: when });
      await db.query('RELEASE SAVEPOINT ev');
      await recordSync(db, ev, ctx, 'applied', null, null, result);
      applied.push({ id: ev.id, type: ev.type, result });
    } catch (err) {
      await db.query('ROLLBACK TO SAVEPOINT ev');
      const why = explain(err);
      if (!isClientError(err)) {
        // Not the client's fault — surface it, don't bury it as a rejection.
        throw Object.assign(new Error(`event ${ev.id} (${ev.type}): ${why.reason}`), { cause: err });
      }
      await recordSync(db, ev, ctx, 'rejected', why.clause, why.reason);
      rejected.push({ id: ev.id, type: ev.type, clause: why.clause, reason: why.reason });
    }
  }

  return { applied, rejected, duplicate };
}

async function recordSync(db, ev, ctx, outcome, clause = null, reason = null, result = null) {
  const when = validWhen(ev.occurredAt) ?? new Date().toISOString();
  await db.query(
    `INSERT INTO sync_event (id, device_id, user_id, type, payload, occurred_at, outcome, reject_clause, reject_reason, result)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
     ON CONFLICT (id) DO NOTHING`,
    [ev.id, ctx.deviceId, ctx.userId ?? null, ev.type, JSON.stringify(ev.payload ?? {}),
     when, outcome, clause, reason, result == null ? null : JSON.stringify(result)]
  );
}
