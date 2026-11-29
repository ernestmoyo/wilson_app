#!/usr/bin/env node
/**
 * The map (docs/20261129-landing, Phase 2, adviser round 3):
 *
 *   * migration 020 is re-runnable (cold starts race migrate())
 *   * site.place: validated, audited, newest by occurredAt wins
 *   * a pin is client + address key (F4); a job purge leaves it
 *   * GET /api/places: worst state per pin, handler/cylinder off the map,
 *     archived out, class filter, peer reviewers refused
 *   * POST /api/geocode {siteId}: the server reads the address; off unless
 *     configured; viewers and peer reviewers refused
 *
 * Test data only, own PGlite. No network: the geocoder is a fake.
 */

import { randomUUID } from 'crypto';
import { readFileSync } from 'fs';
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
const mk = async (role) => (await db.query(
  `INSERT INTO app_user (full_name, occupation, email, role) VALUES ($1,'Test',$2,$3) RETURNING id`,
  [`Places ${role}`, `places.${role}.${randomUUID().slice(0, 6)}@test.example`, role])).rows[0].id;
const peer = await mk('peer_reviewer');
const viewer = await mk('viewer');
const reviewer = await mk('reviewer');
const BRYAN = 1;

const lookups = [];
const fakeGeocoder = async (address) => {
  lookups.push(address);
  if (/nowhere/i.test(address)) return [];
  return [{ lat: -36.85, lon: 174.76, region: 'Auckland', label: `${address}, Auckland` }];
};
const app = buildApp(db, { geocoder: fakeGeocoder });
const api = request(app);
const as = (userId) => ({ 'x-device-id': `ipad-pl-${userId}`, 'x-user-id': String(userId) });
const ev = (type, payload, occurredAt = new Date().toISOString()) => ({ id: randomUUID(), type, payload, occurredAt });
const syncAs = (userId, events) => api.post('/api/sync').set(as(userId)).send({ deviceId: `ipad-pl-${userId}`, events });
const place = (siteId, extra = {}, userId = BRYAN, occurredAt) =>
  syncAs(userId, [ev('site.place', { siteId, lat: -36.9, lon: 174.8, region: 'Auckland', source: 'lookup', ...extra }, occurredAt)]);
const places = async (q = '', userId = BRYAN) => {
  const r = await api.get(`/api/places${q}`).set(as(userId));
  expect(r.status === 200, `places ${r.status} ${r.text}`);
  return r.body;
};
const tag = randomUUID().slice(0, 6);

async function newJob(name, { address = `1 Map Road ${tag}`, location = 'Store', classKey = 'class_6_8', clientId, scopeChoices } = {}) {
  const r = await api.post('/api/jobs').set(as(BRYAN)).send({
    client: clientId ? { id: clientId, legalName: name } : { legalName: name },
    site: { address }, location: { name: location }, classKey, ...(scopeChoices ? { scopeChoices } : {}),
  });
  expect(r.status === 201, `job ${r.status} ${r.text}`);
  const j = await api.get(`/api/jobs/${r.body.jobId}`).set(as(BRYAN));
  return { ...r.body, siteId: j.body.location.siteId, job: j.body };
}
const pinFor = (body, clientId) => body.places.filter((p) => p.clientId === clientId);

await step('migration 020 can run twice (two cold starts racing)', async () => {
  const sql = readFileSync(new URL('../../../packages/db/migrations/020_site_place.sql', import.meta.url), 'utf8');
  await db.exec(sql);
  await db.exec(sql);
  const r = await db.query(`SELECT count(*)::int AS n FROM schema_migration WHERE name = '020_site_place.sql'`);
  expect(r.rows[0].n === 1, `recorded ${r.rows[0].n} times`);
});

let a;
await step('the job page carries its siteId and no placement yet', async () => {
  a = await newJob(`Map Alpha ${tag} Limited`);
  expect(Number(a.siteId) > 0, `siteId ${a.siteId}`);
  expect(a.job.location.place === null, `place ${JSON.stringify(a.job.location.place)}`);
});

await step('an unplaced site is listed as not placed, with a siteId to place', async () => {
  const p = pinFor(await places(), a.clientId);
  expect(p.length === 1 && p[0].place === null && Number(p[0].siteId) === Number(a.siteId), JSON.stringify(p));
  expect(p[0].state === 'in_progress', `state ${p[0].state}`);
});

await step('site.place rejects bad input with a reason, never a 500', async () => {
  const cases = [
    [{ siteId: 'x' }, /siteId/],
    [{ siteId: 999999999 }, /not found/],
    [{ lat: '-36' }, /lat/],
    [{ lat: -10 }, /lat/],
    [{ lon: 150 }, /lon/],
    [{ lon: Number.NaN }, /lon/],
    [{ region: 'Atlantis' }, /region/],
    [{ source: 'guess' }, /source/],
  ];
  for (const [over, re] of cases) {
    const r = await place(a.siteId, over);
    expect(r.status === 200, `${JSON.stringify(over)}: status ${r.status} ${r.text}`);
    expect(r.body.rejected.length === 1 && re.test(r.body.rejected[0].reason), `${JSON.stringify(over)}: ${JSON.stringify(r.body)}`);
  }
});

await step('placing it: the pin has a position, region and source; the job page shows it', async () => {
  const r = await place(a.siteId);
  expect(r.body.applied.length === 1, JSON.stringify(r.body));
  const p = pinFor(await places(), a.clientId)[0];
  expect(p.place && p.place.lat === -36.9 && p.place.lon === 174.8 && p.place.region === 'Auckland' && p.place.source === 'lookup', JSON.stringify(p));
  const j = await api.get(`/api/jobs/${a.jobId}`).set(as(BRYAN));
  expect(j.body.location.place?.region === 'Auckland', JSON.stringify(j.body.location));
  const audit = await db.query(`SELECT count(*)::int AS n FROM sync_event WHERE type = 'site.place' AND outcome = 'applied'`);
  expect(audit.rows[0].n >= 1, 'audited');
});

await step('Chatham Islands: longitude past 180 and its own region', async () => {
  const c = await newJob(`Map Chatham ${tag} Limited`, { address: `Waitangi Wharf ${tag}` });
  const r = await place(c.siteId, { lat: -43.95, lon: -176.56, region: 'Chatham Islands', source: 'hand' });
  expect(r.body.applied.length === 1, JSON.stringify(r.body));
  const r2 = await place(c.siteId, { region: null, source: 'hand' });
  expect(r2.body.applied.length === 1, `region may be unknown: ${JSON.stringify(r2.body)}`);
});

await step('a renewal at the same address (different case and spaces) shares the pin; another client does not', async () => {
  const again = await newJob(`Map Alpha ${tag} Limited`, { clientId: a.clientId, address: `  1 MAP ROAD ${tag.toUpperCase()} `, location: 'Store' });
  const other = await newJob(`Map Other ${tag} Limited`);
  const body = await places();
  const mine = pinFor(body, a.clientId);
  expect(mine.length === 1 && mine[0].place?.lat === -36.9, `alpha pins ${JSON.stringify(mine)}`);
  expect(mine[0].jobs.length === 2, `alpha jobs ${mine[0].jobs.length}`);
  const theirs = pinFor(body, other.clientId);
  expect(theirs.length === 1 && theirs[0].place === null, `other client must not inherit the pin: ${JSON.stringify(theirs)}`);
  a.again = again;
});

await step('an older placement synced late does not overwrite a newer correction', async () => {
  await place(a.siteId, { lat: -36.95, source: 'adjusted' }, BRYAN, new Date().toISOString());
  const old = await place(a.siteId, { lat: -37.5 }, BRYAN, new Date(Date.now() - 3 * 86400e3).toISOString());
  expect(old.body.applied.length === 1 && old.body.applied[0].result?.placed === false, JSON.stringify(old.body));
  const p = pinFor(await places(), a.clientId)[0];
  expect(p.place.lat === -36.95 && p.place.source === 'adjusted', JSON.stringify(p.place));
});

await step('purging a mistaken job leaves the pin', async () => {
  const r = await syncAs(BRYAN, [ev('job.purge', { jobId: a.again.jobId })]);
  expect(r.body.applied.length === 1, JSON.stringify(r.body));
  const p = pinFor(await places(), a.clientId);
  expect(p.length === 1 && p[0].place?.lat === -36.95, JSON.stringify(p));
});

await step('a reviewer may place; a viewer and a peer reviewer may not', async () => {
  const b = await newJob(`Map Beta ${tag} Limited`);
  expect((await place(b.siteId, {}, reviewer)).body.applied.length === 1, 'reviewer');
  const v = await place(b.siteId, {}, viewer);
  expect(v.body.rejected?.length === 1 || v.status === 403, `viewer ${v.status} ${v.text}`);
  const pr = await place(b.siteId, {}, peer);
  expect(pr.body.rejected?.length === 1 || pr.status === 403, `peer ${pr.status} ${pr.text}`);
});

await step('an archived client cannot be placed and is off the map', async () => {
  const z = await newJob(`Map Zulu ${tag} Limited`);
  await syncAs(BRYAN, [ev('client.archive', { clientId: z.clientId })]);
  const r = await place(z.siteId);
  expect(r.body.rejected.length === 1 && /archived/.test(r.body.rejected[0].reason), JSON.stringify(r.body));
  expect(pinFor(await places(), z.clientId).length === 0, 'archived client on the map');
});

await step('handler and cylinder jobs stay off the map; the class filter applies', async () => {
  const h = await newJob(`Map Handler ${tag} Limited`, { classKey: 'handler_6' });
  expect(pinFor(await places(), h.clientId).length === 0, 'handler on the map');
  const g = await newJob(`Map Gas ${tag} Limited`, { classKey: 'class_2_3', scopeChoices: ['2_1_1_gases'] });
  expect(pinFor(await places('?class=class_6_8'), g.clientId).length === 0, 'class filter');
  expect(pinFor(await places('?class=class_2_3'), g.clientId).length === 1, 'class 2/3 pin');
  const bad = await api.get('/api/places?class=nope').set(as(BRYAN));
  expect(bad.status === 400, `unknown class ${bad.status}`);
});

await step('peer reviewers are refused the map', async () => {
  const r = await api.get('/api/places').set(as(peer));
  expect(r.status === 403, `peer ${r.status}`);
});

await step('geocode: the server looks up the site address, never the client name', async () => {
  lookups.length = 0;
  const r = await api.post('/api/geocode').set(as(BRYAN)).send({ siteId: a.siteId });
  expect(r.status === 200 && r.body.enabled === true, `${r.status} ${r.text}`);
  expect(r.body.candidates.length === 1 && r.body.candidates[0].region === 'Auckland', JSON.stringify(r.body));
  expect(lookups.length === 1 && lookups[0].includes(`1 Map Road ${tag}`) && !lookups[0].includes('Alpha'), JSON.stringify(lookups));
  const none = await newJob(`Map Nowhere ${tag} Limited`, { address: `Nowhere Lane ${tag}` });
  const r2 = await api.post('/api/geocode').set(as(BRYAN)).send({ siteId: none.siteId });
  expect(r2.status === 200 && r2.body.candidates.length === 0, JSON.stringify(r2.body));
});

await step('geocode: bad siteId 400, unknown 404; viewers and peer reviewers 403', async () => {
  expect((await api.post('/api/geocode').set(as(BRYAN)).send({ siteId: 'x' })).status === 400, 'bad id');
  expect((await api.post('/api/geocode').set(as(BRYAN)).send({ siteId: 999999999 })).status === 404, 'unknown');
  expect((await api.post('/api/geocode').set(as(viewer)).send({ siteId: a.siteId })).status === 403, 'viewer');
  expect((await api.post('/api/geocode').set(as(peer)).send({ siteId: a.siteId })).status === 403, 'peer');
});

await step('geocode is off unless configured: no lookup, placing is by hand', async () => {
  const off = request(buildApp(db, { geocoder: null }));
  const r = await off.post('/api/geocode').set(as(BRYAN)).send({ siteId: a.siteId });
  expect(r.status === 200 && r.body.enabled === false && r.body.candidates.length === 0, JSON.stringify(r.body));
});

await step('states: refused or overdue is red, renewal due amber, in progress blue, in force green', async () => {
  // Driven straight into the tables: the state rules, not the issuing flow, are under test here.
  const mkState = async (name, sql) => {
    const j = await newJob(`Map ${name} ${tag} Limited`, { address: `${name} Street ${tag}` });
    await sql(j);
    return pinFor(await places(), j.clientId)[0].state;
  };
  // Guards (stage machine, issuance checks) are triggers: bypassed here only, on this test's own PGlite.
  const raw = async (sql, params) => {
    await db.query(`SET session_replication_role = replica`);
    try { return await db.query(sql, params); } finally { await db.query(`SET session_replication_role = origin`); }
  };
  const cert = (j, decision, expiry) => raw(
    `INSERT INTO certificate (job_id, certificate_number, decision, issue_date, in_force_date, expiry_date, issued_to, applies_to, certifier_id, requirements_not_met)
     VALUES ($1, $2, $3::certificate_decision, current_date - 10, current_date - 10, $4, 'Site manager', 'Store', 1, CASE WHEN $3::text = 'refused' THEN ARRAY['Signage'] ELSE '{}' END)`,
    [j.jobId, `TST100250-2026-M${j.jobId}`, decision, expiry]);
  const stage = (j, s) => raw(`UPDATE job SET stage = $2 WHERE id = $1`, [j.jobId, s]);
  const green = await mkState('Green', async (j) => { await stage(j, 'monitoring'); await cert(j, 'granted', '2099-01-01'); });
  const amber = await mkState('Amber', async (j) => { await stage(j, 'monitoring'); await cert(j, 'granted', new Date(Date.now() + 30 * 86400e3).toISOString().slice(0, 10)); });
  const red = await mkState('Red', async (j) => { await stage(j, 'monitoring'); await cert(j, 'refused', null); });
  expect(green === 'in_force' && amber === 'renewal_due' && red === 'attention', `green ${green}, amber ${amber}, red ${red}`);

  // Adviser round 4, 7: the rest of the state rules.
  const day = (n) => new Date(Date.now() + n * 86400e3).toISOString().slice(0, 10);
  const lapsed = await mkState('Lapsed', async (j) => { await stage(j, 'monitoring'); await cert(j, 'granted', day(-5)); });
  expect(lapsed === 'renewal_due', `lapsed ${lapsed}`);
  const overdue = await mkState('Overdue', async (j) => {
    const i = await raw(`INSERT INTO inspection (job_id, hs_location_id, certifier_id, inspected_at, equipment_used)
                         VALUES ($1, $2, 1, now(), 'iPad') RETURNING id`, [j.jobId, j.hsLocationId]);
    const f = await raw(`INSERT INTO finding (inspection_id, item_id, status, failure_reason)
                         VALUES ($1, (SELECT id FROM checksheet_item LIMIT 1), 'non_compliant', 'no signage') RETURNING id`, [i.rows[0].id]);
    await raw(`INSERT INTO corrective_action (finding_id, severity, description, due_date) VALUES ($1, 'minor', 'Fit signage', current_date - 3)`, [f.rows[0].id]);
  });
  expect(overdue === 'attention', `overdue ${overdue}`);
  const closedRefusal = await mkState('Closed refusal', async (j) => { await stage(j, 'closed'); await cert(j, 'refused', null); });
  expect(closedRefusal !== 'attention', `a closed refused job is history: ${closedRefusal}`);

  // Due, with the renewal already under way at the same place: in hand, so blue.
  const due = await newJob(`Map Due ${tag} Limited`, { address: `Due Street ${tag}` });
  await stage(due, 'monitoring');
  await cert(due, 'granted', day(30));
  await newJob(`Map Due ${tag} Limited`, { clientId: due.clientId, address: `Due Street ${tag}` });
  const dp = pinFor(await places(), due.clientId);
  expect(dp.length === 1 && dp[0].state === 'in_progress', `renewal under way: ${JSON.stringify(dp.map((x) => x.state))}`);

  // A refusal followed by a granted certificate at the same place: superseded, not red.
  const sup = await newJob(`Map Super ${tag} Limited`, { address: `Super Street ${tag}` });
  await stage(sup, 'monitoring');
  await raw(`INSERT INTO certificate (job_id, certificate_number, decision, issue_date, in_force_date, issued_to, applies_to, certifier_id, requirements_not_met)
             VALUES ($1, $2, 'refused', current_date - 40, current_date - 40, 'Site manager', 'Store', 1, ARRAY['Signage'])`, [sup.jobId, `TST100250-2026-R${sup.jobId}`]);
  const sup2 = await newJob(`Map Super ${tag} Limited`, { clientId: sup.clientId, address: `Super Street ${tag}` });
  await stage(sup2, 'monitoring');
  await cert(sup2, 'granted', '2099-01-01');
  const sp = pinFor(await places(), sup.clientId)[0];
  expect(sp.state === 'in_force', `superseded refusal: ${sp.state}`);

  // Two locations at one address: the pin takes the worst.
  const two = await newJob(`Map Two ${tag} Limited`, { address: `Two Street ${tag}`, location: 'Store A' });
  await stage(two, 'monitoring');
  await cert(two, 'granted', '2099-01-01');
  const twoB = await newJob(`Map Two ${tag} Limited`, { clientId: two.clientId, address: `Two Street ${tag}`, location: 'Store B' });
  await stage(twoB, 'monitoring');
  await cert(twoB, 'refused', null);
  const tp = pinFor(await places(), two.clientId)[0];
  expect(tp.state === 'attention' && tp.locations.length === 2, `worst of two: ${JSON.stringify(tp)}`);
  const b = tp.locations.find((l) => l.name === 'Store B');
  expect(b.jobId === twoB.jobId, 'Open job opens the job carrying the state');
});

await step('each job carries the flags the Overview figures count: inForce, renewalDue, openNc', async () => {
  const raw = async (sql, params) => {
    await db.query(`SET session_replication_role = replica`);
    try { return await db.query(sql, params); } finally { await db.query(`SET session_replication_role = origin`); }
  };
  const flagsOf = async (j) => pinFor(await places(), j.clientId)[0].jobs.find((x) => x.jobId === j.jobId);
  const fresh = await newJob(`Map Flags New ${tag} Limited`, { address: `Flag Road ${tag}` });
  const f0 = await flagsOf(fresh);
  expect(f0.inForce === false && f0.renewalDue === false && f0.openNc === false, JSON.stringify(f0));

  const nc = await newJob(`Map Flags NC ${tag} Limited`, { address: `NC Road ${tag}` });
  const i = await raw(`INSERT INTO inspection (job_id, hs_location_id, certifier_id, inspected_at, equipment_used)
                       VALUES ($1, $2, 1, now(), 'iPad') RETURNING id`, [nc.jobId, nc.hsLocationId]);
  await raw(`INSERT INTO finding (inspection_id, item_id, status, failure_reason)
             VALUES ($1, (SELECT id FROM checksheet_item LIMIT 1), 'non_compliant', 'no signage')`, [i.rows[0].id]);
  expect((await flagsOf(nc)).openNc === true, 'open non-compliance');

  const due = await newJob(`Map Flags Due ${tag} Limited`, { address: `Due Road ${tag}` });
  await raw(`UPDATE job SET stage = 'monitoring' WHERE id = $1`, [due.jobId]);
  await raw(`INSERT INTO certificate (job_id, certificate_number, decision, issue_date, in_force_date, expiry_date, issued_to, applies_to, certifier_id)
             VALUES ($1, $2, 'granted', current_date - 300, current_date - 300, current_date + 40, 'Site manager', 'Store', 1)`, [due.jobId, `TST100250-2026-F${due.jobId}`]);
  const fd = await flagsOf(due);
  expect(fd.inForce === true && fd.renewalDue === true && fd.openNc === false, JSON.stringify(fd));
});

await step('an address with a trailing newline places and shows (one key, computed in SQL)', async () => {
  const n = await newJob(`Map Newline ${tag} Limited`, { address: `7 Tab Road ${tag}\n` });
  const r = await place(n.siteId);
  expect(r.body.applied[0]?.result?.placed === true, JSON.stringify(r.body));
  const p = pinFor(await places(), n.clientId)[0];
  expect(p.place?.lat === -36.9, `pin ${JSON.stringify(p)}`);
  const j = await api.get(`/api/jobs/${n.jobId}`).set(as(BRYAN));
  expect(j.body.location.place?.lat === -36.9, 'job page');
});

await step('a device clock running ahead cannot lock the pin', async () => {
  const c = await newJob(`Map Clock ${tag} Limited`, { address: `Clock Road ${tag}` });
  await place(c.siteId, {}, BRYAN, new Date(Date.now() + 30 * 86400e3).toISOString());
  const r = await place(c.siteId, { lat: -37.2, source: 'adjusted' });
  expect(r.body.applied[0]?.result?.placed === true, JSON.stringify(r.body));
  expect(pinFor(await places(), c.clientId)[0].place.lat === -37.2, 'correction kept');
});

await step('geocode: a provider failure says failed, not "not found"', async () => {
  const broken = request(buildApp(db, { geocoder: async () => { throw new Error('down'); } }));
  const r = await broken.post('/api/geocode').set(as(BRYAN)).send({ siteId: a.siteId });
  expect(r.status === 200 && r.body.failed === true && r.body.candidates.length === 0, JSON.stringify(r.body));
});

await step('nominatimGeocoder: only the address goes out, NZ only, regions named, failures thrown, cached', async () => {
  const { nominatimGeocoder } = await import('../src/places.mjs');
  expect(nominatimGeocoder({ userAgent: '' }) === null, 'off without a User-Agent');
  const calls = [];
  const ok = (rows) => async (url, opts) => { calls.push({ url, ua: opts.headers['User-Agent'] }); return { ok: true, json: async () => rows }; };
  const g = nominatimGeocoder({ userAgent: 'Test App (test@example.invalid)', url: 'https://geo.invalid/search', fetchImpl: ok([
    { lat: '-36.85', lon: '174.76', display_name: '1 Queen Street, Auckland', address: { state: 'Auckland' } },
    { lat: '51.5', lon: '-0.1', display_name: 'London', address: { state: 'England' } },
    { lat: '-41.29', lon: '174.78', display_name: 'Wellington', address: { state: 'Wellington Region' } },
  ]) });
  const out = await g('1 Queen Street');
  expect(out.length === 2 && out[0].region === 'Auckland' && out[1].region === 'Wellington', JSON.stringify(out));
  const u = new URL(calls[0].url);
  expect(u.searchParams.get('q') === '1 Queen Street' && u.searchParams.get('countrycodes') === 'nz' && calls[0].ua.startsWith('Test App'), calls[0].url);
  await g(' 1 QUEEN STREET ');
  expect(calls.length === 1, 'cached by address key');
  const bad = nominatimGeocoder({ userAgent: 'x', fetchImpl: async () => ({ ok: false, status: 403 }) });
  let threw = false;
  try { await bad('2 Somewhere'); } catch { threw = true; }
  expect(threw, 'a 403 is a failure, not "not found"');
});

console.log(`\n${pass} passed, ${problems.length} failed`);
if (problems.length) { for (const p of problems) console.log(`  - ${p}`); process.exit(1); }
process.exit(0);
