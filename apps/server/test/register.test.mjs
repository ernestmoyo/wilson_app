#!/usr/bin/env node
/**
 * The WorkSafe register (reg 6.22(5), 6.24(3): within 15 working days of
 * issue; a refusal is notified to WorkSafe in the same time, IPS cl 11).
 *
 *   * working days as the Legislation Act 2019 defines them: no weekends, no
 *     national public holidays (Waitangi and Anzac Mondayised), and nothing
 *     from 25 December to 2 January
 *   * a new certificate's due date is the 15th working day after issue
 *   * certificate.register records the date it was entered (and the register
 *     number), validated; the Overview and Needs attention count what is open
 *
 * Test data only, own PGlite.
 */

import { randomUUID } from 'crypto';
import request from 'supertest';

import { connect, migrate } from '../src/db.mjs';
import { buildApp } from '../src/app.mjs';
import { addWorkingDays, isWorkingDay } from '../src/working-days.mjs';

let pass = 0;
const problems = [];
async function step(name, fn) {
  try { const msg = await fn(); pass++; console.log(`  ok    ${name}${msg ? `\n        ${msg}` : ''}`); }
  catch (e) { problems.push(`${name}: ${e.message}`); console.log(`  FAIL  ${name}\n        ${e.message}`); }
}
const expect = (cond, msg) => { if (!cond) throw new Error(msg); };

await step('working days: weekends, holidays, Mondayised Anzac, the Christmas break', async () => {
  expect(addWorkingDays('2026-11-30', 15) === '2026-12-21', addWorkingDays('2026-11-30', 15));
  // 1 Jan 2027 is a Friday: Monday 4 Jan is not a working day either.
  expect(addWorkingDays('2026-12-18', 15) === '2027-01-19', `Christmas break: ${addWorkingDays('2026-12-18', 15)}`);
  // 1 Jan 2028 is a Saturday: Monday 3 and Tuesday 4 Jan are not; 1 Jan 2023 a Sunday: Tuesday 3 Jan is not.
  expect(!isWorkingDay('2028-01-03') && !isWorkingDay('2028-01-04') && isWorkingDay('2028-01-05'), '2028');
  expect(!isWorkingDay('2023-01-03') && isWorkingDay('2023-01-04'), '2023');
  expect(addWorkingDays('2027-04-20', 15) === '2027-05-12', `Anzac 2027 falls on a Sunday: ${addWorkingDays('2027-04-20', 15)}`);
  expect(!isWorkingDay('2027-03-26') && !isWorkingDay('2027-03-29'), 'Good Friday and Easter Monday 2027');
  expect(!isWorkingDay('2026-06-01') && !isWorkingDay('2026-10-26'), "King's Birthday and Labour Day 2026");
  expect(!isWorkingDay('2026-07-10'), 'Matariki 2026');
  expect(!isWorkingDay('2027-02-08'), 'Waitangi Day 2027 (a Saturday) is observed on Monday 8 Feb');
  expect(isWorkingDay('2026-12-01'), 'an ordinary Tuesday');
});

const db = await connect({ url: null });
await migrate(db);
await db.query(`INSERT INTO app_user (id, full_name, occupation, authorisation_number, role)
                VALUES (1,'Bryan Wilson','Compliance certifier','TST100250','certifier') ON CONFLICT DO NOTHING`);
const app = buildApp(db, { geocoder: null });
const api = request(app);
const as = { 'x-device-id': 'ipad-reg', 'x-user-id': '1' };
const ev = (type, payload) => ({ id: randomUUID(), type, payload, occurredAt: new Date().toISOString() });
const sync = (events) => api.post('/api/sync').set(as).send({ deviceId: 'ipad-reg', events });
const tag = randomUUID().slice(0, 6);

/** A certificate driven straight into the table (the issuing flow is tested elsewhere). */
async function cert(name, { issue = '2026-11-30', decision = 'granted', due, tracked = true } = {}) {
  const r = await api.post('/api/jobs').set(as).send({ client: { legalName: `${name} ${tag} Limited` }, site: { address: `${name} Road ${tag}` }, location: { name: 'Store' }, classKey: 'class_6_8' });
  await db.query(`SET session_replication_role = replica`);
  try {
    const c = await db.query(
      `INSERT INTO certificate (job_id, certificate_number, decision, issue_date, in_force_date, issued_to, applies_to, certifier_id, requirements_not_met, worksafe_register_due, register_tracked)
       VALUES ($1, $2, $3::certificate_decision, $4, $4, 'Site manager', 'Store', 1, CASE WHEN $3::text = 'refused' THEN ARRAY['Signage'] ELSE '{}' END, $5, $6) RETURNING id`,
      [r.body.jobId, `TST100250-2026-W${r.body.jobId}`, decision, issue, due ?? addWorkingDays(issue, 15), tracked]);
    await db.query(`UPDATE job SET stage = 'certificate_issued' WHERE id = $1`, [r.body.jobId]);
    return { jobId: r.body.jobId, certificateId: Number(c.rows[0].id), clientId: r.body.clientId };
  } finally { await db.query(`SET session_replication_role = origin`); }
}

let base;
await step('the Overview counts open register entries and overdue ones', async () => {
  base = (await api.get('/api/insights').set(as)).body.totals;
  expect(Number.isInteger(base.registerOpen) && Number.isInteger(base.registerOverdue), JSON.stringify(base));
});

let a, late;
await step('an unregistered certificate is open; past its due date it is overdue, and Needs attention says so', async () => {
  const today = new Date().toISOString().slice(0, 10);
  a = await cert('Reg Open', { issue: today });
  // Tracked (issued since the app tracks it) and past its due date.
  late = await cert('Reg Late', { issue: '2026-01-02', due: '2026-01-23' });
  const t = (await api.get('/api/insights').set(as)).body.totals;
  expect(t.registerOpen === base.registerOpen + 2 && t.registerOverdue === base.registerOverdue + 1, JSON.stringify(t));
  const d = (await api.get('/api/dashboard').set(as)).body.reminders.filter((r) => r.kind === 'register');
  const mine = d.filter((r) => r.jobId === a.jobId || r.jobId === late.jobId);
  expect(mine.length === 2 && mine.some((r) => /overdue/i.test(r.text)), JSON.stringify(mine));
});

await step('issued before the app tracked it: not overdue; the reminder asks when it was entered', async () => {
  const old = await cert('Reg Before', { issue: '2026-01-05', tracked: false });
  const t = (await api.get('/api/insights').set(as)).body.totals;
  expect(t.registerOverdue === base.registerOverdue + 1, `only the tracked one is overdue: ${JSON.stringify(t)}`);
  const d = (await api.get('/api/dashboard').set(as)).body.reminders.find((x) => x.kind === 'register' && x.jobId === old.jobId);
  expect(d && /^Record when this certificate was entered/.test(d.text), JSON.stringify(d));
});

await step('certificate.register: refuses a date before issue, in the future, or an unknown certificate', async () => {
  const bad = [
    [{ certificateId: a.certificateId, registeredOn: '2020-01-01' }, /before/],
    [{ certificateId: a.certificateId, registeredOn: '2099-01-01' }, /future/],
    [{ certificateId: 999999999, registeredOn: '2026-12-01' }, /not found/],
    [{ certificateId: a.certificateId, registeredOn: 'soon' }, /date/],
  ];
  for (const [p, re] of bad) {
    const r = await sync([ev('certificate.register', p)]);
    expect(r.body.rejected.length === 1 && re.test(r.body.rejected[0].reason), `${JSON.stringify(p)}: ${JSON.stringify(r.body)}`);
  }
});

await step('recording it: the date and register number are kept; it leaves the open count and the reminders', async () => {
  const on = '2026-01-20';
  const r = await sync([ev('certificate.register', { certificateId: late.certificateId, registeredOn: on, registerNumber: 'WS-12345' })]);
  expect(r.body.applied.length === 1, JSON.stringify(r.body));
  const c = await db.query(`SELECT (worksafe_registered_at AT TIME ZONE 'Pacific/Auckland')::date::text AS d, register_number FROM certificate WHERE id = $1`, [late.certificateId]);
  expect(c.rows[0].d === on && c.rows[0].register_number === 'WS-12345', JSON.stringify(c.rows[0]));
  const d = (await api.get('/api/dashboard').set(as)).body.reminders.filter((x) => x.kind === 'register' && x.jobId === late.jobId);
  expect(d.length === 0, 'still reminding');
  const again = await sync([ev('certificate.register', { certificateId: late.certificateId, registeredOn: on })]);
  expect(again.body.rejected.length === 1 && /already/.test(again.body.rejected[0].reason), JSON.stringify(again.body));
  // A correction, with its reason, by the certifier.
  const fix = await sync([ev('certificate.register', { certificateId: late.certificateId, registeredOn: '2026-01-21', registerNumber: 'WS-12346', correction: 'Number mistyped' })]);
  expect(fix.body.applied.length === 1, JSON.stringify(fix.body));
  const c2 = await db.query(`SELECT (worksafe_registered_at AT TIME ZONE 'Pacific/Auckland')::date::text AS d, register_number FROM certificate WHERE id = $1`, [late.certificateId]);
  expect(c2.rows[0].d === '2026-01-21' && c2.rows[0].register_number === 'WS-12346', JSON.stringify(c2.rows[0]));
});

await step('a refusal is a notice to WorkSafe, and the reminder says so', async () => {
  const ref = await cert('Reg Refused', { decision: 'refused', issue: new Date().toISOString().slice(0, 10) });
  const d = (await api.get('/api/dashboard').set(as)).body.reminders.find((x) => x.kind === 'register' && x.jobId === ref.jobId);
  expect(d && /notify WorkSafe of the refusal/i.test(d.text), JSON.stringify(d));
});

await step('a reviewer may record the date, not the register number', async () => {
  const rv = (await db.query(`INSERT INTO app_user (full_name, occupation, email, role) VALUES ('Reg Reviewer','Test',$1,'reviewer') RETURNING id`, [`reg.r.${tag}@test.example`])).rows[0].id;
  const c = await cert('Reg Reviewed', { issue: new Date().toISOString().slice(0, 10) });
  const send = (p) => api.post('/api/sync').set({ 'x-device-id': 'r', 'x-user-id': String(rv) }).send({ deviceId: 'r', events: [ev('certificate.register', p)] });
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Pacific/Auckland' });
  const withNo = await send({ certificateId: c.certificateId, registeredOn: today, registerNumber: 'WS-1' });
  expect(withNo.body.rejected.length === 1 && withNo.body.rejected[0].clause === 'Role', JSON.stringify(withNo.body));
  const row = await db.query(`SELECT worksafe_registered_at FROM certificate WHERE id = $1`, [c.certificateId]);
  expect(row.rows[0].worksafe_registered_at === null, 'a refused event must leave the row unregistered');
  const plain = await send({ certificateId: c.certificateId, registeredOn: today });
  expect(plain.body.applied.length === 1, JSON.stringify(plain.body));
});

await step('a viewer cannot record it', async () => {
  const v = (await db.query(`INSERT INTO app_user (full_name, occupation, email, role) VALUES ('Reg Viewer','Test',$1,'viewer') RETURNING id`, [`reg.v.${tag}@test.example`])).rows[0].id;
  const r = await api.post('/api/sync').set({ 'x-device-id': 'v', 'x-user-id': String(v) }).send({ deviceId: 'v', events: [ev('certificate.register', { certificateId: a.certificateId, registeredOn: new Date().toISOString().slice(0, 10) })] });
  expect(r.body.rejected?.length === 1 || r.status === 403, `${r.status} ${r.text}`);
});

await step('the job page shows the register date', async () => {
  const j = (await api.get(`/api/jobs/${late.jobId}`).set(as)).body;
  expect(j.certificate?.worksafe_registered_at === '2026-01-21' && j.certificate?.register_number === 'WS-12346', JSON.stringify(j.certificate));
});

console.log(`\n${pass} passed, ${problems.length} failed`);
if (problems.length) { for (const p of problems) console.log(`  - ${p}`); process.exit(1); }
process.exit(0);
