#!/usr/bin/env node
/**
 * purge.mjs — the guarded hard delete for the 30 October 2026 live cleanup
 * (docs/20261030-live-cleanup/CHANGE_GRAPH.md §6, option B).
 *
 * Everything goes through the app's API (never the database): the read-only
 * purge previews, the job read model, the evidence bytes, and the two sync
 * events client.purge / job.purge, which apply.mjs records by person.
 *
 *   node scripts/purge.mjs snapshot --api URL --clients 3,4 --jobs 23 --out DIR
 *   node scripts/purge.mjs archive  --api URL --clients 3,4 --expect 3="Demo Limited" ...   (client.archive, same name checks)
 *   node scripts/purge.mjs plan     --api URL --clients 3,4 --expect 3="Demo Limited" --expect 4="Demo Two Limited"
 *   node scripts/purge.mjs execute  --api URL --clients 3,4 --expect ... --jobs 23 --expect-job 23="Fluidex|Wash plant|class_6_8" --out DIR --execute
 *   node scripts/purge.mjs verify   --api URL --out DIR
 *
 * Auth: --token <bearer>, or --email <sign-in email> with PURGE_PASSCODE in
 * the environment (the script signs in as that person; the events carry them).
 *
 * Guards, in order:
 *   1. Any --api whose host is not localhost needs PURGE_CONFIRM=<today, YYYY-MM-DD>
 *      in the environment, for every subcommand, reads included.
 *   2. Every id in --clients needs an --expect id="exact legal name"; every id in
 *      --jobs needs an --expect-job id="client|location|classKey". A mismatch
 *      refuses the whole run. Never a name pattern: ids and exact names only.
 *   3. plan is the default; execute needs the --execute flag, a snapshot in --out
 *      taken from the same api for every id, and a clean plan.
 *   4. One POST /api/sync per client and per job (one transaction each); the
 *      first rejection stops the run. Results go to <out>/results.json.
 *   5. verify re-reads: previews must be gone, the board must not list them,
 *      and the counts the server reported must equal the snapshot's.
 */
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'fs';
import { join } from 'path';
import { randomUUID } from 'crypto';

const [, , cmd, ...rest] = process.argv;
const args = { expect: {}, expectJob: {}, clients: [], jobs: [], out: 'purge-snapshot', execute: false };
for (let i = 0; i < rest.length; i++) {
  const a = rest[i];
  const next = () => rest[++i];
  if (a === '--api') args.api = next();
  else if (a === '--token') args.token = next();
  else if (a === '--email') args.email = next();
  else if (a === '--out') args.out = next();
  else if (a === '--execute') args.execute = true;
  else if (a === '--clients') args.clients = ids(next());
  else if (a === '--jobs') args.jobs = ids(next());
  else if (a === '--expect') { const [id, name] = pair(next()); args.expect[id] = name; }
  else if (a === '--expect-job') { const [id, spec] = pair(next()); args.expectJob[id] = spec; }
  else fail(`unknown argument ${a}`);
}

function ids(s) {
  return String(s ?? '').split(',').map((x) => x.trim()).filter(Boolean).map((x) => {
    if (!/^[1-9][0-9]{0,17}$/.test(x)) fail(`not an id: ${x}`);
    return Number(x);
  });
}
function pair(s) {
  const m = /^([1-9][0-9]{0,17})=(.+)$/.exec(String(s ?? ''));
  if (!m) fail(`expected id="name", got ${s}`);
  return [Number(m[1]), m[2].replace(/^"(.*)"$/, '$1')];
}
// No process.exit() after a fetch: on Windows/Node 24 it trips a libuv assertion while a
// socket is still closing. Set the exit code and unwind instead.
class Exit extends Error {}
function fail(msg, code = 2) { console.error(`purge: ${msg}`); process.exitCode = code; throw new Exit(msg); }
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

if (!['snapshot', 'archive', 'plan', 'execute', 'verify'].includes(cmd)) fail('usage: purge.mjs <snapshot|archive|plan|execute|verify> --api URL ...');
if (!args.api) fail('--api is required');
let apiUrl;
try { apiUrl = new URL(args.api); } catch { fail(`--api is not a URL: ${args.api}`); }
const LOCAL = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);
if (!LOCAL.has(apiUrl.hostname)) {
  if (process.env.PURGE_CONFIRM !== today()) {
    fail(`${apiUrl.hostname} is not localhost: set PURGE_CONFIRM=${today()} in the environment to run ${cmd} against it`);
  }
}

// ── API ──
let token = args.token ?? process.env.PURGE_TOKEN ?? null;
const base = apiUrl.toString().replace(/\/$/, '');
async function call(method, path, body) {
  const r = await fetch(base + path, {
    method,
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body == null ? undefined : JSON.stringify(body),
  });
  const text = await r.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* not json */ }
  return { status: r.status, json, text };
}
async function signIn() {
  if (token) return;
  if (!args.email) fail('--token, or --email with PURGE_PASSCODE in the environment');
  const pass = process.env.PURGE_PASSCODE;
  if (!pass) fail('PURGE_PASSCODE is not set');
  const r = await call('POST', '/api/auth/login', { email: args.email, passcode: pass, deviceId: 'purge-script' });
  if (r.status !== 200) fail(`sign-in failed: ${r.status} ${r.text}`);
  token = r.json.token;
  console.log(`signed in as ${r.json.user?.fullName ?? args.email} (${r.json.user?.role ?? '?'})`);
}
const preview = async (kind, id) => {
  const r = await call('GET', `/api/${kind === 'client' ? 'clients' : 'jobs'}/${id}/purge-preview`);
  if (r.status === 404) return null;
  if (r.status !== 200) fail(`${kind} ${id} preview: ${r.status} ${r.text}`);
  return r.json;
};

// ── plan: previews, exact-name checks, blockers ──
async function plan({ quiet = false } = {}) {
  let ok = true;
  const say = (...x) => { if (!quiet) console.log(...x); };
  const out = { clients: {}, jobs: {} };
  if (!args.clients.length && !args.jobs.length) fail('nothing to plan: give --clients and/or --jobs');
  for (const id of args.clients) {
    const p = await preview('client', id);
    const expect = args.expect[id];
    const problems = [];
    if (!p) problems.push('no such client');
    if (expect === undefined) problems.push('no --expect for this id');
    else if (p && p.legalName !== expect) problems.push(`name is "${p.legalName}", expected "${expect}"`);
    if (p && !p.archived) problems.push('not archived');
    if (p) for (const b of p.blockers) problems.push(`${b.clause ? b.clause + ': ' : ''}${b.reason}`);
    if (problems.length) ok = false;
    out.clients[id] = { preview: p, problems };
    const c = p?.counts ?? {};
    say(`client ${id} ${p ? `"${p.legalName}"` : '(missing)'}: jobs ${c.jobs ?? '-'}, findings ${c.findings ?? '-'}, evidence ${c.evidence ?? '-'}, certificates ${c.certificates ?? '-'}, archived ${p?.archived ?? '-'}${problems.length ? `\n    REFUSED: ${problems.join('; ')}` : '  ok'}`);
  }
  for (const id of args.jobs) {
    const p = await preview('job', id);
    const expect = args.expectJob[id];
    const problems = [];
    if (!p) problems.push('no such job');
    if (expect === undefined) problems.push('no --expect-job for this id');
    else if (p) {
      const [client, location, classKey] = expect.split('|');
      const actual = [p.legalName, p.location, p.classKey ?? ''].join('|');
      if (p.legalName !== client || p.location !== location || (classKey ?? '') !== (p.classKey ?? '')) problems.push(`job is "${actual}", expected "${expect}"`);
    }
    if (p) for (const b of p.blockers) problems.push(`${b.clause ? b.clause + ': ' : ''}${b.reason}`);
    if (problems.length) ok = false;
    out.jobs[id] = { preview: p, problems };
    const c = p?.counts ?? {};
    say(`job ${id} ${p ? `"${p.legalName} / ${p.location} / ${p.classKey}" (${p.stage})` : '(missing)'}: findings ${c.findings ?? '-'}, evidence ${c.evidence ?? '-'}${problems.length ? `\n    REFUSED: ${problems.join('; ')}` : '  ok'}`);
  }
  say(ok ? '\nplan: clean' : '\nplan: REFUSED (see above); nothing was sent');
  return { ok, out };
}

// ── archive: one client.archive per id, after the same exact-name check (Phase 3b) ──
async function archiveClients() {
  if (!args.clients.length) fail('nothing to archive: give --clients');
  const events = [];
  for (const id of args.clients) {
    const p = await preview('client', id);
    if (!p) fail(`client ${id}: no such client`);
    if (args.expect[id] === undefined) fail(`client ${id}: no --expect for this id`);
    if (p.legalName !== args.expect[id]) fail(`client ${id}: name is "${p.legalName}", expected "${args.expect[id]}"`);
    if (p.archived) { console.log(`client ${id} "${p.legalName}": already archived`); continue; }
    events.push({ id: randomUUID(), type: 'client.archive', payload: { clientId: id, archived: true }, occurredAt: new Date().toISOString() });
  }
  if (!events.length) { console.log('archive: nothing to do'); return; }
  if (!args.execute) { console.log(`archive: ${events.length} client(s) would be archived (add --execute)`); return; }
  const r = await call('POST', '/api/sync', { deviceId: 'purge-script', events });
  if (r.status !== 200) fail(`archive: ${r.status} ${r.text}`);
  for (const ev of events) {
    const ok = r.json.applied?.some((a) => a.id === ev.id);
    const rej = r.json.rejected?.find((a) => a.id === ev.id);
    console.log(`client ${ev.payload.clientId}: ${ok ? 'archived' : 'REJECTED ' + (rej ? `${rej.clause ?? ''} ${rej.reason}` : 'no answer')}`);
    if (!ok) process.exitCode = 3;
  }
}

// ── snapshot: the read model of every affected job, and every evidence file ──
async function snapshot() {
  if (!args.clients.length && !args.jobs.length) fail('nothing to snapshot: give --clients and/or --jobs');
  mkdirSync(join(args.out, 'evidence'), { recursive: true });
  const snap = { takenAt: new Date().toISOString(), api: base, clients: {}, jobs: {}, evidenceFiles: [] };
  const jobJson = async (id) => {
    const r = await call('GET', `/api/jobs/${id}`);
    if (r.status !== 200) fail(`job ${id}: ${r.status} ${r.text}`);
    for (const e of r.json.evidence ?? []) {
      const key = String(e.storage_key).replace(/^evidence\//, '');
      const file = join(args.out, 'evidence', key);
      if (existsSync(file)) continue;
      const b = await fetch(`${base}/api/evidence/${key}`, { headers: { authorization: `Bearer ${token}` } });
      if (b.status !== 200) { console.warn(`  evidence ${key}: ${b.status} (not saved)`); continue; }
      writeFileSync(file, Buffer.from(await b.arrayBuffer()));
      snap.evidenceFiles.push(key);
    }
    return r.json;
  };
  for (const id of args.clients) {
    const p = await preview('client', id);
    if (!p) fail(`client ${id}: no such client`);
    snap.clients[id] = { preview: p, jobs: {} };
    for (const j of p.jobs) snap.clients[id].jobs[j.jobId] = await jobJson(j.jobId);
    console.log(`client ${id} "${p.legalName}": ${p.jobs.length} job(s) saved`);
  }
  for (const id of args.jobs) {
    const p = await preview('job', id);
    if (!p) fail(`job ${id}: no such job`);
    snap.jobs[id] = { preview: p, job: await jobJson(id) };
    console.log(`job ${id} "${p.legalName} / ${p.location}": saved`);
  }
  const board = await call('GET', '/api/jobs');
  const archived = await call('GET', '/api/jobs?archived=1');
  snap.board = { active: board.json, archived: archived.json };
  writeFileSync(join(args.out, 'snapshot.json'), JSON.stringify(snap, null, 2));
  console.log(`snapshot: ${join(args.out, 'snapshot.json')} (${snap.evidenceFiles.length} evidence file(s))`);
}

// ── execute: one event per client, one per job, each its own POST ──
async function execute() {
  if (!args.execute) fail('execute needs the --execute flag (plan is the default)');
  const snapPath = join(args.out, 'snapshot.json');
  if (!existsSync(snapPath)) fail(`no snapshot at ${snapPath}: run snapshot first`);
  const snap = JSON.parse(readFileSync(snapPath, 'utf8'));
  if (snap.api !== base) fail(`snapshot was taken from ${snap.api}, not ${base}`);
  for (const id of args.clients) if (!snap.clients[id]) fail(`client ${id} is not in the snapshot`);
  for (const id of args.jobs) if (!snap.jobs[id]) fail(`job ${id} is not in the snapshot`);
  const p = await plan();
  if (!p.ok) fail('plan is not clean; nothing sent', 3);
  const results = { startedAt: new Date().toISOString(), api: base, clients: {}, jobs: {} };
  const send = async (type, payload) => {
    const ev = { id: randomUUID(), type, payload, occurredAt: new Date().toISOString() };
    const r = await call('POST', '/api/sync', { deviceId: 'purge-script', events: [ev] });
    if (r.status !== 200) return { ok: false, error: `${r.status} ${r.text}` };
    const applied = r.json.applied?.find((a) => a.id === ev.id);
    const rejected = r.json.rejected?.find((a) => a.id === ev.id);
    return applied ? { ok: true, result: applied.result, eventId: ev.id } : { ok: false, error: rejected ? `${rejected.clause ?? ''} ${rejected.reason}`.trim() : 'no answer', eventId: ev.id };
  };
  try {
    for (const id of args.clients) {
      const r = await send('client.purge', { clientId: id });
      results.clients[id] = r;
      if (!r.ok) { console.error(`client ${id}: REJECTED ${r.error}; stopping`); break; }
      console.log(`client ${id} "${r.result.legalName}": deleted ${r.result.jobs.length} job(s), ${r.result.counts.evidence} evidence row(s), ${r.result.counts.certificates} certificate(s); objects removed ${r.result.blobsRemoved}, kept ${r.result.blobsKept}`);
    }
    const stopped = Object.values(results.clients).some((r) => !r.ok);
    if (!stopped) {
      for (const id of args.jobs) {
        const r = await send('job.purge', { jobId: id });
        results.jobs[id] = r;
        if (!r.ok) { console.error(`job ${id}: REJECTED ${r.error}; stopping`); break; }
        console.log(`job ${id} "${r.result.legalName} / ${r.result.location}": deleted ${r.result.counts.findings} finding(s), ${r.result.counts.evidence} evidence row(s); location removed ${r.result.locationRemoved}; objects removed ${r.result.blobsRemoved}, kept ${r.result.blobsKept}`);
      }
    }
  } finally {
    results.finishedAt = new Date().toISOString();
    writeFileSync(join(args.out, 'results.json'), JSON.stringify(results, null, 2));
    console.log(`results: ${join(args.out, 'results.json')}`);
  }
  const bad = [...Object.values(results.clients), ...Object.values(results.jobs)].filter((r) => !r.ok);
  if (bad.length) process.exitCode = 3;
}

// ── verify: gone from previews and the board; counts match the snapshot ──
async function verify() {
  const snapPath = join(args.out, 'snapshot.json');
  const resPath = join(args.out, 'results.json');
  if (!existsSync(snapPath) || !existsSync(resPath)) fail(`need ${snapPath} and ${resPath}`);
  const snap = JSON.parse(readFileSync(snapPath, 'utf8'));
  const results = JSON.parse(readFileSync(resPath, 'utf8'));
  let ok = true;
  const check = (cond, msg) => { console.log(`  ${cond ? 'ok  ' : 'FAIL'} ${msg}`); if (!cond) ok = false; };
  const board = await call('GET', '/api/jobs');
  const archived = await call('GET', '/api/jobs?archived=1');
  const rows = [...(board.json ?? []), ...(archived.json ?? [])];
  for (const [id, r] of Object.entries(results.clients)) {
    if (!r.ok) { check(false, `client ${id}: was rejected (${r.error})`); continue; }
    check((await preview('client', id)) === null, `client ${id}: preview is gone`);
    check(!rows.some((x) => String(x.client_id) === String(id)), `client ${id}: not on the board or the archived list`);
    const s = snap.clients[id]?.preview?.counts ?? {};
    check(r.result.jobs.length === s.jobs && r.result.counts.evidence === s.evidence && r.result.counts.certificates === s.certificates,
      `client ${id}: server deleted jobs ${r.result.jobs.length}/${s.jobs}, evidence ${r.result.counts.evidence}/${s.evidence}, certificates ${r.result.counts.certificates}/${s.certificates} (snapshot)`);
  }
  for (const [id, r] of Object.entries(results.jobs)) {
    if (!r.ok) { check(false, `job ${id}: was rejected (${r.error})`); continue; }
    check((await preview('job', id)) === null, `job ${id}: preview is gone`);
    check(!rows.some((x) => String(x.id) === String(id)), `job ${id}: not on the board`);
    const s = snap.jobs[id]?.preview?.counts ?? {};
    check(r.result.counts.findings === s.findings && r.result.counts.evidence === s.evidence,
      `job ${id}: server deleted findings ${r.result.counts.findings}/${s.findings}, evidence ${r.result.counts.evidence}/${s.evidence} (snapshot)`);
  }
  console.log(ok ? '\nverify: PASS' : '\nverify: FAIL');
  if (!ok) process.exitCode = 4;
}

try {
  await signIn();
  if (cmd === 'snapshot') await snapshot();
  else if (cmd === 'archive') await archiveClients();
  else if (cmd === 'plan') { if (!(await plan()).ok) process.exitCode = 3; }
  else if (cmd === 'execute') await execute();
  else await verify();
} catch (e) {
  if (!(e instanceof Exit)) throw e;
}
