#!/usr/bin/env node
/**
 * Phase 0 of the site plan / SCS change (docs/20261117/CHANGE_GRAPH.md B2, F1):
 * an inspection's answers stay inside the templates it was opened on.
 *
 * Before: a finding on a code the inspection never pinned, or on an item only
 * a newer revision has, was filed against the current template: off the
 * check sheet PDF, yet counted as an open non-compliance. Now it is refused
 * with a reason, and nothing is stored.
 *
 * Own PGlite; the extra template revision and code are this test's own rows.
 */
import { randomUUID } from 'crypto';
import request from 'supertest';

import { connect, migrate, seedDefaults } from '../src/db.mjs';
import { buildApp } from '../src/app.mjs';

let pass = 0;
const problems = [];
async function step(name, fn) {
  try { const msg = await fn(); pass++; console.log(`  ok    ${name}${msg ? `\n        ${msg}` : ''}`); }
  catch (e) { problems.push(`${name}: ${e.message}`); console.log(`  FAIL  ${name}\n        ${e.message}`); }
}
const expect = (cond, msg) => { if (!cond) throw new Error(msg); };

const db = await connect({ url: null });
await migrate(db);
await seedDefaults(db);
const app = buildApp(db);
const api = request(app);
const H = { 'x-device-id': 'pin-test', 'x-user-id': '1' };
const ev = (type, payload) => ({ id: randomUUID(), type, payload, occurredAt: new Date().toISOString() });
const sync = (events) => api.post('/api/sync').set(H).send({ deviceId: 'pin-test', userId: 1, events });
const GENERAL = 'wks17-general', CLASS68 = 'wks17-class-6-1a-6-1b-6-1c-8-2a-8';

const created = await api.post('/api/jobs').set(H).send({
  client: { legalName: 'Pin Strict Test Limited' }, site: { address: '1 Pin Road' }, location: { name: 'Pin store' }, classKey: 'class_6_8',
});
const { jobId, hsLocationId } = created.body;
const opened = await sync([ev('inspection.open', { jobId, hsLocationId, equipmentUsed: 'iPad', templateCodes: [GENERAL, CLASS68] })]);
const inspectionId = opened.body.applied[0].result.inspectionId;
const findingsOf = async () => Number((await db.query(`SELECT count(*) FROM finding WHERE inspection_id = $1`, [inspectionId])).rows[0].count);

// A newer revision of the general sheet that gains an item (8.3), and a new code (a "tab").
const gen = (await db.query(`SELECT * FROM checksheet_template WHERE code = $1 AND status = 'current'`, [GENERAL])).rows[0];
const newRev = (await db.query(
  `INSERT INTO checksheet_template (code, revision, title, status)
   VALUES ($1, $2, $3, 'current') RETURNING id`,
  [GENERAL, Number(gen.revision) + 100, gen.title])).rows[0].id;
await db.query(`UPDATE checksheet_template SET status = 'superseded' WHERE id = $1`, [gen.id]);
const sec8 = (await db.query(`INSERT INTO checksheet_section (template_id, ordinal, title) VALUES ($1, 8, 'Site Plan') RETURNING id`, [newRev])).rows[0].id;
for (const o of [1, 2, 3]) await db.query(`INSERT INTO checksheet_item (section_id, ordinal, action, records) VALUES ($1, $2, $3, 'A site plan')`, [sec8, o, `Site plan item ${o}`]);
const tab = (await db.query(
  `INSERT INTO checksheet_template (code, revision, title, status) VALUES ('pin-strict-tab', 1, 'Site plan', 'current') RETURNING id`)).rows[0].id;
const tabSec = (await db.query(`INSERT INTO checksheet_section (template_id, ordinal, title) VALUES ($1, 1, 'Common') RETURNING id`, [tab])).rows[0].id;
await db.query(`INSERT INTO checksheet_item (section_id, ordinal, action, records) VALUES ($1, 1, 'PCBU name shown', 'A site plan')`, [tabSec]);

await step('a finding on a pinned item still lands on the pinned revision', async () => {
  const s = await sync([ev('finding.upsert', { inspectionId, templateCode: GENERAL, sectionOrdinal: 8, itemOrdinal: 1, status: 'compliant' })]);
  expect(s.body.applied.length === 1, JSON.stringify(s.body.rejected));
  const r = await db.query(`SELECT t.id FROM finding f JOIN checksheet_item i ON i.id = f.item_id JOIN checksheet_section s ON s.id = i.section_id
                            JOIN checksheet_template t ON t.id = s.template_id WHERE f.inspection_id = $1`, [inspectionId]);
  expect(String(r.rows[0].id) === String(gen.id), `landed on template ${r.rows[0].id}, pinned is ${gen.id}`);
});

await step('an item only a newer revision has (8.3) is refused, nothing stored', async () => {
  const before = await findingsOf();
  const s = await sync([ev('finding.upsert', { inspectionId, templateCode: GENERAL, sectionOrdinal: 8, itemOrdinal: 3, status: 'non_compliant', failureReason: 'x' })]);
  expect(s.body.rejected.length === 1 && /opened on|not on the check sheet/i.test(s.body.rejected[0].reason), JSON.stringify(s.body));
  expect((await findingsOf()) === before, 'a finding was stored');
});

await step('a code the inspection never pinned (a new tab) is refused, nothing stored', async () => {
  const before = await findingsOf();
  const s = await sync([ev('finding.upsert', { inspectionId, templateCode: 'pin-strict-tab', sectionOrdinal: 1, itemOrdinal: 1, status: 'non_compliant', failureReason: 'x' })]);
  expect(s.body.rejected.length === 1, JSON.stringify(s.body));
  expect((await findingsOf()) === before, 'a finding was stored');
});

await step('a photograph filed against an unpinned item is kept on the job, unfiled, with a warning (never lost)', async () => {
  const s = await sync([ev('evidence.attach', { jobId, inspectionId, templateCode: 'pin-strict-tab', sectionOrdinal: 1, itemOrdinal: 1,
    kind: 'photo', sha256: 'a'.repeat(64), mime: 'image/jpeg', bytes: 10, capturedByName: 'Bryan Wilson', capturedByOccupation: 'Compliance certifier',
    capturedAt: new Date().toISOString(), capturedWhere: 'Pin store' })]);
  const a = s.body.applied?.[0]?.result;
  expect(a && a.findingId == null && /not filed/.test(a.warning ?? ''), JSON.stringify(s.body));
});

await step('an inspection with no pins (older data) never resolves onto the site plan tab', async () => {
  const c = await api.post('/api/jobs').set(H).send({ client: { legalName: 'Pin Strict Old Limited' }, site: { address: '2 Pin Road' }, location: { name: 'Old store' }, classKey: 'class_6_8' });
  const o = await sync([ev('inspection.open', { jobId: c.body.jobId, hsLocationId: c.body.hsLocationId, equipmentUsed: 'iPad' })]);
  const old = o.body.applied[0].result.inspectionId;
  const s = await sync([ev('finding.upsert', { inspectionId: old, templateCode: 'site-plan', sectionOrdinal: 1, itemOrdinal: 1, status: 'compliant' })]);
  expect(s.body.rejected.length === 1 && /site-plan/.test(s.body.rejected[0].reason), JSON.stringify(s.body));
  const g = await sync([ev('finding.upsert', { inspectionId: old, templateCode: CLASS68, sectionOrdinal: 1, itemOrdinal: 1, status: 'compliant' })]);
  expect(g.body.applied.length === 1, `an old inspection still records on its class sheet: ${JSON.stringify(g.body.rejected)}`);
});

await step('the job payload names the pinned codes (what the app shows)', async () => {
  const j = await api.get(`/api/jobs/${jobId}`).set(H);
  const insp = j.body.inspections[0];
  expect(JSON.stringify(insp.template_codes) === JSON.stringify([CLASS68, GENERAL].sort()), JSON.stringify(insp.template_codes));
});

console.log(`\n${pass} passed, ${problems.length} failed`);
if (problems.length) { for (const p of problems) console.log(`  - ${p}`); process.exit(1); }
process.exit(0);
