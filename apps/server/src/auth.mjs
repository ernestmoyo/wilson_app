/**
 * Passcodes and bearer tokens.
 *
 * Identity matters here because the regulations attach to a named person:
 * who took the photograph (IPS 21(4)(a)), who signed (21(5)), who verified a
 * corrective action (reg 6.24). A signed-in user is what makes those records
 * attributable rather than asserted.
 *
 * Passcode: scrypt, per-user random salt, stored as "scrypt$<salt>$<hash>".
 * Token: 32 random bytes, handed to the device once, stored as SHA-256 only.
 */

import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'crypto';

const TOKEN_TTL_DAYS = 30;

export function hashPasscode(passcode) {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(String(passcode), salt, 32).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

export function verifyPasscode(passcode, stored) {
  if (!stored || typeof stored !== 'string') return false;
  const [scheme, salt, hash] = stored.split('$');
  if (scheme !== 'scrypt' || !salt || !hash) return false;
  const got = scryptSync(String(passcode), salt, 32);
  const want = Buffer.from(hash, 'hex');
  return got.length === want.length && timingSafeEqual(got, want);
}

const tokenHash = (token) => createHash('sha256').update(String(token)).digest('hex');

/**
 * Every seeded person's passcode comes from the environment: user 1 from
 * ASSURE_PASSCODE, the role addresses from ASSURE_PASSCODE_REVIEWER and
 * ASSURE_PASSCODE_VIEWER. Absent variable, no change; changed value, rotated.
 */
export async function ensurePasscodesFromEnv(db) {
  const out = [];
  out.push(await ensurePasscodeFromEnv(db, 1));
  for (const [email, env] of [
    ['reviewer@assuresafety.co.nz', 'ASSURE_PASSCODE_REVIEWER'],
    ['viewer@assuresafety.co.nz', 'ASSURE_PASSCODE_VIEWER'],
  ]) {
    const pass = process.env[env];
    if (!pass) continue;
    const r = await db.query(`SELECT id, passcode_hash FROM app_user WHERE lower(email) = lower($1)`, [email]);
    if (!r.rows.length) continue;
    if (verifyPasscode(pass, r.rows[0].passcode_hash)) continue;
    await db.query(`UPDATE app_user SET passcode_hash = $2 WHERE id = $1`, [r.rows[0].id, hashPasscode(pass)]);
    out.push({ applied: true, email });
  }
  return out;
}

export async function ensurePasscodeFromEnv(db, userId = 1) {
  const pass = process.env.ASSURE_PASSCODE;
  if (!pass) return { applied: false };
  const r = await db.query(`SELECT passcode_hash FROM app_user WHERE id = $1`, [userId]);
  if (!r.rows.length) return { applied: false };
  if (verifyPasscode(pass, r.rows[0].passcode_hash)) return { applied: false };
  await db.query(`UPDATE app_user SET passcode_hash = $2 WHERE id = $1`, [userId, hashPasscode(pass)]);
  return { applied: true };
}

/** @returns {{ token, user } | null} null when the credentials do not match. */
export async function login(db, { email, passcode, deviceId }) {
  const r = await db.query(
    `SELECT id, full_name, occupation, email, role, authorisation_number, passcode_hash
     FROM app_user WHERE lower(email) = lower($1) AND active`,
    [email ?? '']
  );
  const u = r.rows[0];
  // Verify against a dummy hash when the user is unknown so timing does not
  // reveal which emails exist.
  const ok = verifyPasscode(passcode, u?.passcode_hash ?? 'scrypt$00$00');
  if (!u || !ok) return null;

  const token = randomBytes(32).toString('hex');
  const expires = new Date(Date.now() + TOKEN_TTL_DAYS * 86400e3).toISOString();
  await db.query(
    `INSERT INTO auth_token (token_hash, user_id, device_id, expires_at) VALUES ($1,$2,$3,$4)`,
    [tokenHash(token), u.id, deviceId ?? null, expires]
  );
  return {
    token,
    expiresAt: expires,
    user: {
      id: u.id, fullName: u.full_name, occupation: u.occupation, email: u.email,
      role: u.role, authorisationNumber: u.authorisation_number,
    },
  };
}

/** @returns {{ userId, deviceId } | null} */
export async function authenticate(db, token) {
  if (!token) return null;
  const r = await db.query(
    `SELECT t.user_id, t.device_id, u.role FROM auth_token t
     JOIN app_user u ON u.id = t.user_id
     WHERE t.token_hash = $1 AND t.revoked_at IS NULL AND t.expires_at > now() AND u.active`,
    [tokenHash(token)]
  );
  if (!r.rows.length) return null;
  return { userId: Number(r.rows[0].user_id), deviceId: r.rows[0].device_id, role: r.rows[0].role };
}

export async function logout(db, token) {
  if (!token) return;
  await db.query(`UPDATE auth_token SET revoked_at = now() WHERE token_hash = $1 AND revoked_at IS NULL`,
    [tokenHash(token)]);
}

/**
 * The bearer header, and nothing else. A token in the address (?token=) was
 * how the browser opened documents until 17 Nov 2026; it showed in a
 * screenshot shared over WhatsApp, so it is no longer read.
 */
export function tokenFromRequest(req) {
  const h = req.header('authorization') ?? '';
  const m = h.match(/^Bearer\s+(\S+)$/i);
  return m ? m[1] : null;
}

/**
 * Documents the browser opens in a tab (no header there) are opened by a
 * cookie instead: HttpOnly (no script reads it), SameSite=Strict (no other
 * site sends it), Path=/api, and accepted only for GET on the document routes
 * (isDocumentRequest). It holds the device's own token, so revoking the token
 * closes the documents too.
 */
export const DOC_COOKIE = 'assure_doc';

const DOCUMENT_PATH = /^\/api\/(?:jobs\/[1-9][0-9]{0,17}\/(?:checksheet\.pdf|non-compliance\.(?:html|pdf)|bundle\.zip|certificate\.html)|evidence\/[^/]+)$/;
const JOB_DOCUMENT_PATH = /^\/api\/jobs\/([1-9][0-9]{0,17})\/(?:checksheet\.pdf|non-compliance\.(?:html|pdf)|bundle\.zip|certificate\.html)$/;
const DOC_TICKET_TTL_MS = 2 * 60 * 60 * 1000;

/**
 * A ticket for one job's documents (?t= on the address), for where the cookie
 * does not reach: an iPad home-screen app keeps its cookies apart from
 * Safari. Two hours, GET on that job's documents only, revoked with the
 * session it came from (migration 018). A screenshot of the address shows
 * this, never the session.
 */
export async function issueDocTicket(db, token, jobId) {
  if (!token) return null;
  const ticket = randomBytes(24).toString('hex');
  await db.query(`DELETE FROM doc_ticket WHERE expires_at < now()`);
  const r = await db.query(
    `INSERT INTO doc_ticket (ticket_hash, token_hash, job_id, expires_at)
     SELECT $1, token_hash, $3, $4 FROM auth_token
     WHERE token_hash = $2 AND revoked_at IS NULL AND expires_at > now()
     RETURNING ticket_hash`,
    [tokenHash(ticket), tokenHash(token), jobId, new Date(Date.now() + DOC_TICKET_TTL_MS).toISOString()]);
  return r.rows.length ? ticket : null;
}

/** The session behind a ticket, if the ticket is for this job's document at [path]. */
export async function authenticateDocTicket(db, ticket, path) {
  const m = JOB_DOCUMENT_PATH.exec(path ?? '');
  if (!m || typeof ticket !== 'string' || !/^[0-9a-f]{48}$/.test(ticket)) return null;
  const r = await db.query(
    `SELECT t.user_id, t.device_id, u.role FROM doc_ticket d
     JOIN auth_token t ON t.token_hash = d.token_hash
     JOIN app_user u ON u.id = t.user_id
     WHERE d.ticket_hash = $1 AND d.job_id = $2 AND d.expires_at > now()
       AND t.revoked_at IS NULL AND t.expires_at > now() AND u.active`,
    [tokenHash(ticket), m[1]]);
  if (!r.rows.length) return null;
  return { userId: Number(r.rows[0].user_id), deviceId: r.rows[0].device_id, role: r.rows[0].role };
}

export function isDocumentRequest(req) {
  return req.method === 'GET' && DOCUMENT_PATH.test(req.path);
}

export function docCookieFromRequest(req) {
  for (const part of String(req.header('cookie') ?? '').split(';')) {
    const k = part.indexOf('=');
    if (k > 0 && part.slice(0, k).trim() === DOC_COOKIE) {
      const v = part.slice(k + 1).trim();
      return /^[0-9a-f]{64}$/.test(v) ? v : null;
    }
  }
  return null;
}

const secureRequest = (req) => req.secure || req.header('x-forwarded-proto') === 'https';

export function setDocCookie(req, res, token) {
  const attrs = [`${DOC_COOKIE}=${token}`, 'Path=/api', 'HttpOnly', 'SameSite=Strict', `Max-Age=${TOKEN_TTL_DAYS * 86400}`];
  if (secureRequest(req)) attrs.push('Secure');
  res.append('Set-Cookie', attrs.join('; '));
}

export function clearDocCookie(req, res) {
  const attrs = [`${DOC_COOKIE}=`, 'Path=/api', 'HttpOnly', 'SameSite=Strict', 'Max-Age=0'];
  if (secureRequest(req)) attrs.push('Secure');
  res.append('Set-Cookie', attrs.join('; '));
}
