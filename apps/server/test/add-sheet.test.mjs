#!/usr/bin/env node
/**
 * Moving a job already open onto a new sheet (owner, 17 Nov 2026, Q4: "move
 * them to the new tab as long as we are not distorting what's live";
 * docs/20261117/CHANGE_GRAPH.md).
 *
 * inspection.add_template pins one more current template to an open
 * inspection, the certifier's decision. Nothing recorded changes: every
 * finding, its item and its revision stay as they were. The set's omitted
 * sections are applied to the new sheet (site plan §3 on a location job). The
 * sheet it replaces (general §8) is left out only where it was never
 * answered; an answered §8 stays on the record and on the PDF.
 *
 * Own PGlite; the "site-plan" template and the catalogue entry are this test's own.
 */
import { randomUUID } from 'crypto';
import request from 'supertest';

import { connect, migrate, seedDefaults } from '../src/db.mjs';
import { buildApp } from '../src/app.mjs';
import { hashPasscode } from '../src/auth.mjs';
import { sheetSet } from '../src/scope.mjs';

let pass = 0;
const problems = [];
async function step(name, fn) {
  try { const msg = await fn(); pass++; console.log(`  ok    ${name}${msg ? `\n        ${msg}` : ''}`); }
  catch (e) { problems.push(`${name}: ${e.message}`); console.log(`  FAIL  ${name}\n        ${e.message}`); }
}
const expect = (cond, msg) => { if (!cond) throw new Error(msg); };

const GENERAL = 'wks17-general', CLASS68 = 'wks17-class-6-1a-6-1b-6-1c-8-2a-8';
const db = await connect({ url: null });
await migrate(db);
await seedDefaults(db);
await db.query(`INSERT INTO app_user (full_name, occupation, email, role, passcode_hash) VALUES ('Add Sheet Reviewer','Reviewer','add.reviewer@example.com','reviewer',$1)`, [hashPasscode('rev-pass')]);
const app = buildApp(db);
const api = request(app);
const H = { 'x-device-id': 'add-sheet', 'x-user-id': '1' };
const ev = (type, payload) => ({ id: randomUUID(), type, payload, occurredAt: new Date().toISOString() });
const sync = (events, h = H) => api.post('/api/sync').set(h).send({ deviceId: 'add-sheet', events });

// The real catalogue and seed: class 6/8 offers the site plan tab, omits its §3,
// and omits general §8 only when the tab is on the job.
const real = sheetSet('class_6_8');
if (!real.templates.includes('site-plan')) throw new Error('class_6_8 does not offer site-plan');

// Two jobs opened BEFORE the tab existed in their set (pinned to general + class sheet only).
const open = async (name) => {
  const c = await api.post('/api/jobs').set(H).send({ client: { legalName: `Add Sheet ${name} Limited` }, site: { address: '1 Tab Road' }, location: { name }, classKey: 'class_6_8' });
  const o = await sync([ev('inspection.open', { jobId: c.body.jobId, hsLocationId: c.body.hsLocationId, templateCodes: [GENERAL, CLASS68], equipmentUsed: 'iPad' })]);
  if (!o.body.applied?.length) throw new Error(`open ${name}: ${c.status} ${JSON.stringify(c.body).slice(0, 200)} ${JSON.stringify(o.body).slice(0, 300)}`);
  return { jobId: c.body.jobId, inspectionId: o.body.applied[0].result.inspectionId };
};
const answered = await open('Answered store');
const blank = await open('Blank store');

await sync([ev('finding.upsert', { inspectionId: answered.inspectionId, templateCode: GENERAL, sectionOrdinal: 8, itemOrdinal: 1, status: 'non_compliant', failureReason: 'No north point' }),
            ev('finding.upsert', { inspectionId: answered.inspectionId, templateCode: GENERAL, sectionOrdinal: 1, itemOrdinal: 1, status: 'compliant' })]);
const snapshot = async (inspectionId) => JSON.stringify((await db.query(
  `SELECT id, item_id, status, failure_reason, comment FROM finding WHERE inspection_id = $1 ORDER BY id`, [inspectionId])).rows);
const excluded = async (inspectionId) => (await db.query(
  `SELECT t.code, s.ordinal, x.reason FROM inspection_section_excluded x JOIN checksheet_section s ON s.id = x.section_id
   JOIN checksheet_template t ON t.id = s.template_id WHERE x.inspection_id = $1 ORDER BY 1, 2`, [inspectionId])).rows.map((r) => `${r.code}#${r.ordinal}`);

await step('a job opened on the old sheets keeps general §8 (the tab is not on it): never neither', async () => {
  expect(!(await excluded(blank.inspectionId)).length, JSON.stringify(await excluded(blank.inspectionId)));
});

await step('a new job opened with the tab: general §8 and the tab\'s §3 are left out', async () => {
  const c = await api.post('/api/jobs').set(H).send({ client: { legalName: 'Add Sheet New Limited' }, site: { address: '1 Tab Road' }, location: { name: 'New store' }, classKey: 'class_6_8' });
  const o = await sync([ev('inspection.open', { jobId: c.body.jobId, hsLocationId: c.body.hsLocationId, templateCodes: real.templates, equipmentUsed: 'iPad' })]);
  const x = await excluded(o.body.applied[0].result.inspectionId);
  expect(JSON.stringify(x) === JSON.stringify(['site-plan#3', `${GENERAL}#8`]), JSON.stringify(x));
});

await step('the preview says what would change, and changes nothing', async () => {
  const before = await snapshot(answered.inspectionId);
  const r = await api.get(`/api/inspections/${answered.inspectionId}/add-template-preview?code=site-plan`).set(H);
  expect(r.status === 200, `${r.status} ${r.text}`);
  expect(r.body.adds === 'site-plan' && JSON.stringify(r.body.leavesOut) === JSON.stringify(['site-plan#3']), JSON.stringify(r.body));
  expect(JSON.stringify(r.body.keeps) === JSON.stringify([`${GENERAL}#8`]) && /answered/.test(r.body.keepsWhy), JSON.stringify(r.body));
  expect((await snapshot(answered.inspectionId)) === before && !(await excluded(answered.inspectionId)).length, 'the preview wrote something');
});

await step('a reviewer may not move a job onto a new sheet', async () => {
  const r = await sync([ev('inspection.add_template', { inspectionId: blank.inspectionId, templateCode: 'site-plan' })], { ...H, 'x-user-id': String((await db.query(`SELECT id FROM app_user WHERE email = 'add.reviewer@example.com'`)).rows[0].id) });
  expect(r.body.rejected?.length === 1 && r.body.rejected[0].clause === 'Role', JSON.stringify(r.body));
});

await step('an answered job gets the tab; its §8 answers stay, unchanged and on the record', async () => {
  const before = await snapshot(answered.inspectionId);
  const r = await sync([ev('inspection.add_template', { inspectionId: answered.inspectionId, templateCode: 'site-plan' })]);
  expect(r.body.applied?.length === 1, JSON.stringify(r.body.rejected));
  expect((await snapshot(answered.inspectionId)) === before, 'a finding changed');
  const x = await excluded(answered.inspectionId);
  expect(JSON.stringify(x) === JSON.stringify(['site-plan#3']), JSON.stringify(x));
  const j = await api.get(`/api/jobs/${answered.jobId}`).set(H);
  expect(j.body.inspections[0].template_codes.includes('site-plan'), JSON.stringify(j.body.inspections[0].template_codes));
});

await step('a blank job gets the tab, and its unanswered §8 is left out (replaced)', async () => {
  const r = await sync([ev('inspection.add_template', { inspectionId: blank.inspectionId, templateCode: 'site-plan' })]);
  expect(r.body.applied?.length === 1, JSON.stringify(r.body.rejected));
  const x = await excluded(blank.inspectionId);
  expect(JSON.stringify(x) === JSON.stringify(['site-plan#3', `${GENERAL}#8`]), JSON.stringify(x));
});

await step('the tab takes answers; its left-out section does not', async () => {
  const a = await sync([ev('finding.upsert', { inspectionId: blank.inspectionId, templateCode: 'site-plan', sectionOrdinal: 1, itemOrdinal: 1, status: 'compliant' })]);
  expect(a.body.applied?.length === 1, JSON.stringify(a.body.rejected));
  const b = await sync([ev('finding.upsert', { inspectionId: blank.inspectionId, templateCode: 'site-plan', sectionOrdinal: 3, itemOrdinal: 1, status: 'compliant' })]);
  expect(b.body.rejected?.length === 1, JSON.stringify(b.body));
});

await step('twice is refused (already on it); a sheet not in the job\'s set is refused', async () => {
  const a = await sync([ev('inspection.add_template', { inspectionId: blank.inspectionId, templateCode: 'site-plan' })]);
  expect(a.body.rejected?.length === 1 && /already/.test(a.body.rejected[0].reason), JSON.stringify(a.body));
  const b = await sync([ev('inspection.add_template', { inspectionId: blank.inspectionId, templateCode: 'wks17-class-2-and-3-1-substances' })]);
  expect(b.body.rejected?.length === 1, JSON.stringify(b.body));
});

await step('a job whose certificate has issued is never moved', async () => {
  const c = await open('Issued store');
  const decision = (await db.query(`SELECT unnest(enum_range(NULL::certificate_decision))::text AS d LIMIT 1`)).rows[0].d;
  await db.query(`INSERT INTO certificate (job_id, inspection_id, decision, certifier_id, issued_to, applies_to, issue_date, in_force_date, certificate_number)
                  VALUES ($1,$2,$3,1,'x','y',current_date,current_date,'TST100250-ADD-1')`, [c.jobId, c.inspectionId, decision]);
  const r = await sync([ev('inspection.add_template', { inspectionId: c.inspectionId, templateCode: 'site-plan' })]);
  expect(r.body.rejected?.length === 1 && /certificate/.test(r.body.rejected[0].reason), JSON.stringify(r.body));
});

console.log(`\n${pass} passed, ${problems.length} failed`);
if (problems.length) { for (const p of problems) console.log(`  - ${p}`); process.exit(1); }
process.exit(0);
