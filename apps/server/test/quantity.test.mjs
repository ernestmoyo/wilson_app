#!/usr/bin/env node
/**
 * Quantity limits (docs/20261129-quantity-limits; Bryan, 29 Nov 2026: "The
 * app should stop certification if quantities exceed authorisation limits").
 *
 *   * each limited scope asks for its declared maximum quantity (a job field)
 *   * over a limit: a blocker on the issuance check (grant and conditional)
 *     and a 422 on the certificate, clause IPS 8; a refusal is not stopped
 *   * not entered: a warning, not a stop (until Bryan says otherwise)
 *   * a figure that is not a number is refused when recorded
 *
 * Test data only, own PGlite.
 */

import { randomUUID } from 'crypto';
import request from 'supertest';

import { connect, migrate } from '../src/db.mjs';
import { buildApp } from '../src/app.mjs';
import { quantityFields, quantityCheck } from '../src/scope.mjs';

let pass = 0;
const problems = [];
async function step(name, fn) {
  try { const msg = await fn(); pass++; console.log(`  ok    ${name}${msg ? `\n        ${msg}` : ''}`); }
  catch (e) { problems.push(`${name}: ${e.message}`); console.log(`  FAIL  ${name}\n        ${e.message}`); }
}
const expect = (cond, msg) => { if (!cond) throw new Error(msg); };

const db = await connect({ url: null });
await migrate(db);
await db.query(`INSERT INTO app_user (id, full_name, occupation, authorisation_number, role)
                VALUES (1,'Bryan Wilson','Compliance certifier','TST100250','certifier') ON CONFLICT DO NOTHING`);
const app = buildApp(db, { geocoder: null });
const api = request(app);
const as = { 'x-device-id': 'ipad-qty', 'x-user-id': '1' };
const ev = (type, payload) => ({ id: randomUUID(), type, payload, occurredAt: new Date().toISOString() });
const sync = (events) => api.post('/api/sync').set(as).send({ deviceId: 'ipad-qty', events });
const tag = randomUUID().slice(0, 6);
const sets = (await api.get('/api/sheet-sets').set(as)).body.sets;
const set = (k) => sets.find((s) => s.key === k);
const AUTH = (await api.get('/api/authorisation').set(as)).body;

const KG68 = 'Maximum quantity, classes 6 and 8 (kg)';
const L68 = 'Maximum quantity, classes 6 and 8 (L)';

await step('which figures a job asks for, by scope', async () => {
  const six = quantityFields(set('class_6_8'), null, AUTH);
  expect(six.map((f) => f.key).join('|') === `${KG68}|${L68}` && six[0].limit === 5000 && six[0].unit === 'kg', JSON.stringify(six));
  const mixed = quantityFields(set('class_2_3'), ['3_1_store_in_building', '2_1_1_gases'], AUTH);
  expect(mixed.some((f) => f.limit === 10000 && f.unit === 'L') && mixed.some((f) => f.limit === 2000 && f.unit === 'kg'), JSON.stringify(mixed));
  expect(quantityFields(set('class_2_3'), ['3_1_cabinet'], AUTH).length === 0, 'a cabinet has no figure');
  expect(quantityFields(set('handler_6'), null, AUTH).length === 0, 'handler: none');
  expect(quantityFields(set('scs_process_containers'), ['from_2006'], AUTH).length === 0, 'containers: none');
});

await step('the check: over, within, "5,000" with a comma, not entered, not a number', async () => {
  const s = set('class_6_8');
  expect(quantityCheck(s, null, { [KG68]: '6000' }, AUTH).over.length === 1, 'over');
  expect(quantityCheck(s, null, { [KG68]: '5,000', [L68]: '4000' }, AUTH).over.length === 0, 'within, comma accepted');
  const none = quantityCheck(s, null, {}, AUTH);
  expect(none.over.length === 0 && none.missing.length === 2, JSON.stringify(none));
  expect(quantityCheck(s, null, { [KG68]: 'lots' }, AUTH).invalid.length === 1, 'not a number');
});

let job;
await step('the job page lists the figures it needs, with the limits', async () => {
  const r = await api.post('/api/jobs').set(as).send({ client: { legalName: `Qty ${tag} Limited` }, site: { address: `1 Qty Road ${tag}` }, location: { name: 'Store' }, classKey: 'class_6_8' });
  expect(r.status === 201, r.text);
  job = r.body.jobId;
  const j = await api.get(`/api/jobs/${job}`).set(as);
  const q = j.body.quantities;
  expect(q && q.fields.length === 2 && q.fields[0].limit === 5000 && q.missing.length === 2, JSON.stringify(q));
});

await step('a figure that is not a number is refused when recorded', async () => {
  const r = await sync([ev('job.subject.set', { jobId: job, fields: { [KG68]: 'about 5 tonnes' } })]);
  expect(r.body.rejected.length === 1 && /number/.test(r.body.rejected[0].reason), JSON.stringify(r.body));
  const ok = await sync([ev('job.subject.set', { jobId: job, fields: { [KG68]: '' } })]);
  expect(ok.body.applied.length === 1, 'clearing it is allowed');
});

await step('not entered: a warning on the issuance check, not a stop', async () => {
  const c = (await api.get(`/api/jobs/${job}/issuance-check`).set(as)).body;
  expect(!c.blockers.some((b) => b.clause === 'IPS 8'), JSON.stringify(c.blockers));
  expect(c.warnings.some((w) => /maximum quantity/i.test(w.reason)), JSON.stringify(c.warnings));
});

await step('over the limit: a blocker that stops grant and conditional, naming figure and limit', async () => {
  const s = await sync([ev('job.subject.set', { jobId: job, fields: { [KG68]: '6,500' } })]);
  expect(s.body.applied.length === 1, JSON.stringify(s.body));
  const c = (await api.get(`/api/jobs/${job}/issuance-check`).set(as)).body;
  const b = c.blockers.find((x) => x.clause === 'IPS 8');
  expect(b && /6,500 kg/.test(b.reason) && /5,000 kg/.test(b.reason), JSON.stringify(c.blockers));
  expect(c.canGrant === false && c.canIssueConditional === false, JSON.stringify(c));
});

await step('the certificate route refuses a grant or a conditional over the limit (422, IPS 8); a refusal is not stopped by it', async () => {
  for (const decision of ['granted', 'conditional']) {
    const r = await api.post(`/api/jobs/${job}/certificate`).set(as).send({ decision, issuedTo: 'X', appliesTo: 'Store', certificateNumber: `TST100250-2026-Q${job}`, issueDate: '2026-11-29' });
    expect(r.status === 422 && r.body.clause === 'IPS 8', `${decision}: ${r.status} ${r.text}`);
  }
  const ref = await api.post(`/api/jobs/${job}/certificate`).set(as).send({ decision: 'refused', issuedTo: 'X', appliesTo: 'Store', certificateNumber: `TST100250-2026-Q${job}`, issueDate: '2026-11-29', requirementsNotMet: ['Over the authorisation'] });
  // Refused for another reason (this job is not at final validation), never by the quantity stop, never a 500.
  expect(ref.status === 422 && ref.body.clause && ref.body.clause !== 'IPS 8', `refusal: ${ref.status} ${ref.text}`);
});

await step('odd values are refused: "1,5", arrays, a figure with units', async () => {
  for (const v of ['1,5', ['6', '500'], '6,500 kg']) {
    const r = await sync([ev('job.subject.set', { jobId: job, fields: { [KG68]: v } })]);
    expect(r.body.rejected.length === 1, `${JSON.stringify(v)} accepted: ${JSON.stringify(r.body)}`);
  }
  expect(quantityCheck(set('class_6_8'), null, { [KG68]: '5 000' }, AUTH).over.length === 0, '"5 000" is 5000');
});

await step('a figure that is not a number cannot be stored at New job either; one stored before is a stop, not a warning', async () => {
  const r = await api.post('/api/jobs').set(as).send({ client: { legalName: `Qty Bad ${tag} Limited` }, site: { address: `2 Qty Road ${tag}` }, location: { name: 'Store' }, classKey: 'class_6_8', subject: { [KG68]: '6,500 kg' } });
  expect(r.status === 400 && r.body.clause === 'IPS 8', `${r.status} ${r.text}`);
  // One that reached the database before this check (an older server):
  const ok = await api.post('/api/jobs').set(as).send({ client: { legalName: `Qty Old ${tag} Limited` }, site: { address: `3 Qty Road ${tag}` }, location: { name: 'Store' }, classKey: 'class_6_8' });
  await db.query(`UPDATE job SET subject = subject || $2::jsonb WHERE id = $1`, [ok.body.jobId, JSON.stringify({ [KG68]: '6,500 kg' })]);
  const c = (await api.get(`/api/jobs/${ok.body.jobId}/issuance-check`).set(as)).body;
  expect(c.blockers.some((x) => x.clause === 'IPS 8' && /not a number/.test(x.reason)), JSON.stringify(c.blockers));
});

await step('class 2/3.1 job with a 3.1 store: its own figure and limit, checked at the route', async () => {
  const r = await api.post('/api/jobs').set(as).send({ client: { legalName: `Qty Store ${tag} Limited` }, site: { address: `4 Qty Road ${tag}` }, location: { name: 'Store' }, classKey: 'class_2_3', scopeChoices: ['3_1_store_in_building'] });
  expect(r.status === 201, r.text);
  const key = 'Maximum quantity, class 3.1 store inside a building (L)';
  const j = (await api.get(`/api/jobs/${r.body.jobId}`).set(as)).body;
  expect(j.quantities.fields.length === 1 && j.quantities.fields[0].key === key && j.quantities.fields[0].limit === 10000, JSON.stringify(j.quantities));
  await sync([ev('job.subject.set', { jobId: r.body.jobId, fields: { [key]: '12,000' } })]);
  const c = (await api.get(`/api/jobs/${r.body.jobId}/issuance-check`).set(as)).body;
  expect(c.blockers.some((x) => x.clause === 'IPS 8' && /12,000 L/.test(x.reason)), JSON.stringify(c.blockers));
});

await step('within the limit: no stop', async () => {
  await sync([ev('job.subject.set', { jobId: job, fields: { [KG68]: '4800', [L68]: '200' } })]);
  const c = (await api.get(`/api/jobs/${job}/issuance-check`).set(as)).body;
  expect(!c.blockers.some((x) => x.clause === 'IPS 8') && !c.warnings.some((w) => /maximum quantity/i.test(w.reason)), JSON.stringify(c));
});

console.log(`\n${pass} passed, ${problems.length} failed`);
if (problems.length) { for (const p of problems) console.log(`  - ${p}`); process.exit(1); }
process.exit(0);
