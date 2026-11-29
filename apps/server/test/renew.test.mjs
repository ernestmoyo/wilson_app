#!/usr/bin/env node
/**
 * Renewals as booked work (docs/20261129-landing, Phase 5; adviser round 3,
 * points 15 and 19).
 *
 *   * POST /api/jobs/:id/renew starts the renewal: same client, address,
 *     location name, class and scope; its own location with the substances
 *     copied (the issued certificate keeps reading its own); linked to the
 *     certificate it renews
 *   * once per certificate: a second start returns the renewal under way
 *   * refused, archived or certificate-less jobs cannot be renewed
 *   * a renewal under way stops the "start the renewal" reminder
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
const app = buildApp(db, { geocoder: null });
const api = request(app);
const as = { 'x-device-id': 'ipad-renew', 'x-user-id': '1' };
const ev = (type, payload) => ({ id: randomUUID(), type, payload, occurredAt: new Date().toISOString() });
const tag = randomUUID().slice(0, 6);
const raw = async (sql, params) => {
  await db.query(`SET session_replication_role = replica`);
  try { return await db.query(sql, params); } finally { await db.query(`SET session_replication_role = origin`); }
};

async function certified(name, { decision = 'granted', expiry = new Date(Date.now() + 60 * 86400e3).toISOString().slice(0, 10), classKey = 'class_2_3', scopeChoices = ['3_1_store_in_building'] } = {}) {
  const r = await api.post('/api/jobs').set(as).send({
    client: { legalName: `${name} ${tag} Limited` }, site: { address: `${name} Road ${tag}` }, location: { name: 'Solvent store' },
    classKey, scopeChoices, substances: [{ name: 'Acetone', hazardClass: '3.1B', quantity: 800, unit: 'L' }],
    subject: { 'Maximum quantity, class 3.1 store inside a building (L)': '800' },
  });
  expect(r.status === 201, r.text);
  await raw(`UPDATE job SET stage = 'monitoring' WHERE id = $1`, [r.body.jobId]);
  const c = await raw(
    `INSERT INTO certificate (job_id, certificate_number, decision, issue_date, in_force_date, expiry_date, issued_to, applies_to, certifier_id, requirements_not_met)
     VALUES ($1, $2, $3::certificate_decision, current_date - 300, current_date - 300, $4, 'Site manager', 'Solvent store', 1, CASE WHEN $3::text = 'refused' THEN ARRAY['Signage'] ELSE '{}' END) RETURNING id`,
    [r.body.jobId, `TST100250-2026-N${r.body.jobId}`, decision, decision === 'refused' ? null : expiry]);
  return { ...r.body, certificateId: Number(c.rows[0].id) };
}

let a, renewal;
await step('start the renewal: same client, address, location, class and scope; linked to the certificate', async () => {
  a = await certified('Renew Alpha');
  const r = await api.post(`/api/jobs/${a.jobId}/renew`).set(as).send({});
  expect(r.status === 201, `${r.status} ${r.text}`);
  renewal = r.body.jobId;
  const j = (await api.get(`/api/jobs/${renewal}`).set(as)).body;
  const old = (await api.get(`/api/jobs/${a.jobId}`).set(as)).body;
  expect(j.stage === 'enquiry' && j.class_key === 'class_2_3' && JSON.stringify(j.scope_choices) === '["3_1_store_in_building"]', JSON.stringify([j.stage, j.class_key, j.scope_choices]));
  expect(j.client.id === old.client.id && j.location.address === old.location.address && j.location.name === 'Solvent store', JSON.stringify(j.location));
  expect(Number(j.location.id) !== Number(old.location.id), 'the renewal must have its own location row');
  expect(Number(j.renewsCertificateId) === a.certificateId, `renewsCertificateId ${j.renewsCertificateId}`);
});

await step('the substances are copied; the issued job keeps its own', async () => {
  const j = (await api.get(`/api/jobs/${renewal}`).set(as)).body;
  expect(j.substances.length === 1 && j.substances[0].name === 'Acetone' && Number(j.substances[0].quantity) === 800, JSON.stringify(j.substances));
  await db.query(`UPDATE substance SET quantity = 9000 WHERE hs_location_id = $1`, [j.location.id]);
  const old = (await api.get(`/api/jobs/${a.jobId}`).set(as)).body;
  expect(Number(old.substances[0].quantity) === 800, 'editing the renewal changed the issued job');
});

await step('the declared maximum quantities are not carried over: they are confirmed again', async () => {
  const j = (await api.get(`/api/jobs/${renewal}`).set(as)).body;
  expect(j.quantities.missing.length === 1, JSON.stringify(j.quantities));
});

await step('once per certificate: a second start returns the renewal under way', async () => {
  const r = await api.post(`/api/jobs/${a.jobId}/renew`).set(as).send({});
  expect(r.status === 200 && r.body.jobId === renewal && r.body.existing === true, `${r.status} ${r.text}`);
});

await step('a renewal under way stops the "start the renewal" reminder', async () => {
  const d = (await api.get('/api/dashboard').set(as)).body.reminders;
  expect(!d.some((x) => x.kind === 'renewal' && x.jobId === a.jobId), JSON.stringify(d.filter((x) => x.kind === 'renewal')));
  const b = await certified('Renew Beta');
  const d2 = (await api.get('/api/dashboard').set(as)).body.reminders;
  expect(d2.some((x) => x.kind === 'renewal' && x.jobId === b.jobId), 'an unrenewed one still reminds');
});

await step('cannot renew: a refusal, a job with no certificate, an archived client, an unknown job', async () => {
  const ref = await certified('Renew Refused', { decision: 'refused' });
  expect((await api.post(`/api/jobs/${ref.jobId}/renew`).set(as).send({})).status === 422, 'refused');
  const none = await api.post('/api/jobs').set(as).send({ client: { legalName: `Renew None ${tag} Limited` }, site: { address: `None Road ${tag}` }, location: { name: 'Store' }, classKey: 'class_6_8' });
  expect((await api.post(`/api/jobs/${none.body.jobId}/renew`).set(as).send({})).status === 422, 'no certificate');
  const arch = await certified('Renew Archived');
  await api.post('/api/sync').set(as).send({ deviceId: 'ipad-renew', events: [ev('client.archive', { clientId: arch.clientId })] });
  expect((await api.post(`/api/jobs/${arch.jobId}/renew`).set(as).send({})).status === 422, 'archived');
  expect((await api.post('/api/jobs/999999999/renew').set(as).send({})).status === 404, 'unknown');
});

await step('the start is in the audit trail, with who started it', async () => {
  const e = await db.query(`SELECT user_id, payload FROM sync_event WHERE type = 'job.renew' AND (payload->>'jobId')::bigint = $1`, [renewal]);
  expect(e.rows.length === 1 && Number(e.rows[0].user_id) === 1 && Number(e.rows[0].payload.renewsJobId) === a.jobId, JSON.stringify(e.rows));
});

await step('a renewal that was decided (here refused) is not "under way": the reminder returns and a new start is allowed', async () => {
  const c = await certified('Renew Decided');
  const r1 = (await api.post(`/api/jobs/${c.jobId}/renew`).set(as).send({})).body.jobId;
  await raw(`INSERT INTO certificate (job_id, certificate_number, decision, issue_date, in_force_date, issued_to, applies_to, certifier_id, requirements_not_met)
             VALUES ($1, $2, 'refused', current_date, current_date, 'Site manager', 'Solvent store', 1, ARRAY['Signage'])`, [r1, `TST100250-2026-R${r1}`]);
  await raw(`UPDATE job SET stage = 'certificate_issued' WHERE id = $1`, [r1]);
  const d = (await api.get('/api/dashboard').set(as)).body.reminders;
  expect(d.some((x) => x.kind === 'renewal' && x.jobId === c.jobId), 'the old certificate must remind again');
  const j = (await api.get(`/api/jobs/${c.jobId}`).set(as)).body;
  expect(j.renewalJobId == null, `renewalJobId ${j.renewalJobId}`);
  const again = await api.post(`/api/jobs/${c.jobId}/renew`).set(as).send({});
  expect(again.status === 201 && again.body.jobId !== r1, `${again.status} ${again.text}`);
});

await step('a client with a renewal can still be purged (the link clears with the certificate)', async () => {
  const c = await certified('Renew Purge');
  await api.post(`/api/jobs/${c.jobId}/renew`).set(as).send({});
  await db.query(`DELETE FROM certificate WHERE job_id = $1`, [c.jobId]);
  const left = await db.query(`SELECT renews_certificate_id FROM job WHERE client_id = $1 AND id <> $2`, [c.clientId, c.jobId]);
  expect(left.rows.length === 1 && left.rows[0].renews_certificate_id === null, JSON.stringify(left.rows));
});

await step('a viewer cannot start one', async () => {
  const v = (await db.query(`INSERT INTO app_user (full_name, occupation, email, role) VALUES ('Renew Viewer','Test',$1,'viewer') RETURNING id`, [`renew.v.${tag}@test.example`])).rows[0].id;
  const c = await certified('Renew Viewer Job');
  const r = await api.post(`/api/jobs/${c.jobId}/renew`).set({ 'x-device-id': 'v', 'x-user-id': String(v) }).send({});
  expect(r.status === 403, `${r.status}`);
});

console.log(`\n${pass} passed, ${problems.length} failed`);
if (problems.length) { for (const p of problems) console.log(`  - ${p}`); process.exit(1); }
process.exit(0);
