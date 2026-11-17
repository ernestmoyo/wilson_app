#!/usr/bin/env node
/**
 * Tatenda's snags, 17 Nov 2026 (docs/20261117-tatenda-snags/CHANGE_GRAPH.md).
 *
 *   F1/B2  a document link carries no token: ?token= is no longer read; a
 *          signed-in request sets an HttpOnly cookie that opens documents
 *          (GET, document routes) and nothing else
 *   C2/B4  the non-compliance report as a downloadable PDF, in the ZIP too
 *   C3     only a certifier sends a document to the client
 *   C5/B5  evidence carries a name: "Item 7.1 - 1 - Bund wall north.jpg",
 *          the index kept, inherited by a new version, folded to ASCII,
 *          renamable until the certificate issues
 *
 * Own PGlite, own users and job; disk mode for evidence.
 */
import request from 'supertest';
import { randomUUID, createHash } from 'crypto';
import { mkdtempSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { inflateSync } from 'zlib';
import { unzipSync } from 'fflate';

for (const k of ['BLOB_READ_WRITE_TOKEN', 'SPACES_BUCKET', 'DATABASE_URL', 'POSTGRES_URL', 'SMTP_URL']) delete process.env[k];
process.env.EVIDENCE_DIR = mkdtempSync(join(tmpdir(), 'snags-1117-evidence-'));

const { connect, migrate } = await import('../src/db.mjs');
const { buildApp } = await import('../src/app.mjs');
const { hashPasscode } = await import('../src/auth.mjs');
const { evidenceFileNames, versionedFileNames, evidenceLabel } = await import('../src/export/naming.mjs');

let pass = 0;
const problems = [];
async function step(name, fn) {
  try { const msg = await fn(); pass++; console.log(`  ok    ${name}${msg ? `\n        ${msg}` : ''}`); }
  catch (e) { problems.push(`${name}: ${e.message}`); console.log(`  FAIL  ${name}\n        ${e.message}`); }
}
const expect = (cond, msg) => { if (!cond) throw new Error(msg); };
const sha = (b) => createHash('sha256').update(b).digest('hex');
const binary = (res, cb) => { const c = []; res.on('data', (d) => c.push(d)); res.on('end', () => cb(null, Buffer.concat(c))); };

/** The text a PDF draws (as in export.test.mjs). */
function pdfText(buf) {
  const s = buf.toString('latin1');
  const out = [];
  const re = /stream\r?\n/g;
  let m;
  while ((m = re.exec(s))) {
    const start = m.index + m[0].length;
    const end = s.indexOf('endstream', start);
    if (end < 0) break;
    let body = Buffer.from(s.slice(start, end), 'latin1');
    try { body = inflateSync(body); } catch { /* uncompressed */ }
    for (const op of body.toString('latin1').matchAll(/\[((?:<[0-9a-fA-F]*>|[^\]])*)\]\s*TJ|<([0-9a-fA-F]*)>\s*Tj/g)) {
      const hexes = op[1] != null ? [...op[1].matchAll(/<([0-9a-fA-F]*)>/g)].map((h) => h[1]) : [op[2]];
      out.push(hexes.map((h) => Buffer.from(h, 'hex').toString('latin1')).join(''));
    }
    re.lastIndex = end + 9;
  }
  return out.join(' ').replace(/\s+/g, ' ');
}

const db = await connect({ url: null });
await migrate(db);
const certEmail = 'snags.certifier@example.com', reviewerEmail = 'snags.reviewer@example.com';
await db.query(`INSERT INTO app_user (full_name, occupation, email, role, authorisation_number, passcode_hash)
                VALUES ('Snags Test Certifier','Compliance certifier',$1,'certifier','TST100250',$2)`, [certEmail, hashPasscode('cert-pass')]);
await db.query(`INSERT INTO app_user (full_name, occupation, email, role, passcode_hash)
                VALUES ('Snags Test Reviewer','Reviewer',$1,'reviewer',$2)`, [reviewerEmail, hashPasscode('rev-pass')]);
const app = buildApp(db, { requireAuth: true });
const api = request(app);
const loginAs = async (email, passcode) => {
  const r = await api.post('/api/auth/login').send({ email, passcode, deviceId: 'snags-test' });
  if (r.status !== 200) throw new Error(`login ${email}: ${r.status} ${r.text}`);
  return { token: r.body.token, h: { authorization: `Bearer ${r.body.token}` }, setCookie: r.headers['set-cookie'] ?? [] };
};
const cert = await loginAs(certEmail, 'cert-pass');
const reviewer = await loginAs(reviewerEmail, 'rev-pass');
const send = async (who, events) => api.post('/api/sync').set(who.h).send({
  deviceId: 'snags-test',
  events: events.map(([type, payload]) => ({ id: randomUUID(), type, payload, occurredAt: new Date().toISOString() })),
});
const sync = async (events, who = cert) => {
  const r = await send(who, events);
  if (r.status !== 200 || r.body.rejected?.length) throw new Error(`sync: ${r.status} ${JSON.stringify(r.body.rejected ?? r.text)}`);
  return r.body.applied;
};

// ── the subject: one location, one red item with a corrective action, evidence ──
const CLIENT = 'Snags Test Fluidex Limited';
const created = await api.post('/api/jobs/import').set(cert.h).send({
  client: { legalName: CLIENT },
  site: { address: '22-24 Dalgety Drive, Wiri' },
  location: { name: 'DG Shed Corrosives' },
  classKey: 'class_6_8', stage: 'site_inspection',
  inspection: { inspectedAt: '2026-11-10T09:30:00+13:00' },
});
if (created.status !== 201) throw new Error(`import: ${created.status} ${created.text}`);
const { jobId, inspectionId } = created.body;
const GENERAL = 'wks17-general';
const RED_REASON = 'No separation distances shown on the site plan';
await sync([['finding.upsert', { inspectionId, templateCode: GENERAL, sectionOrdinal: 7, itemOrdinal: 1, status: 'non_compliant', failureReason: RED_REASON }]]);
const redFindingId = (await db.query(
  `SELECT f.id FROM finding f JOIN checksheet_item i ON i.id = f.item_id JOIN checksheet_section s ON s.id = i.section_id
   JOIN checksheet_template t ON t.id = s.template_id WHERE f.inspection_id = $1 AND t.code = $2 AND s.ordinal = 7 AND i.ordinal = 1`,
  [inspectionId, GENERAL])).rows[0].id;
await sync([['corrective_action.create', { findingId: redFindingId, severity: 'major', description: 'PCBU to mark separation distances on the plan', dueDate: '2026-12-01' }]]).catch(() => null);

const up = async (buf, mime) => {
  const r = await api.post('/api/evidence/upload').set(cert.h).set('content-type', mime).set('x-sha256', sha(buf)).send(buf);
  if (r.status !== 201) throw new Error(`upload: ${r.status} ${r.text}`);
  return r.body;
};
const jpeg = (tag) => Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.from(`snags ${tag} ${randomUUID()}`), Buffer.from([0xff, 0xd9])]);
const attach = async (buf, extra = {}) => {
  const u = await up(buf, 'image/jpeg');
  const [a] = await sync([['evidence.attach', { jobId, inspectionId, findingId: redFindingId, kind: 'photo', sha256: u.sha256, storageKey: u.storageKey,
    mime: 'image/jpeg', bytes: buf.length, capturedByName: 'Snags Test Certifier', capturedByOccupation: 'Compliance certifier',
    capturedAt: '2026-11-10T10:05:00+13:00', capturedWhere: 'DG shed', ...extra }]]);
  return a.result.evidenceId;
};
const named = await attach(jpeg('named'), { label: 'Bund wall north' });
const unnamed = await attach(jpeg('unnamed'));
const maori = await attach(jpeg('maori'), { label: 'Whāngārei / store: "B"' });

// ── F1 / B2: documents by cookie, never by ?token= ───────────────────────────
const cookieOf = (setCookie) => (setCookie ?? []).find((c) => c.startsWith('assure_doc='));

await step('login sets the document cookie: HttpOnly, SameSite=Strict, Path=/api', async () => {
  const c = cookieOf(cert.setCookie);
  expect(c, `no assure_doc cookie: ${JSON.stringify(cert.setCookie)}`);
  expect(/HttpOnly/i.test(c) && /SameSite=Strict/i.test(c) && /Path=\/api(;|$)/i.test(c), c);
  return c.replace(/=[^;]+/, '=…');
});

await step('a bearer request without the cookie gets it (sessions signed in before this change)', async () => {
  const r = await api.get('/api/jobs').set(cert.h);
  expect(r.status === 200 && cookieOf(r.headers['set-cookie']), `${r.status} ${JSON.stringify(r.headers['set-cookie'])}`);
});

await step('?token= no longer signs anyone in, on a document or the API', async () => {
  const a = await api.get(`/api/jobs/${jobId}/checksheet.pdf?token=${cert.token}`);
  const b = await api.get(`/api/jobs?token=${cert.token}`);
  const c = await api.post(`/api/sync?token=${cert.token}`).send({ deviceId: 'x', events: [] });
  expect(a.status === 401 && b.status === 401 && c.status === 401, `${a.status} ${b.status} ${c.status}`);
});

const docCookie = `assure_doc=${cert.token}`;
await step('the cookie opens every document route (GET)', async () => {
  for (const p of ['checksheet.pdf', 'non-compliance.html', 'non-compliance.pdf', 'bundle.zip']) {
    const r = await api.get(`/api/jobs/${jobId}/${p}`).set('cookie', docCookie);
    expect(r.status === 200, `${p}: ${r.status} ${r.text?.slice(0, 120)}`);
  }
  const c = await api.get(`/api/jobs/${jobId}/certificate.html`).set('cookie', docCookie);
  expect(c.status === 404, `certificate.html (none issued) should be 404 not 401: ${c.status}`);
});

await step('the cookie opens nothing else: not the API, not a write', async () => {
  const a = await api.get('/api/jobs').set('cookie', docCookie);
  const b = await api.get(`/api/jobs/${jobId}`).set('cookie', docCookie);
  const c = await api.post('/api/sync').set('cookie', docCookie).send({ deviceId: 'x', events: [] });
  const d = await api.post(`/api/jobs/${jobId}/bundle`).set('cookie', docCookie);
  expect([a, b, c, d].every((r) => r.status === 401), `${a.status} ${b.status} ${c.status} ${d.status}`);
});

await step('logout clears the cookie and its token stops opening documents', async () => {
  const other = await loginAs(certEmail, 'cert-pass');
  const out = await api.post('/api/auth/logout').set(other.h);
  const cleared = cookieOf(out.headers['set-cookie']);
  expect(cleared && /Max-Age=0|Expires=Thu, 01 Jan 1970/i.test(cleared), `not cleared: ${JSON.stringify(out.headers['set-cookie'])}`);
  const r = await api.get(`/api/jobs/${jobId}/checksheet.pdf`).set('cookie', `assure_doc=${other.token}`);
  expect(r.status === 401, `revoked token still opens a document: ${r.status}`);
});

// ── C2 / B4: the non-compliance report as a PDF ──────────────────────────────
await step('non-compliance.pdf downloads as a named PDF with the reason and the certifier', async () => {
  const r = await api.get(`/api/jobs/${jobId}/non-compliance.pdf`).set(cert.h).buffer(true).parse(binary);
  expect(r.status === 200 && /application\/pdf/.test(r.headers['content-type']), `${r.status} ${r.headers['content-type']}`);
  expect(r.body.subarray(0, 5).toString() === '%PDF-', 'not a PDF');
  const cd = r.headers['content-disposition'] ?? '';
  expect(/^attachment;/.test(cd) && cd.includes('Non-compliance report') && cd.includes(CLIENT) && cd.includes(`job ${jobId}`), cd);
  const t = pdfText(r.body);
  for (const want of ['Non-compliance report', CLIENT, 'DG Shed Corrosives', RED_REASON, 'Snags Test Certifier', 'compliancecertifier@assuresafety.co.nz']) {
    expect(t.includes(want), `PDF lacks "${want}"`);
  }
});

await step('the NCR names each item by section and item (7.1), as the check sheet does, in the HTML and the PDF', async () => {
  const h = await api.get(`/api/jobs/${jobId}/non-compliance.html`).set(cert.h);
  expect(/item 7\.1\b/.test(h.text), 'HTML lacks "item 7.1"');
  const p = await api.get(`/api/jobs/${jobId}/non-compliance.pdf`).set(cert.h).buffer(true).parse(binary);
  expect(pdfText(p.body).includes('item 7.1'), 'PDF lacks "item 7.1"');
});

await step('the ZIP carries the NCR as a PDF beside the HTML', async () => {
  const r = await api.get(`/api/jobs/${jobId}/bundle.zip`).set(cert.h).buffer(true).parse(binary);
  expect(r.status === 200, `${r.status}`);
  const names = Object.keys(unzipSync(new Uint8Array(r.body)));
  expect(names.includes('03 Non-compliance report.pdf') && names.includes('03 Non-compliance report.html'), names.join(', '));
});

// ── C3: only the certifier sends ─────────────────────────────────────────────
await step('a reviewer cannot send the non-compliance report; the certifier can (recorded, not sent without SMTP)', async () => {
  const a = await api.post(`/api/jobs/${jobId}/send`).set(reviewer.h).send({ document: 'non_compliance', to: 'client@example.com' });
  expect(a.status === 403 && a.body.clause === 'Role', `${a.status} ${a.text}`);
  const b = await api.post(`/api/jobs/${jobId}/send`).set(cert.h).send({ document: 'non_compliance', to: 'client@example.com' });
  expect(b.status === 200 && b.body.sent === false, `${b.status} ${b.text}`);
});

// ── C5 / B5: evidence names ──────────────────────────────────────────────────
const fileNames = async () => {
  const r = await api.get(`/api/jobs/${jobId}`).set(cert.h);
  return new Map(r.body.evidence.map((e) => [Number(e.id), e]));
};

await step('pure naming: a label keeps the index, folds to ASCII, never collides', async () => {
  const rows = [
    { id: 1, mime: 'image/jpeg', item_label: '7.1', label: 'Bund wall north' },
    { id: 2, mime: 'image/jpeg', item_label: '7.1' },
    { id: 3, mime: 'image/png', item_label: '7.1', label: 'Whāngārei / store: "B"' },
    { id: 4, mime: 'image/png', item_label: '7.1', label: 'Bund wall north' },
    { id: 5, mime: 'application/pdf', item_label: '7.2', original_name: 'ERP.pdf' },
  ];
  const n = evidenceFileNames(rows);
  expect(n.get(1) === 'Item 7.1 - 1 - Bund wall north.jpg', n.get(1));
  expect(n.get(2) === 'Item 7.1 - 2.jpg', `unlabelled neighbour renumbered: ${n.get(2)}`);
  expect(n.get(3) === 'Item 7.1 - 3 - Whangarei store B.png', n.get(3));
  expect(n.get(4) === 'Item 7.1 - 4 - Bund wall north.png', n.get(4));
  expect(n.get(5) === 'Item 7.2 - 1.pdf', `a PDF's own name must not rename it: ${n.get(5)}`);
  expect(evidenceLabel('  Tank   farm\u0000 ') === 'Tank farm' && evidenceLabel('   ') === null, 'label cleaning');
});

await step('pure naming: a replacement keeps the label and the slot', async () => {
  const n = versionedFileNames([
    { id: 1, mime: 'image/jpeg', item_label: '7.1', label: 'Bund wall north' },
    { id: 2, mime: 'image/jpeg', item_label: '7.1', label: 'Bund wall north', supersedes_id: 1, version: 2 },
  ]);
  expect(n.get(2) === 'Item 7.1 - 1 - Bund wall north.jpg' && n.get(1) === 'Previous versions/Item 7.1 - 1 - Bund wall north (v1).jpg', `${n.get(1)} | ${n.get(2)}`);
});

await step('evidence.attach stores the label; the job shows it and the file name', async () => {
  const m = await fileNames();
  expect(m.get(named)?.label === 'Bund wall north', JSON.stringify(m.get(named)));
  expect(/^Item [\d.]+ - 1 - Bund wall north\.jpg$/.test(m.get(named)?.file_name ?? ''), m.get(named)?.file_name);
  expect(/^Item [\d.]+ - 2\.jpg$/.test(m.get(unnamed)?.file_name ?? ''), m.get(unnamed)?.file_name);
  expect(/ - 3 - Whangarei store B\.jpg$/.test(m.get(maori)?.file_name ?? ''), m.get(maori)?.file_name);
});

await step('the check sheet PDF and the ZIP use the same names', async () => {
  const pdf = await api.get(`/api/jobs/${jobId}/checksheet.pdf`).set(cert.h).buffer(true).parse(binary);
  expect(pdfText(pdf.body).includes('Bund wall north.jpg'), 'check sheet PDF lacks the label');
  const zip = await api.get(`/api/jobs/${jobId}/bundle.zip`).set(cert.h).buffer(true).parse(binary);
  const names = Object.keys(unzipSync(new Uint8Array(zip.body)));
  expect(names.some((n) => /Item [\d.]+ - 1 - Bund wall north\.jpg$/.test(n)), names.join(', '));
});

await step('a new version inherits the label unless given one', async () => {
  const buf = jpeg('v2');
  const u = await up(buf, 'image/jpeg');
  const [a] = await sync([['evidence.attach', { jobId, inspectionId, supersedesId: named, kind: 'photo', sha256: u.sha256, storageKey: u.storageKey,
    mime: 'image/jpeg', bytes: buf.length, capturedByName: 'Snags Test Certifier', capturedByOccupation: 'Compliance certifier',
    capturedAt: '2026-11-11T10:05:00+13:00', capturedWhere: 'DG shed' }]]);
  const m = await fileNames();
  expect(m.get(Number(a.result.evidenceId))?.label === 'Bund wall north', JSON.stringify(m.get(Number(a.result.evidenceId))));
});

await step('evidence.label renames, records old and new, refuses a viewer-less empty and a stranger', async () => {
  const [a] = await sync([['evidence.label', { evidenceId: unnamed, jobId, label: 'Spill kit' }]]);
  expect(a.result.from === null && a.result.to === 'Spill kit', JSON.stringify(a.result));
  const m = await fileNames();
  expect(/ - 2 - Spill kit\.jpg$/.test(m.get(unnamed)?.file_name ?? ''), m.get(unnamed)?.file_name);
  const back = await sync([['evidence.label', { evidenceId: unnamed, jobId, label: '' }]]);
  expect(back[0].result.to === null, 'clearing a label');
  const wrongJob = await send(cert, [['evidence.label', { evidenceId: unnamed, jobId: jobId + 999, label: 'x' }]]);
  expect(wrongJob.body.rejected?.length === 1, JSON.stringify(wrongJob.body));
});

await step('a name with nothing a file name can carry is refused, not taken as "clear"', async () => {
  const r = await send(cert, [['evidence.label', { evidenceId: maori, jobId, label: '🔥🔥' }]]);
  expect(r.body.rejected?.length === 1, JSON.stringify(r.body));
  const m = await fileNames();
  expect(m.get(maori)?.label === 'Whangarei store B', `label changed: ${m.get(maori)?.label}`);
});

// ── the ticket: where the cookie does not reach (iPad home-screen app) ─────
await step('the job carries a document ticket that opens its documents, GET only, nothing else', async () => {
  const j = await api.get(`/api/jobs/${jobId}`).set(cert.h);
  const t = j.body.doc_ticket;
  expect(/^[0-9a-f]{48}$/.test(t ?? ''), `ticket: ${t}`);
  expect(t !== cert.token && !t.includes(cert.token.slice(0, 16)), 'the ticket must not be the session');
  for (const p of ['checksheet.pdf', 'non-compliance.pdf', 'non-compliance.html']) {
    const r = await api.get(`/api/jobs/${jobId}/${p}?t=${t}`);
    expect(r.status === 200, `${p}: ${r.status}`);
  }
  const other = await api.post('/api/jobs/import').set(cert.h).send({ client: { legalName: 'Snags Test Other Limited' }, site: { address: '1 Other Road' }, location: { name: 'Other' }, classKey: 'class_6_8', stage: 'site_inspection' });
  const a = await api.get(`/api/jobs/${other.body.jobId}/checksheet.pdf?t=${t}`);
  const b = await api.get(`/api/jobs/${jobId}?t=${t}`);
  const c = await api.post(`/api/jobs/${jobId}/bundle?t=${t}`);
  const d = await api.get(`/api/jobs/${jobId}/checksheet.pdf?t=${'0'.repeat(48)}`);
  expect([a, b, c, d].every((r) => r.status === 401), `${a.status} ${b.status} ${c.status} ${d.status}`);
});

await step('a ticket dies with its session, and after two hours', async () => {
  const s = await loginAs(certEmail, 'cert-pass');
  const t = (await api.get(`/api/jobs/${jobId}`).set(s.h)).body.doc_ticket;
  expect((await api.get(`/api/jobs/${jobId}/checksheet.pdf?t=${t}`)).status === 200, 'fresh ticket');
  await db.query(`UPDATE doc_ticket SET expires_at = now() - interval '1 second' WHERE job_id = $1`, [jobId]);
  expect((await api.get(`/api/jobs/${jobId}/checksheet.pdf?t=${t}`)).status === 401, 'expired ticket still opens');
  const t2 = (await api.get(`/api/jobs/${jobId}`).set(s.h)).body.doc_ticket;
  await api.post('/api/auth/logout').set(s.h);
  expect((await api.get(`/api/jobs/${jobId}/checksheet.pdf?t=${t2}`)).status === 401, 'ticket outlived its session');
});

await step('a reason longer than a page is printed in full across pages', async () => {
  const { renderNonCompliancePdf } = await import('../src/export/ncr-pdf.mjs');
  const words = Array.from({ length: 900 }, (_, k) => `word${k}`).join(' ');
  const pdf = await renderNonCompliancePdf({ job: { id: 1, client: 'X', location: 'Y', certifier: 'Z' },
    items: [{ sheet: 'S', number: '1.1', action: 'A', reason: words, actions: [] }] });
  const t = pdfText(pdf);
  expect(t.includes('word0') && t.includes('word899') && t.includes('word450'), 'text lost');
  expect((pdf.toString('latin1').match(/\/Type \/Page\b/g) ?? []).length >= 2, 'one page only');
});

await step('once the certificate issues, names are fixed', async () => {
  const decision = (await db.query(`SELECT unnest(enum_range(NULL::certificate_decision))::text AS d LIMIT 1`)).rows[0].d;
  await db.query(`INSERT INTO certificate (job_id, inspection_id, decision, certifier_id, issued_to, applies_to, issue_date, in_force_date, certificate_number)
                  VALUES ($1,$2,$3,(SELECT id FROM app_user WHERE email = $4),'x','y',current_date,current_date,'TST100250-SNAGS-1')`,
    [jobId, inspectionId, decision, certEmail]);
  const r = await send(cert, [['evidence.label', { evidenceId: maori, jobId, label: 'Late rename' }]]);
  expect(r.body.rejected?.length === 1 && /certificate/i.test(r.body.rejected[0].reason), JSON.stringify(r.body));
});

console.log(`\n${pass} passed, ${problems.length} failed`);
if (problems.length) { for (const p of problems) console.log(`  - ${p}`); process.exit(1); }
process.exit(0);
