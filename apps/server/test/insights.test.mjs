#!/usr/bin/env node
/**
 * GET /api/insights: the Overview's numbers (docs/20261129-landing, B2, B9, B10).
 *
 *   * read-only aggregates; archived clients out; peer reviewers refused
 *   * a "place" is client + address + location name (F4: every job makes its
 *     own site and location rows, so a renewal is a new location row)
 *   * in force / renewals count the latest certificate per place, never a refusal
 *   * where sites fail: inspections with a non-compliance per sheet section,
 *     general sheet only when no class is chosen (comparable across classes)
 *   * ?class= filters every number
 *
 * Test data only, own PGlite.
 */

import { randomUUID } from 'crypto';
import request from 'supertest';

import { connect, migrate } from '../src/db.mjs';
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
await db.query(`INSERT INTO app_user (id, full_name, occupation, authorisation_number, role)
                VALUES (1,'Bryan Wilson','Compliance certifier','TST100250','certifier') ON CONFLICT DO NOTHING`);
const peer = (await db.query(
  `INSERT INTO app_user (full_name, occupation, email, role) VALUES ('Insights Peer','Peer reviewer',$1,'peer_reviewer') RETURNING id`,
  [`ins.peer.${randomUUID().slice(0, 6)}@test.example`])).rows[0].id;
const BRYAN = 1;

const app = buildApp(db);
const api = request(app);
const as = (userId) => ({ 'x-device-id': `ipad-ins-${userId}`, 'x-user-id': String(userId) });
const ev = (type, payload) => ({ id: randomUUID(), type, payload, occurredAt: new Date().toISOString() });
const syncAs = (userId, events) => api.post('/api/sync').set(as(userId)).send({ deviceId: `ipad-ins-${userId}`, events });
const iso = (d) => d.toISOString().slice(0, 10);
const daysFromNow = (n) => iso(new Date(Date.now() + n * 86400e3));
const month = (d) => d.slice(0, 7);
const insights = async (q = '') => {
  const r = await api.get(`/api/insights${q}`).set(as(BRYAN));
  expect(r.status === 200, `insights ${r.status} ${r.text}`);
  return r.body;
};

const GENERAL = 'wks17-general';
const SIX_EIGHT = 'wks17-class-6-1a-6-1b-6-1c-8-2a-8';

/** A job on its own client, walked to final validation; `nc` lists [code, section, item] non-compliances. */
async function inspectedJob(name, { classKey = 'class_6_8', codes = [GENERAL, SIX_EIGHT], nc = [], address = '1 Insight Road', location = 'Store', clientId } = {}) {
  const r = await api.post('/api/jobs').set(as(BRYAN)).send({
    client: clientId ? { id: clientId, legalName: `${name} Limited` } : { legalName: `${name} Limited` }, site: { address }, location: { name: location }, classKey,
  });
  expect(r.status === 201, `job ${r.status} ${r.text}`);
  const { jobId, hsLocationId } = r.body;
  const walk = (...to) => syncAs(BRYAN, to.map((toStage) => ev('job.transition', { jobId, toStage })));
  await walk('application', 'document_review', 'site_inspection');
  const o = await syncAs(BRYAN, [ev('inspection.open', { jobId, hsLocationId, equipmentUsed: 'iPad', templateCodes: codes })]);
  const inspectionId = o.body.applied[0].result.inspectionId;
  const events = [];
  for (const code of codes) {
    const full = (await api.get(`/api/templates/${code}`).set(as(BRYAN))).body;
    for (const s of full.sections) for (const i of s.items) {
      const bad = nc.some(([c, so, io]) => c === code && so === s.ordinal && io === i.ordinal);
      events.push(ev('finding.upsert', { inspectionId, templateCode: code, sectionOrdinal: s.ordinal, itemOrdinal: i.ordinal,
        status: bad ? 'non_compliant' : 'compliant', failureReason: bad ? 'not in place' : null }));
    }
  }
  events.push(ev('interest.declare', { jobId, conflictFound: false }));
  const s = await syncAs(BRYAN, events);
  expect(s.body.rejected.length === 0, JSON.stringify(s.body.rejected).slice(0, 300));
  const w = await walk('compliance_evaluation', 'final_validation');
  expect(w.body.rejected.length === 0, JSON.stringify(w.body.rejected));
  return { jobId, inspectionId, clientId: r.body.clientId };
}
const issue = (job, decision, extra = {}) => api.post(`/api/jobs/${job.jobId}/certificate`).set(as(BRYAN)).send({
  inspectionId: job.inspectionId, decision, issuedTo: 'Site manager', appliesTo: '1 Insight Road',
  certificateNumber: `TST100250-2026-I${job.jobId}`, issueDate: daysFromNow(0),
  ...(decision === 'conditional' ? { conditions: ['Install signage'], conditionsDue: daysFromNow(30) } : {}),
  ...extra,
});

let base;
await step('peer reviewers are refused: the Overview is not theirs', async () => {
  const r = await api.get('/api/insights').set(as(peer));
  expect(r.status === 403, `peer got ${r.status}`);
});

await step('shape: totals, stages, renewals (12 months), issued (12 months), fails', async () => {
  base = await insights();
  for (const k of ['activeJobs', 'waitingOnClient', 'inForce', 'renewalsDue', 'lapsed', 'openNonCompliances', 'overdueActions']) {
    expect(Number.isInteger(base.totals[k]), `totals.${k} = ${base.totals[k]}`);
  }
  expect(!('nzMonth' in base.totals), 'the month is not a total');
  expect(Array.isArray(base.stages) && base.renewals.length === 12 && base.issued.length === 12, JSON.stringify(base).slice(0, 300));
  // Months follow New Zealand's calendar, as the database reads it (adviser 9).
  expect(/^\d{4}-\d{2}$/.test(base.month) && base.renewals[0].month === base.month, `renewals start ${base.renewals[0].month}, NZ month ${base.month}`);
  expect(base.issued[11].month === base.month, `issued ends ${base.issued[11].month}`);
  expect(base.fails && Number.isInteger(base.fails.inspections) && Array.isArray(base.fails.sections), 'fails');
});

let a, b;
await step('two inspected 6/8 jobs: active, stage, open non-compliances and where sites fail', async () => {
  // General §4 item 1 (signage) fails on both; §6 item 1 on one only.
  a = await inspectedJob('Insight Alpha', { nc: [[GENERAL, 4, 1], [GENERAL, 6, 1]] });
  b = await inspectedJob('Insight Beta', { nc: [[GENERAL, 4, 1]] });
  const now = await insights();
  expect(now.totals.activeJobs === base.totals.activeJobs + 2, `active ${now.totals.activeJobs}`);
  expect(now.totals.openNonCompliances === base.totals.openNonCompliances + 3, `open NC ${now.totals.openNonCompliances}`);
  const fv = now.stages.find((s) => s.stage === 'final_validation');
  expect(fv && fv.n === 2, JSON.stringify(now.stages));
  expect(now.fails.inspections === 2, `inspections ${now.fails.inspections}`);
  const s4 = now.fails.sections.find((s) => s.template === GENERAL && s.ordinal === 4);
  const s6 = now.fails.sections.find((s) => s.template === GENERAL && s.ordinal === 6);
  expect(s4 && s4.n === 2 && s4.of === 2 && /signage/i.test(s4.title), JSON.stringify(s4));
  expect(s6 && s6.n === 1 && s6.of === 2, JSON.stringify(s6));
  expect(now.fails.sections[0] === s4, 'sorted by n, most first');
  expect(!now.fails.sections.some((s) => s.template !== GENERAL), 'no class chosen: general sheet only (comparable)');
  const cls = await insights('?class=class_6_8');
  expect(cls.fails.sections.every((s) => s.n > 0), 'only sections that failed are listed');
});

await step('a conditional certificate expiring in 2 months is in force and due for renewal; issued this month', async () => {
  const r = await issue(a, 'conditional', { expiryDate: daysFromNow(60) });
  expect(r.status === 201, `${r.status} ${r.text}`);
  const now = await insights();
  expect(now.totals.inForce === base.totals.inForce + 1, `in force ${now.totals.inForce}`);
  expect(now.totals.renewalsDue === base.totals.renewalsDue + 1, `renewals ${now.totals.renewalsDue}`);
  const bucket = now.renewals.find((m) => m.month === month(daysFromNow(60)));
  expect(bucket && bucket.n >= 1, JSON.stringify(now.renewals));
  expect(now.issued[11].conditional === base.issued[11].conditional + 1, JSON.stringify(now.issued[11]));
});

await step('a refusal is never in force, but counts as issued (refused)', async () => {
  const r = await issue(b, 'refused', { expiryDate: daysFromNow(300) });
  expect(r.status === 201, `${r.status} ${r.text}`);
  const now = await insights();
  expect(now.totals.inForce === base.totals.inForce + 1, `in force ${now.totals.inForce}`);
  expect(now.issued[11].refused === base.issued[11].refused + 1, JSON.stringify(now.issued[11]));
});

await step('a renewal at the same place replaces the old certificate (latest per place, F4)', async () => {
  const renew = await inspectedJob('Insight Alpha renewal', { clientId: a.clientId });
  const r = await issue(renew, 'granted', { expiryDate: daysFromNow(3 * 365) });
  expect(r.status === 201, `${r.status} ${r.text}`);
  const now = await insights();
  expect(now.totals.inForce === base.totals.inForce + 1, `one place, one certificate in force: ${now.totals.inForce}`);
  expect(now.totals.renewalsDue === base.totals.renewalsDue, `renewed place still due: ${now.totals.renewalsDue}`);
});

await step('?class= filters every number', async () => {
  const other = await api.post('/api/jobs').set(as(BRYAN)).send({
    client: { legalName: 'Insight Gamma Limited' }, site: { address: '3 Insight Road' }, location: { name: 'Gas cage' }, classKey: 'class_2_3', scopeChoices: ['2_1_1_gases'] });
  expect(other.status === 201, other.text);
  const two = await insights('?class=class_2_3');
  expect(two.totals.activeJobs === 1 && two.totals.inForce === 0 && two.fails.inspections === 0, JSON.stringify(two.totals));
  expect(two.stages.length === 1 && two.stages[0].stage === 'enquiry', JSON.stringify(two.stages));
  const bad = await api.get('/api/insights?class=nonsense').set(as(BRYAN));
  expect(bad.status === 400 && /class/.test(bad.text), `${bad.status} ${bad.text}`);
});

await step('archived clients drop out of every number', async () => {
  const before = await insights();
  const ar = await syncAs(BRYAN, [ev('client.archive', { clientId: a.clientId })]);
  expect(ar.body.applied.length === 1, JSON.stringify(ar.body.rejected));
  const after = await insights();
  expect(after.totals.inForce === before.totals.inForce - 1, `in force ${before.totals.inForce} → ${after.totals.inForce}`);
  expect(after.fails.inspections === before.fails.inspections - 2, `inspections ${before.fails.inspections} → ${after.fails.inspections}`);
});

// ── adviser round 2 (29 Nov) ──
await step('a refused renewal does not hide the certificate still in force at that place (adviser 1)', async () => {
  const before = await insights();
  const first = await inspectedJob('Insight Delta', { address: '4 Insight Road' });
  expect((await issue(first, 'granted', { expiryDate: daysFromNow(400) })).status === 201, 'grant');
  const again = await inspectedJob('Insight Delta again', { clientId: first.clientId, address: '4 Insight Road', nc: [[GENERAL, 4, 1]] });
  expect((await issue(again, 'refused')).status === 201, 'refuse');
  const now = await insights();
  expect(now.totals.inForce === before.totals.inForce + 1, `in force ${before.totals.inForce} → ${now.totals.inForce}`);
});

let lapsedJob;
await step('a lapsed certificate is not in force but is due (renew it), and the reminder agrees (adviser 2)', async () => {
  const before = await insights();
  lapsedJob = await inspectedJob('Insight Lapsed', { address: '5 Insight Road' });
  expect((await issue(lapsedJob, 'granted', { issueDate: daysFromNow(-400), expiryDate: daysFromNow(-10) })).status === 201, 'grant');
  const now = await insights();
  expect(now.totals.inForce === before.totals.inForce, `lapsed counted in force: ${now.totals.inForce}`);
  expect(now.totals.renewalsDue === before.totals.renewalsDue + 1, `renewals ${before.totals.renewalsDue} → ${now.totals.renewalsDue}`);
  expect(now.totals.lapsed === before.totals.lapsed + 1, `lapsed ${before.totals.lapsed} → ${now.totals.lapsed}`);
  const d = (await api.get('/api/dashboard').set(as(BRYAN))).body;
  expect(d.reminders.some((r) => r.kind === 'renewal' && Number(r.jobId) === lapsedJob.jobId), 'no reminder for the lapsed certificate');
});

await step('once renewed, the old certificate stops reminding (latest per place on the dashboard too)', async () => {
  const renew = await inspectedJob('Insight Lapsed renewal', { clientId: lapsedJob.clientId, address: '5 Insight Road' });
  expect((await issue(renew, 'granted', { expiryDate: daysFromNow(3 * 365) })).status === 201, 'renew');
  const d = (await api.get('/api/dashboard').set(as(BRYAN))).body;
  expect(!d.reminders.some((r) => r.kind === 'renewal' && Number(r.jobId) === lapsedJob.jobId), 'renewed place still reminded');
});

await step('a conditional certificate keeps its non-compliances open and its overdue actions counted (adviser 3)', async () => {
  const before = await insights();
  const cond = await inspectedJob('Insight Conditional', { address: '6 Insight Road', nc: [[GENERAL, 4, 1]] });
  const raise = await syncAs(BRYAN, [ev('corrective_action.raise', { inspectionId: cond.inspectionId, templateCode: GENERAL, sectionOrdinal: 4, itemOrdinal: 1,
    severity: 'major', description: 'Install signage', dueDate: daysFromNow(-3) })]);
  expect(raise.body.rejected.length === 0, JSON.stringify(raise.body.rejected));
  expect((await issue(cond, 'conditional', { expiryDate: daysFromNow(300) })).status === 201, 'conditional');
  const now = await insights();
  expect(now.totals.openNonCompliances === before.totals.openNonCompliances + 1, `open NC ${before.totals.openNonCompliances} → ${now.totals.openNonCompliances}`);
  expect(now.totals.overdueActions === before.totals.overdueActions + 1, `overdue ${before.totals.overdueActions} → ${now.totals.overdueActions}`);
});

await step('the sample seed refuses a real database (B7)', async () => {
  const { assertLocalOnly } = await import('../scripts/sample-data.mjs');
  for (const env of [{ DATABASE_URL: 'postgres://x' }, { POSTGRES_URL: 'postgres://x' }]) {
    let threw = false;
    try { assertLocalOnly(env); } catch { threw = true; }
    expect(threw, `ran with ${Object.keys(env)[0]} set`);
  }
  assertLocalOnly({});
});

console.log(`\n${pass} passed, ${problems.length} failed`);
if (problems.length) process.exit(1);
