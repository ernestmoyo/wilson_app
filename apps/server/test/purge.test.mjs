/**
 * Hard delete (30 October 2026, docs/20261030-live-cleanup/CHANGE_GRAPH.md):
 * job.purge for a job created by mistake, client.purge for an archived demo
 * client, the Blob rule (an object shared with a surviving row stays), the
 * activity fix (events of a deleted job no longer list), the preview routes,
 * and the class a new job must now name. Test data only, on PGlite, evidence
 * on disk in a temp folder.
 */
import request from 'supertest';
import { randomUUID, createHash } from 'crypto';
import { mkdtempSync, existsSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';

import { connect, migrate } from '../src/db.mjs';
import { buildApp, diskEvidenceStore } from '../src/app.mjs';
import { hashPasscode } from '../src/auth.mjs';

process.env.EVIDENCE_DIR = mkdtempSync(join(tmpdir(), 'assure-purge-test-'));

let pass = 0;
const problems = [];
async function step(name, fn) {
  try { const msg = await fn(); pass++; console.log(`  ok    ${name}${msg ? `\n        ${msg}` : ''}`); }
  catch (e) { problems.push(`${name}: ${e.message}`); console.log(`  FAIL  ${name}\n        ${e.message}`); }
}
const expect = (cond, msg) => { if (!cond) throw new Error(msg); };
const sha = (b) => createHash('sha256').update(b).digest('hex');

const db = await connect({ url: null });
await migrate(db);
await db.query(`INSERT INTO app_user (id, full_name, occupation, email, role, authorisation_number, passcode_hash, is_certificate_holder)
                VALUES (1,'Bryan Wilson','Compliance certifier','compliancecertifier@assuresafety.co.nz','certifier','TST100250',$1,true)
                ON CONFLICT (id) DO UPDATE SET passcode_hash = EXCLUDED.passcode_hash, email = EXCLUDED.email, is_certificate_holder = true`, [hashPasscode('cert-pass')]);
for (const [name, email, role] of [
  ['Purge Test Reviewer', 'purge.reviewer@example.com', 'reviewer'],
  ['Purge Test Viewer', 'purge.viewer@example.com', 'viewer'],
  ['Purge Test Admin', 'purge.admin@example.com', 'admin'],
  ['Purge Test Second Certifier', 'purge.cert2@example.com', 'certifier'],
  ['Purge Test Peer', 'purge.peer@example.com', 'peer_reviewer'],
]) {
  await db.query(`INSERT INTO app_user (full_name, occupation, email, role, passcode_hash) VALUES ($1,'Tester',$2,$3,$4)`,
    [name, email, role, hashPasscode('pass-1234')]);
}
const app = buildApp(db, { requireAuth: true, evidenceStore: diskEvidenceStore() });
const api = request(app);
const loginAs = async (email, passcode) => {
  const r = await api.post('/api/auth/login').send({ email, passcode, deviceId: 'purge-test' });
  return r.status === 200 ? { authorization: `Bearer ${r.body.token}` } : null;
};
const bryan = await loginAs('compliancecertifier@assuresafety.co.nz', 'cert-pass');
const reviewer = await loginAs('purge.reviewer@example.com', 'pass-1234');
const viewer = await loginAs('purge.viewer@example.com', 'pass-1234');
const admin = await loginAs('purge.admin@example.com', 'pass-1234');
const cert2 = await loginAs('purge.cert2@example.com', 'pass-1234');
const peer = await loginAs('purge.peer@example.com', 'pass-1234');

const ev = (type, payload) => ({ id: randomUUID(), type, payload, occurredAt: new Date().toISOString() });
const sync = (who, events) => api.post('/api/sync').set(who).send({ deviceId: 'purge-test', events });
const one = async (who, type, payload) => {
  const e = ev(type, payload);
  const r = await sync(who, [e]);
  expect(r.status === 200, `sync ${r.status} ${r.text}`);
  return { event: e, applied: r.body.applied.find((a) => a.id === e.id), rejected: r.body.rejected.find((a) => a.id === e.id), duplicate: r.body.duplicate.find((a) => a.id === e.id) };
};
const newJob = async (legalName, location, extra = {}) => {
  const r = await api.post('/api/jobs').set(bryan).send({
    client: { legalName }, site: { address: `${location} Road` }, location: { name: location }, classKey: 'class_6_8', ...extra,
  });
  expect(r.status === 201, `new job ${r.status} ${r.text}`);
  return r.body;
};
const TEMPLATES = ['wks17-general', 'wks17-class-6-1a-6-1b-6-1c-8-2a-8'];
/** Walk a job to site inspection, open it, record one finding. */
const inspect = async (job) => {
  const r = await sync(bryan, [
    ev('job.transition', { jobId: job.jobId, toStage: 'application' }),
    ev('job.transition', { jobId: job.jobId, toStage: 'document_review' }),
    ev('job.transition', { jobId: job.jobId, toStage: 'site_inspection' }),
    ev('inspection.open', { jobId: job.jobId, hsLocationId: job.hsLocationId, equipmentUsed: 'iPad', templateCodes: TEMPLATES }),
  ]);
  expect(r.body.applied.length === 4, `inspect: ${JSON.stringify(r.body.rejected)}`);
  const inspectionId = r.body.applied[3].result.inspectionId;
  const f = await sync(bryan, [ev('finding.upsert', { inspectionId, templateCode: 'wks17-general', sectionOrdinal: 1, itemOrdinal: 1, status: 'compliant' })]);
  expect(f.body.applied.length === 1, `finding: ${JSON.stringify(f.body.rejected)}`);
  return inspectionId;
};
const png = (seed) => Buffer.concat([Buffer.from('\x89PNG\r\n\x1a\n'), Buffer.from(seed), Buffer.alloc(64, 0x20)]);
/** Upload bytes and attach them to a job as a migrated photo (no 21(4) fields needed). */
const attach = async (job, inspectionId, buf) => {
  const up = await api.post('/api/evidence/upload').set(bryan).set('content-type', 'image/png').send(buf);
  expect(up.status === 201, `upload ${up.status} ${up.text}`);
  const r = await one(bryan, 'evidence.attach', { jobId: job.jobId, inspectionId, kind: 'photo', sha256: sha(buf), storageKey: up.body.storageKey, mime: 'image/png', bytes: buf.length, provenance: 'migrated' });
  expect(r.applied, `attach: ${JSON.stringify(r.rejected)}`);
  return { key: up.body.storageKey, file: join(process.env.EVIDENCE_DIR, up.body.storageKey), evidenceId: r.applied.result.evidenceId };
};
const archive = (clientId) => one(bryan, 'client.archive', { clientId, archived: true });
const count = async (table, where = 'true', params = []) => (await db.query(`SELECT count(*)::int AS n FROM ${table} WHERE ${where}`, params)).rows[0].n;
const rowsFor = async (job) => ({
  job: await count('job', 'id = $1', [job.jobId]),
  inspection: await count('inspection', 'job_id = $1', [job.jobId]),
  finding: await count('finding', 'inspection_id IN (SELECT id FROM inspection WHERE job_id = $1)', [job.jobId]),
  evidence: await count('evidence', 'job_id = $1', [job.jobId]),
  transition: await count('job_stage_transition', 'job_id = $1', [job.jobId]),
  certificate: await count('certificate', 'job_id = $1', [job.jobId]),
  location: await count('hs_location', 'id = $1', [job.hsLocationId]),
  site: await count('site', 'id = $1', [job.siteId]),
  client: await count('client', 'id = $1', [job.clientId]),
});
const allZero = (r) => Object.values(r).every((n) => n === 0);

console.log('\nPURGE — a shared Blob object survives the purge of one of its two clients');

const shared = png('shared-bytes');
const demoA = await newJob('Purge Demo A Limited', 'Demo store A');
const realB = await newJob('Purge Real B Limited', 'Real store B');
const inspA = await inspect(demoA);
const inspB = await inspect(realB);
const sharedA = await attach(demoA, inspA, shared);
const sharedB = await attach(realB, inspB, shared);
expect(sharedA.key === sharedB.key, 'same bytes, same key');

await step('client.purge on an archived client, as admin: every row of it is gone, the other client and the shared object stay', async () => {
  await archive(demoA.clientId);
  const before = await count('sync_event');
  const r = await one(admin, 'client.purge', { clientId: demoA.clientId });
  expect(r.applied, `purge: ${JSON.stringify(r.rejected)}`);
  const gone = await rowsFor(demoA);
  expect(allZero(gone), `demo rows left: ${JSON.stringify(gone)}`);
  expect(await count('contact', 'client_id = $1', [demoA.clientId]) === 0, 'contacts gone');
  const kept = await rowsFor(realB);
  expect(kept.job === 1 && kept.inspection === 1 && kept.finding === 1 && kept.evidence === 1 && kept.client === 1, `real rows: ${JSON.stringify(kept)}`);
  expect(existsSync(sharedB.file), 'the shared object is still on disk');
  expect(r.applied.result.blobsKept === 1 && r.applied.result.blobsRemoved === 0, `blob counts: ${JSON.stringify(r.applied.result)}`);
  expect(r.applied.result.legalName === 'Purge Demo A Limited' && r.applied.result.jobs.length === 1, `result: ${JSON.stringify(r.applied.result)}`);
  expect(await count('sync_event') === before + 1, 'the earlier events of the purged client are still in sync_event; one purge row added');
  return JSON.stringify(r.applied.result.counts);
});

await step('a purged client with an object nobody else names: the object is removed from storage', async () => {
  const demoC = await newJob('Purge Demo C Limited', 'Demo store C');
  const inspC = await inspect(demoC);
  const only = await attach(demoC, inspC, png('only-c'));
  expect(existsSync(only.file), 'stored before');
  await archive(demoC.clientId);
  const r = await one(bryan, 'client.purge', { clientId: demoC.clientId });
  expect(r.applied, `purge by the holder: ${JSON.stringify(r.rejected)}`);
  expect(!existsSync(only.file), 'object removed');
  expect(r.applied.result.blobsRemoved === 1 && r.applied.result.blobsKept === 0, JSON.stringify(r.applied.result));
});

console.log('\nPURGE — job.purge refuses a job that has become a record');

const certJob = await newJob('Purge Cert Limited', 'Cert store');
await step('a job with a certificate is refused (IPS 8)', async () => {
  await db.query(`INSERT INTO certificate (job_id, decision, register_number, certifier_id, issued_to, applies_to, issue_date, in_force_date)
                  VALUES ($1,'granted','CER-TEST-1',1,'Purge Cert Limited','Cert store','2026-01-01','2026-01-01')`, [certJob.jobId]);
  const r = await one(bryan, 'job.purge', { jobId: certJob.jobId });
  expect(r.rejected && r.rejected.clause === 'IPS 8', JSON.stringify(r));
  expect((await rowsFor(certJob)).job === 1, 'still there');
  return r.rejected.reason;
});

await step('a job with a signed declaration is refused (IPS 21(5))', async () => {
  const j = await newJob('Purge Signed Limited', 'Signed store');
  const i = await inspect(j);
  const s = await one(bryan, 'inspection.sign', { inspectionId: i, which: 'declaration' });
  expect(s.applied, `sign: ${JSON.stringify(s.rejected)}`);
  const r = await one(bryan, 'job.purge', { jobId: j.jobId });
  expect(r.rejected && r.rejected.clause === 'IPS 21(5)', JSON.stringify(r));
  return r.rejected.reason;
});

await step('a job with a register-of-interests entry is refused (IPS 23)', async () => {
  const j = await newJob('Purge Interests Limited', 'Interests store');
  const d = await one(bryan, 'interest.declare', { jobId: j.jobId, conflictFound: false });
  expect(d.applied, `declare: ${JSON.stringify(d.rejected)}`);
  const r = await one(bryan, 'job.purge', { jobId: j.jobId });
  expect(r.rejected && r.rejected.clause === 'IPS 23', JSON.stringify(r));
});

await step('a job with a peer review decision is refused (reg 17.91)', async () => {
  const j = await newJob('Purge Peer Limited', 'Peer store', { peerReviewRequired: true });
  await db.query(`INSERT INTO peer_review (job_id, reviewer_id, decision, snapshot_hash)
                  VALUES ($1, (SELECT id FROM app_user WHERE email = 'purge.peer@example.com'), 'approved', repeat('0', 64))`, [j.jobId]);
  const r = await one(bryan, 'job.purge', { jobId: j.jobId });
  expect(r.rejected && r.rejected.clause === 'reg 17.91', JSON.stringify(r));
});

await step('a job with accepted evidence is refused (IPS 21(1)(e)); submitted evidence is not a blocker', async () => {
  const j = await newJob('Purge Accepted Limited', 'Accepted store');
  const i = await inspect(j);
  const e = await attach(j, i, png('accepted'));
  const pre = await api.get(`/api/jobs/${j.jobId}/purge-preview`).set(bryan);
  expect(pre.status === 200 && pre.body.canPurge === true && pre.body.blockers.length === 0, `preview before: ${pre.status} ${pre.text}`);
  const rv = await one(reviewer, 'evidence.review', { evidenceId: e.evidenceId, state: 'accepted' });
  expect(rv.applied, `review: ${JSON.stringify(rv.rejected)}`);
  const r = await one(bryan, 'job.purge', { jobId: j.jobId });
  expect(r.rejected && r.rejected.clause === 'IPS 21(1)(e)', JSON.stringify(r));
  const post = await api.get(`/api/jobs/${j.jobId}/purge-preview`).set(bryan);
  expect(post.body.canPurge === false && post.body.blockers.some((b) => b.clause === 'IPS 21(1)(e)'), `preview after: ${post.text}`);
});

console.log('\nPURGE — who may');

const roleJob = await newJob('Purge Role Limited', 'Role store');
await step('a reviewer, a viewer and a peer reviewer cannot delete a job', async () => {
  for (const [who, name] of [[reviewer, 'reviewer'], [viewer, 'viewer'], [peer, 'peer reviewer']]) {
    const r = await one(who, 'job.purge', { jobId: roleJob.jobId });
    expect(r.rejected && r.rejected.clause === 'Role', `${name}: ${JSON.stringify(r)}`);
  }
  expect((await rowsFor(roleJob)).job === 1, 'still there');
});

await step('client.purge on a client that is not archived is refused: archive it first', async () => {
  const r = await one(admin, 'client.purge', { clientId: roleJob.clientId });
  expect(r.rejected && /archive/i.test(r.rejected.reason), JSON.stringify(r));
  expect((await rowsFor(roleJob)).client === 1, 'still there');
});

await step('client.purge by a certifier who is not the certificate holder is refused; a reviewer too', async () => {
  await archive(roleJob.clientId);
  for (const [who, name] of [[cert2, 'second certifier'], [reviewer, 'reviewer']]) {
    const r = await one(who, 'client.purge', { clientId: roleJob.clientId });
    expect(r.rejected && r.rejected.clause === 'Role', `${name}: ${JSON.stringify(r)}`);
  }
  expect((await rowsFor(roleJob)).client === 1, 'still there');
});

await step('an unknown job or client is a rejection, not a server error', async () => {
  const a = await one(bryan, 'job.purge', { jobId: 999999 });
  const b = await one(admin, 'client.purge', { clientId: 999999 });
  expect(a.rejected && b.rejected, JSON.stringify({ a, b }));
});

console.log('\nPURGE — job.purge takes the location and site with it only when nothing else uses them');

await step('job.purge: the job, its findings and its own location and site go; the client and its contact stay', async () => {
  const j = await newJob('Purge Keep Client Limited', 'Mistake store', { contacts: [{ name: 'Site Manager', isSiteManager: true }] });
  await inspect(j);
  const before = await count('sync_event');
  const r = await one(bryan, 'job.purge', { jobId: j.jobId });
  expect(r.applied, `purge: ${JSON.stringify(r.rejected)}`);
  const left = await rowsFor(j);
  expect(left.job === 0 && left.inspection === 0 && left.finding === 0 && left.transition === 0 && left.location === 0 && left.site === 0, JSON.stringify(left));
  expect(left.client === 1 && (await count('contact', 'client_id = $1', [j.clientId])) === 1, 'client and contact kept');
  expect(r.applied.result.locationRemoved === true && r.applied.result.siteRemoved === true, JSON.stringify(r.applied.result));
  expect(r.applied.result.counts.findings === 1 && r.applied.result.counts.transitions === 3, JSON.stringify(r.applied.result.counts));
  expect(await count('sync_event') === before + 1, 'earlier events kept, one purge row');
  return JSON.stringify(r.applied.result);
});

await step('a location another job still uses is kept', async () => {
  const keep = await newJob('Purge Shared Location Limited', 'Wash plant');
  const mistake = await newJob('Purge Shared Location Limited', 'Wash plant');
  await db.query(`UPDATE job SET hs_location_id = $2 WHERE id = $1`, [mistake.jobId, keep.hsLocationId]);
  const r = await one(bryan, 'job.purge', { jobId: mistake.jobId });
  expect(r.applied, JSON.stringify(r.rejected));
  expect((await count('hs_location', 'id = $1', [keep.hsLocationId])) === 1, 'shared location kept');
  expect((await count('hs_location', 'id = $1', [mistake.hsLocationId])) === 1, 'the mistake job\'s original location is untouched (another row, nobody asked)');
  expect(r.applied.result.locationRemoved === false, JSON.stringify(r.applied.result));
});

console.log('\nPURGE — the audit trail and the dashboard');

await step('replaying a purge event is a duplicate: nothing is deleted twice, nothing errors', async () => {
  const j = await newJob('Purge Replay Limited', 'Replay store');
  const e = ev('job.purge', { jobId: j.jobId });
  const first = await sync(bryan, [e]);
  expect(first.body.applied.length === 1, JSON.stringify(first.body));
  const again = await sync(bryan, [e]);
  expect(again.status === 200 && again.body.duplicate.length === 1 && again.body.duplicate[0].previousOutcome === 'applied', JSON.stringify(again.body));
});

await step('Recent activity shows the purge (with the name from its result) and none of the deleted job\'s earlier events', async () => {
  const j = await newJob('Purge Activity Limited', 'Activity store');
  await inspect(j);
  const r = await one(bryan, 'job.purge', { jobId: j.jobId });
  expect(r.applied, JSON.stringify(r.rejected));
  const d = await api.get('/api/dashboard').set(bryan);
  expect(d.status === 200, `dashboard ${d.status}`);
  const orphan = d.body.activity.filter((a) => a.type !== 'job.purge' && a.type !== 'client.purge' && Number(a.job_id) === j.jobId);
  expect(orphan.length === 0, `orphan events listed: ${JSON.stringify(orphan)}`);
  const line = d.body.activity.find((a) => a.type === 'job.purge' && Number(a.job_id) === j.jobId);
  expect(line && line.client === 'Purge Activity Limited' && line.location === 'Activity store', `purge line: ${JSON.stringify(line)}`);
  return `${line.user_name}: ${line.type} ${line.client} / ${line.location}`;
});

await step('the client preview says what a purge would remove, and whether it may run', async () => {
  const j = await newJob('Purge Preview Limited', 'Preview store');
  await inspect(j);
  let p = await api.get(`/api/clients/${j.clientId}/purge-preview`).set(bryan);
  expect(p.status === 200 && p.body.archived === false && p.body.canPurge === false, `unarchived: ${p.status} ${p.text}`);
  await archive(j.clientId);
  p = await api.get(`/api/clients/${j.clientId}/purge-preview`).set(bryan);
  expect(p.body.archived === true && p.body.canPurge === true && p.body.jobs.length === 1 && p.body.counts.findings === 1, `archived: ${p.text}`);
  expect(p.body.legalName === 'Purge Preview Limited', p.text);
  const gone = await api.get(`/api/clients/999999/purge-preview`).set(bryan);
  expect(gone.status === 404, `missing: ${gone.status}`);
  const v = await api.get(`/api/clients/${j.clientId}/purge-preview`).set(viewer);
  expect(v.status === 403, `viewer: ${v.status}`);
  return JSON.stringify(p.body.counts);
});

console.log('\nNEW JOB — the check sheet set is a choice, not a default');

await step('POST /api/jobs without classKey is refused (400) and creates nothing', async () => {
  const before = await count('client');
  const r = await api.post('/api/jobs').set(bryan).send({ client: { legalName: 'Purge No Class Limited' }, site: { address: '1 Road' }, location: { name: 'Store' } });
  expect(r.status === 400 && /classKey/.test(r.body.error), `${r.status} ${r.text}`);
  expect((await count('client')) === before, 'no client made');
  return r.body.error;
});

await step('POST /api/jobs with a classKey still creates (201)', async () => {
  const r = await api.post('/api/jobs').set(bryan).send({ client: { legalName: 'Purge With Class Limited' }, site: { address: '1 Road' }, location: { name: 'Store' }, classKey: 'class_6_8' });
  expect(r.status === 201, `${r.status} ${r.text}`);
});

console.log(`\n${pass} passed, ${problems.length} failed`);
if (problems.length) { for (const p of problems) console.log(`  - ${p}`); process.exit(1); }
await db.close();
