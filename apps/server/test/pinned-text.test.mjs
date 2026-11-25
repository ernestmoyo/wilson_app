#!/usr/bin/env node
/**
 * 24 Nov 2026 (docs/20261124-tatenda-standard/CHANGE_GRAPH.md, B5, adviser A1):
 * an open inspection shows the wording it was opened on.
 *
 * The app draws item text from its compiled templates, keyed by code only.
 * When a template gets a new revision, an inspection pinned to the old one
 * would show the new wording against answers filed on the old item. The job
 * payload therefore carries, for every pin that is no longer current, the
 * pinned sections and items, and the app draws those instead.
 *
 * Own PGlite; the newer revision is this test's own row.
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
const H = { 'x-device-id': 'pinned-text-test', 'x-user-id': '1' };
const ev = (type, payload) => ({ id: randomUUID(), type, payload, occurredAt: new Date().toISOString() });
const sync = (events) => api.post('/api/sync').set(H).send({ deviceId: 'pinned-text-test', userId: 1, events });
const GENERAL = 'wks17-general', CLASS23 = 'wks17-class-2-and-3-1-substances';
const NEW_WORDING = 'Pinned text test: delineated in accordance with the 2022 edition';

const job = async (name) => {
  const c = await api.post('/api/jobs').set(H).send({
    client: { legalName: `Pinned Text ${name} Limited` }, site: { address: '1 Pin Road' }, location: { name: `${name} store` }, classKey: 'class_2_3',
    scopeChoices: ['2_1_1_gases'],
  });
  expect(c.status === 201 || c.status === 200, `job create: ${c.status} ${JSON.stringify(c.body)}`);
  return c.body;
};
const open = async ({ jobId, hsLocationId }) => {
  const o = await sync([ev('inspection.open', { jobId, hsLocationId, equipmentUsed: 'iPad', templateCodes: [GENERAL, CLASS23] })]);
  expect(o.body.applied?.length === 1, JSON.stringify(o.body));
  return o.body.applied[0].result.inspectionId;
};
const payload = async (jobId) => (await api.get(`/api/jobs/${jobId}`).set(H)).body.inspections[0];

// The seeded sheets cite the standard reg 10.6(1)(a) cites since 30 July 2026 (SL 2026/207).
await step('the seeded class 2/3.1 item 3.1 and site plan item 2.2 cite AS/NZS 60079.10.1:2022, and 2009 only under Schedule 1 clause 56', async () => {
  const r = await db.query(
    `SELECT t.code, s.ordinal AS so, i.ordinal AS io, i.action, i.records FROM checksheet_item i
       JOIN checksheet_section s ON s.id = i.section_id JOIN checksheet_template t ON t.id = s.template_id
      WHERE t.status = 'current' AND ((t.code = $1 AND s.ordinal = 3 AND i.ordinal = 1) OR (t.code = 'site-plan' AND s.ordinal = 2 AND i.ordinal = 2))`,
    [CLASS23]);
  expect(r.rows.length === 2, `found ${r.rows.length} items`);
  for (const x of r.rows) {
    expect(/60079\.10\.1:2022/.test(x.action), `${x.code} ${x.so}.${x.io} action: ${x.action}`);
    // Schedule 1 cl 56 (SL 2026/207): 2009 is lawful only where cl 56 applies, and the action names 2022 first.
    expect(x.action.indexOf('2022') < x.action.indexOf('2009'), `${x.code} ${x.so}.${x.io} action must name 2022 first`);
    expect(/where Schedule 1 clause 56 of the Regulations applies, AS\/NZS 60079\.10\.1:2009/.test(x.action),
      `${x.code} ${x.so}.${x.io} action names 2009 without clause 56`);
    expect(/established before 30 July 2029/.test(x.records), `${x.code} ${x.so}.${x.io} records lack the cl 56 date`);
    expect(/2\.1\.1A, 2\.1\.1B, 2\.1\.2A, 3\.1A, 3\.1B or 3\.1C/.test(x.records), `${x.code} ${x.so}.${x.io} records lack the cl 56 classes`);
    expect(/records when the hazardous area was established/.test(x.records), `${x.code} ${x.so}.${x.io} records do not ask when the area was established`);
  }
  const all = await db.query(
    `SELECT count(*)::int AS n FROM checksheet_item i JOIN checksheet_section s ON s.id = i.section_id
       JOIN checksheet_template t ON t.id = s.template_id
      WHERE t.status = 'current' AND i.action LIKE '%60079.10.1:2009%' AND i.action NOT LIKE '%Schedule 1 clause 56%'`);
  expect(all.rows[0].n === 0, `${all.rows[0].n} current items cite the 2009 edition without clause 56`);
});

// Opened before the new revision: pinned to today's class 2/3.1 sheet.
const before = await job('Before');
const beforeInsp = await open(before);
const old = (await db.query(`SELECT * FROM checksheet_template WHERE code = $1 AND status = 'current'`, [CLASS23])).rows[0];
const oldText = (await db.query(
  `SELECT i.action, i.records FROM checksheet_item i JOIN checksheet_section s ON s.id = i.section_id
   WHERE s.template_id = $1 AND s.ordinal = 3 AND i.ordinal = 1`, [old.id])).rows[0];

await step('while every pin is current, the payload carries no pinned sheets (nothing changes for the app)', async () => {
  const p = await payload(before.jobId);
  expect(Array.isArray(p.pinned_sheets) && p.pinned_sheets.length === 0, JSON.stringify(p.pinned_sheets));
});

// A newer revision of the class 2/3.1 sheet: same sections and items, item 3.1 reworded.
const newId = (await db.query(
  `INSERT INTO checksheet_template (code, revision, title, ps_reference, class_scope, status, meta)
   VALUES ($1, $2, $3, $4, $5, 'current', $6) RETURNING id`,
  [CLASS23, Number(old.revision) + 100, old.title, old.ps_reference, old.class_scope, old.meta])).rows[0].id;
for (const s of (await db.query(`SELECT * FROM checksheet_section WHERE template_id = $1 ORDER BY ordinal`, [old.id])).rows) {
  const ns = (await db.query(`INSERT INTO checksheet_section (template_id, ordinal, number, title) VALUES ($1,$2,$3,$4) RETURNING id`,
    [newId, s.ordinal, s.number, s.title])).rows[0].id;
  for (const i of (await db.query(`SELECT * FROM checksheet_item WHERE section_id = $1 ORDER BY ordinal`, [s.id])).rows) {
    const reword = s.ordinal === 3 && i.ordinal === 1;
    await db.query(
      `INSERT INTO checksheet_item (section_id, ordinal, number, regulation_refs, regulation_refs_by_class, regulation_raw, guidance_url, action, records, evidence_required)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [ns, i.ordinal, i.number, i.regulation_refs, i.regulation_refs_by_class, i.regulation_raw, i.guidance_url,
       reword ? NEW_WORDING : i.action, i.records, i.evidence_required]);
  }
}
await db.query(`UPDATE checksheet_template SET status = 'superseded', superseded_by = $2 WHERE id = $1`, [old.id, newId]);

await step('an inspection pinned to the superseded revision gets that revision\'s wording in the payload', async () => {
  const p = await payload(before.jobId);
  const sheet = (p.pinned_sheets ?? []).find((t) => t.code === CLASS23);
  expect(sheet, `no pinned sheet for ${CLASS23}: ${JSON.stringify(p.pinned_sheets)}`);
  const item = sheet.sections.find((s) => s.ordinal === 3)?.items.find((i) => i.ordinal === 1);
  expect(item?.action === oldText.action, `item 3.1 action is "${item?.action}", pinned wording is "${oldText.action}"`);
  expect(item.records === oldText.records, 'records differ from the pinned row');
  expect(Array.isArray(item.regulation_refs), 'regulation_refs missing');
  return `3.1: "${item.action.slice(0, 70)}…"`;
});

await step('only superseded pins are sent: the general sheet (still current) is not', async () => {
  const p = await payload(before.jobId);
  expect(!(p.pinned_sheets ?? []).some((t) => t.code === GENERAL), JSON.stringify((p.pinned_sheets ?? []).map((t) => t.code)));
});

await step('the pinned sheet has every section and item of the pinned revision, in order', async () => {
  const p = await payload(before.jobId);
  const sheet = p.pinned_sheets.find((t) => t.code === CLASS23);
  const want = (await db.query(
    `SELECT s.ordinal AS so, i.ordinal AS io FROM checksheet_section s JOIN checksheet_item i ON i.section_id = s.id
     WHERE s.template_id = $1 ORDER BY s.ordinal, i.ordinal`, [old.id])).rows.map((r) => `${r.so}.${r.io}`);
  const got = sheet.sections.flatMap((s) => s.items.map((i) => `${s.ordinal}.${i.ordinal}`));
  expect(JSON.stringify(got) === JSON.stringify(want), `got ${got.length} items, want ${want.length}`);
  const ordinals = sheet.sections.map((s) => s.ordinal);
  expect(JSON.stringify(ordinals) === JSON.stringify([...ordinals].sort((a, b) => a - b)), `sections out of order: ${ordinals}`);
});

await step('an answer on 3.1 still lands on the pinned (old) item', async () => {
  const s = await sync([ev('finding.upsert', { inspectionId: beforeInsp, templateCode: CLASS23, sectionOrdinal: 3, itemOrdinal: 1, status: 'compliant' })]);
  expect(s.body.applied?.length === 1, JSON.stringify(s.body.rejected));
  const r = await db.query(`SELECT i.action FROM finding f JOIN checksheet_item i ON i.id = f.item_id WHERE f.inspection_id = $1`, [beforeInsp]);
  expect(r.rows[0].action === oldText.action, `answer filed against "${r.rows[0].action}"`);
});

await step('a job opened after the new revision pins it, and gets no pinned sheets', async () => {
  const after = await job('After');
  await open(after);
  const p = await payload(after.jobId);
  expect(Array.isArray(p.pinned_sheets) && p.pinned_sheets.length === 0, JSON.stringify((p.pinned_sheets ?? []).map((t) => t.code)));
});

console.log(`\n${pass} passed, ${problems.length} failed`);
if (problems.length) { for (const p of problems) console.log(`  - ${p}`); process.exit(1); }
process.exit(0);
