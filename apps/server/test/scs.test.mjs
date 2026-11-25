#!/usr/bin/env node
/**
 * Process containers, a stationary container system job (25 Nov 2026,
 * docs/20261125-scs/CHANGE_GRAPH.md).
 *
 *   set      scs_process_containers: the r1 sheet + the site plan's 17.80
 *            section; one pick of "from 2006" or "pre-2006" (Part B only for
 *            pre-2006); peer review always on
 *   outcome  granted or refused only (r 6.24 is for locations); a grant
 *            shows what r 17.97(1) lists, with an expiry date
 *   notice   a refusal renders a notice under r 6.23(2), not a certificate
 *   guard    the "not yet assessed" guard cites IPS 21(1)(c), not reg 13.39
 *
 * Own PGlite, own subjects.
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
await db.query(`INSERT INTO app_user (id, full_name, occupation, authorisation_number, role)
                VALUES (1,'Bryan Wilson','Compliance certifier','TST100250','certifier') ON CONFLICT DO NOTHING`);
const peer = (await db.query(
  `INSERT INTO app_user (full_name, occupation, email, role) VALUES ('SCS Peer','Peer reviewer',$1,'peer_reviewer') RETURNING id`,
  [`scs.peer.${randomUUID().slice(0, 6)}@test.example`])).rows[0].id;

const app = buildApp(db);
const api = request(app);
const as = (userId) => ({ 'x-device-id': `scs-${userId}`, 'x-user-id': String(userId) });
const ev = (type, payload) => ({ id: randomUUID(), type, payload, occurredAt: new Date().toISOString() });
const syncAs = (userId, events) => api.post('/api/sync').set(as(userId)).send({ deviceId: `scs-${userId}`, events });
const BRYAN = 1;
const SET = 'scs_process_containers', SCS = 'scs-process-containers';
const FULL = {
  'Legal Entity Name': 'SCS Test Chemicals Limited', 'Container ID / Name': 'PC-01 mixing vessel',
  'Site / Location Address': '7 Container Road, Test', 'Water Capacity (L)': '4,500',
  'Hazardous Substance(s), HSNO Classifications and Approval Numbers': 'Sodium hydroxide 50 %, 8.2B, HSR001548',
  'Design Code / Standard / SWI': 'unknown — estimated (thickness survey 2026)', 'Year of Manufacture': 'about 1998 (estimated)',
};

const create = (name, extra = {}) => api.post('/api/jobs').set(as(BRYAN)).send({
  client: { legalName: `${name} Limited` }, site: { address: '7 Container Road' }, location: { name: `${name} vessel` },
  classKey: SET, scopeChoices: ['from_2006'], peerReviewRequired: false, ...extra,
});

/** A job opened, every item in scope answered compliant, at final validation, peer approved. */
async function readyJob(name, extra = {}) {
  const r = await create(name, extra);
  expect(r.status === 201, `create ${r.status} ${r.text}`);
  const { jobId, hsLocationId } = r.body;
  const walk = (...to) => syncAs(BRYAN, to.map((toStage) => ev('job.transition', { jobId, toStage })));
  await walk('application', 'document_review', 'site_inspection');
  const o = await syncAs(BRYAN, [ev('inspection.open', { jobId, hsLocationId, equipmentUsed: 'iPad, UT meter', templateCodes: [SCS, 'site-plan'] })]);
  expect(o.body.applied?.length === 1, `open ${JSON.stringify(o.body)}`);
  const inspectionId = o.body.applied[0].result.inspectionId;
  const items = (await db.query(`SELECT item_id FROM inspection_item_in_scope WHERE inspection_id = $1`, [inspectionId])).rows;
  const s = await syncAs(BRYAN, [
    ...items.map((x) => ev('finding.upsert', { inspectionId, itemId: x.item_id, status: 'compliant' })),
    ev('interest.declare', { jobId, conflictFound: false }),
  ]);
  expect(s.body.rejected.length === 0, JSON.stringify(s.body.rejected).slice(0, 300));
  await walk('compliance_evaluation', 'final_validation');
  const a = await syncAs(peer, [ev('peer_review.decide', { jobId, decision: 'approved', comment: 'Approved.' })]);
  expect(a.body.applied.length === 1, `approve ${JSON.stringify(a.body.rejected)}`);
  return { jobId, inspectionId, items: items.length };
}
const issue = (jobId, inspectionId, extra) => api.post(`/api/jobs/${jobId}/certificate`).set(as(BRYAN)).send({
  inspectionId, decision: 'granted', issuedTo: 'SCS Test Chemicals Limited', appliesTo: 'PC-01',
  certificateNumber: `TST100250-SCS-${jobId}`, issueDate: '2026-11-25', expiryDate: '2031-11-25', ...extra,
});
const excludedOf = async (inspectionId) => (await db.query(
  `SELECT t.code, s.ordinal FROM inspection_section_excluded x JOIN checksheet_section s ON s.id = x.section_id
   JOIN checksheet_template t ON t.id = s.template_id WHERE x.inspection_id = $1 ORDER BY 1, 2`, [inspectionId])).rows
  .map((r) => `${r.code}#${r.ordinal}`);

await step('the set is offered, authorised, and seeds the r1 sheet: 14 sections, 56 items', async () => {
  const sets = (await api.get('/api/sheet-sets').set(as(BRYAN))).body;
  const list = Array.isArray(sets) ? sets : sets.sets;
  const s = list.find((x) => x.key === SET);
  expect(s && s.kind === 'container' && s.authorised === true, JSON.stringify(s));
  const r = await db.query(`SELECT count(DISTINCT s.id)::int AS secs, count(i.id)::int AS items FROM checksheet_template t
    JOIN checksheet_section s ON s.template_id = t.id JOIN checksheet_item i ON i.section_id = s.id WHERE t.code = $1 AND t.status = 'current'`, [SCS]);
  expect(r.rows[0].secs === 14 && r.rows[0].items === 56, JSON.stringify(r.rows[0]));
});

await step('a job needs exactly one of "from 2006" / "pre-2006"; peer review is on whatever was asked', async () => {
  const none = await create('SCS None', { scopeChoices: [] });
  expect(none.status === 400, `no pick: ${none.status}`);
  const both = await create('SCS Both', { scopeChoices: ['from_2006', 'pre_2006'] });
  expect(both.status === 400 && /pick one scope/.test(both.body.error), `both: ${both.status} ${both.text}`);
  const ok = await create('SCS One');
  expect(ok.status === 201, `one: ${ok.status} ${ok.text}`);
  const j = (await api.get(`/api/jobs/${ok.body.jobId}`).set(as(BRYAN))).body;
  expect(j.peerReviewRequired === true, `peer review ${j.peerReviewRequired}`);
});

let fresh, old;
await step('from 2006: Part B, Part C validity (§14) and the site plan location section (§2) are left out', async () => {
  fresh = await readyJob('SCS Fresh', { subject: FULL });
  const x = await excludedOf(fresh.inspectionId);
  for (const want of [`${SCS}#10`, `${SCS}#11`, `${SCS}#12`, `${SCS}#14`, 'site-plan#2']) expect(x.includes(want), `missing ${want}: ${x}`);
  expect(!x.includes('site-plan#3') && !x.includes(`${SCS}#13`), `kept sections excluded: ${x}`);
  return `${fresh.items} items in scope; excluded ${x.join(', ')}`;
});

await step('pre-2006: Part B is assessed', async () => {
  old = await readyJob('SCS Old', { scopeChoices: ['pre_2006'] });
  const x = await excludedOf(old.inspectionId);
  expect(!x.includes(`${SCS}#10`) && !x.includes(`${SCS}#11`) && !x.includes(`${SCS}#12`), `Part B excluded: ${x}`);
  expect(old.items === fresh.items + 15, `pre-2006 ${old.items} vs ${fresh.items} + 15`);
});

await step('issuance-check: granted or refused only; a grant missing r 17.97(1) fields is blocked, a refusal is not', async () => {
  const c = (await api.get(`/api/jobs/${old.jobId}/issuance-check`).set(as(BRYAN))).body;
  expect(JSON.stringify(c.decisions) === '["granted","refused"]', `decisions ${JSON.stringify(c.decisions)}`);
  expect(c.canIssueConditional === false && c.canGrant === false, `conditional ${c.canIssueConditional} grant ${c.canGrant}`);
  expect(c.grantBlockers.some((b) => b.clause === 'r 17.97(1)' && /Container ID/.test(b.reason)), JSON.stringify(c.grantBlockers));
  const f = (await api.get(`/api/jobs/${fresh.jobId}/issuance-check`).set(as(BRYAN))).body;
  expect(f.canGrant === true && f.grantBlockers.length === 0, JSON.stringify(f));
});

await step('a conditional certificate is refused (r 6.24(1)); a grant without the 17.97 fields or expiry is refused', async () => {
  const cond = await issue(fresh.jobId, fresh.inspectionId, { decision: 'conditional', conditions: ['x'], conditionsDue: '2026-12-25' });
  expect(cond.status === 422 && cond.body.clause === 'r 6.24(1)', `conditional: ${cond.status} ${cond.text}`);
  const noExpiry = await issue(fresh.jobId, fresh.inspectionId, { expiryDate: null });
  expect(noExpiry.status === 422 && noExpiry.body.clause === 'r 17.97(1)(h)', `no expiry: ${noExpiry.status} ${noExpiry.text}`);
  const missing = await issue(old.jobId, old.inspectionId);
  expect(missing.status === 422 && missing.body.clause === 'r 17.97(1)', `missing fields: ${missing.status} ${missing.text}`);
});

await step('granted: the certificate shows r 17.97(1)(a)-(j) and is not a refusal notice', async () => {
  const g = await issue(fresh.jobId, fresh.inspectionId);
  expect(g.status === 201, `grant ${g.status} ${g.text}`);
  const html = (await api.get(`/api/jobs/${fresh.jobId}/certificate.html`).set(as(BRYAN))).text;
  for (const v of Object.values(FULL)) expect(html.includes(v.replace(/&/g, '&amp;')), `certificate lacks "${v}"`);
  const dates = html.slice(html.indexOf('class="dates"'), html.indexOf('class="dates"') + 200);
  for (const v of ['25/11/2026', '25/11/2031', 'Bryan Wilson', 'TST100250', 'regulation 17.91(2)(e)']) expect(html.includes(v), `certificate lacks "${v}": ${dates}`);
  expect(!/NOTICE OF REFUSAL/.test(html), 'a grant printed as a refusal');
});

await step('refused: a notice under r 6.23(2) with the requirements not met, never a certificate', async () => {
  const insp = old.inspectionId;
  const item = (await db.query(`SELECT item_id FROM inspection_item_in_scope WHERE inspection_id = $1 AND template_code = $2 AND section_ordinal = 4 LIMIT 1`, [insp, SCS])).rows[0].item_id;
  const s = await syncAs(BRYAN, [ev('finding.upsert', { inspectionId: insp, itemId: item, status: 'non_compliant', failureReason: 'No level indicator fitted' })]);
  expect(s.body.rejected.length === 0, JSON.stringify(s.body.rejected));
  await syncAs(peer, [ev('peer_review.decide', { jobId: old.jobId, decision: 'approved', comment: 'Approved as it stands.' })]);
  await syncAs(BRYAN, [ev('job.subject.set', { jobId: old.jobId, fields: FULL })]);
  await syncAs(peer, [ev('peer_review.decide', { jobId: old.jobId, decision: 'approved', comment: 'Approved after the details were added.' })]);
  const g = await issue(old.jobId, insp);
  expect(g.status === 422 && g.body.clause === 'r 6.23(2)' && /can be refused, not granted/.test(g.body.error), `grant over NC: ${g.status} ${g.text}`);
  const r = await issue(old.jobId, insp, { decision: 'refused', expiryDate: null });
  expect(r.status === 201, `refuse ${r.status} ${r.text}`);
  const html = (await api.get(`/api/jobs/${old.jobId}/certificate.html`).set(as(BRYAN))).text;
  expect(/NOTICE OF REFUSAL TO ISSUE A COMPLIANCE CERTIFICATE/.test(html) && /regulation 6.23\(2\)/.test(html), 'no refusal heading');
  expect(/No level indicator fitted/.test(html) && /Process container 4\./.test(html), 'requirement not met missing');
  expect(!/This certificate certifies/.test(html) && !/Expiry date/.test(html), 'refusal reads as a certificate');
});

await step('the "not yet assessed" guard cites IPS 21(1)(c), not reg 13.39', async () => {
  const r = await create('SCS Unanswered');
  const { jobId, hsLocationId } = r.body;
  await syncAs(BRYAN, ['application', 'document_review', 'site_inspection'].map((toStage) => ev('job.transition', { jobId, toStage })));
  await syncAs(BRYAN, [ev('inspection.open', { jobId, hsLocationId, equipmentUsed: 'iPad', templateCodes: [SCS, 'site-plan'] }),
    ev('interest.declare', { jobId, conflictFound: false })]);
  const c = (await api.get(`/api/jobs/${jobId}/issuance-check`).set(as(BRYAN))).body;
  const g = c.blockers.find((x) => /check sheet item\(s\) on job \d+ are not yet assessed/.test(String(x.reason ?? '')));
  expect(g && g.clause === 'IPS 21(1)(c)', JSON.stringify(c.blockers));
});

await step('after issue, the details the certificate prints cannot be changed', async () => {
  const s = await syncAs(BRYAN, [ev('job.subject.set', { jobId: fresh.jobId, fields: { 'Container ID / Name': '' } })]);
  expect(s.body.applied.length === 0 && s.body.rejected.length === 1 && /has issued/.test(s.body.rejected[0].reason ?? s.body.rejected[0].error ?? ''), JSON.stringify(s.body));
  const html = (await api.get(`/api/jobs/${fresh.jobId}/certificate.html`).set(as(BRYAN))).text;
  expect(html.includes(FULL['Container ID / Name']), 'certificate lost its container ID');
});

await step('a change to the r 17.97 details after peer approval lapses the approval; other details do not', async () => {
  const j = await readyJob('SCS Lapse', { subject: FULL });
  let c = (await api.get(`/api/jobs/${j.jobId}/issuance-check`).set(as(BRYAN))).body;
  expect(c.peerReviewState === 'approved', `before: ${c.peerReviewState}`);
  await syncAs(BRYAN, [ev('job.subject.set', { jobId: j.jobId, fields: { 'Business Phone Number': '09 000 0000' } })]);
  c = (await api.get(`/api/jobs/${j.jobId}/issuance-check`).set(as(BRYAN))).body;
  expect(c.peerReviewState === 'approved', `an unlisted field lapsed it: ${c.peerReviewState}`);
  await syncAs(BRYAN, [ev('job.subject.set', { jobId: j.jobId, fields: { 'Water Capacity (L)': '9,000' } })]);
  c = (await api.get(`/api/jobs/${j.jobId}/issuance-check`).set(as(BRYAN))).body;
  expect(c.peerReviewState === 'lapsed', `capacity changed after approval: ${c.peerReviewState}`);
});

await step('expiry must be a real date after issue; a refusal with nothing to state is a 422, not a database error', async () => {
  const j = await readyJob('SCS Dates', { subject: FULL });
  const bad = await issue(j.jobId, j.inspectionId, { expiryDate: '2027-02-31' });
  expect(bad.status === 422 && bad.body.clause === 'r 17.97(1)(h)', `2027-02-31: ${bad.status} ${bad.text}`);
  const before = await issue(j.jobId, j.inspectionId, { expiryDate: '2026-11-01' });
  expect(before.status === 422 && /after the issue date/.test(before.body.error), `before issue: ${before.status} ${before.text}`);
  const empty = await issue(j.jobId, j.inspectionId, { decision: 'refused', expiryDate: null });
  expect(empty.status === 422 && empty.body.clause === 'r 6.23(2)', `empty refusal: ${empty.status} ${empty.text}`);
});

await step('form certificates: the handler keeps its post-nominals; a refused handler or cylinder prints no certificate wording', async () => {
  const { renderFormCertificate } = await import('../../../packages/checksheets/lib/render-form-certificate.mjs');
  const tpl = async (code) => (await db.query(`SELECT meta->'sheet'->'certificate' AS c FROM checksheet_template WHERE code = $1 AND status = 'current'`, [code])).rows[0].c;
  const certifier = { fullName: 'Bryan Wilson', authorisationNumber: 'TST100250' };
  const handler = await tpl('ch-class-6-handler-assessment');
  const granted = renderFormCertificate({ certificateTemplate: handler, cert: { decision: 'granted', issue_date: '2026-11-25' }, certifier });
  expect(granted.includes('Bryan Wilson (CMEng, Beng, MBA)'), 'post-nominals lost');
  for (const code of ['ch-class-6-handler-assessment', 'ci-cylinder-importation-fern']) {
    const html = renderFormCertificate({ certificateTemplate: await tpl(code), cert: { decision: 'refused', issue_date: '2026-11-25', requirements_not_met: ['x not met'] }, certifier });
    expect(/NOTICE OF REFUSAL/.test(html) && html.includes('x not met'), `${code}: no refusal notice`);
    expect(!/This certificate (certifies|is issued by)/i.test(html) && !/This Certificate is limited/i.test(html), `${code}: refusal carries certificate wording`);
  }
});

await step('the non-compliance report never offers a condition for a container', async () => {
  const html = (await api.get(`/api/jobs/${old.jobId}/non-compliance.html`).set(as(BRYAN))).text;
  expect(/otherwise it is refused \(regulation 6.23\(2\)\)/.test(html) && !/carried as a condition/.test(html), 'NCR wording');
});

console.log(`\n${pass} passed, ${problems.length} failed`);
if (problems.length) { for (const p of problems) console.log(`  - ${p}`); process.exit(1); }
process.exit(0);
