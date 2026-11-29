/**
 * Scope choices (scope of work, 19 October 2026: A3, B3, B4).
 *
 * A sheet set may offer choices, e.g. the seven class 3.1 arrangements of
 * Appendix A. The certifier picks the ones that apply at job start; the
 * sections of the choices not picked are not assessed. Sections listed under
 * no choice always apply. `notInScope` sections (work outside the
 * authorisation, C8) are never assessed. Pure functions over the catalogue in
 * packages/checksheets/data/sheet-sets.json, so the rules are testable without
 * a database.
 */

import { readFileSync } from 'fs';
import { assetPath } from './db.mjs';

let catalogue = null;
/** The sheet sets, read once from the same file app.mjs serves. */
export function sheetSet(classKey) {
  catalogue ??= JSON.parse(readFileSync(assetPath('data/sheet-sets.json', 'packages/checksheets/data/sheet-sets.json'), 'utf8'));
  return catalogue.sets.find((x) => x.key === classKey) ?? null;
}


const known = (auth, key) => !!key && auth.authorisations.some((a) => a.key === key);

/** A set is authorised by its own authorisation, or when every choice carries one. */
export function setAuthorised(set, auth) {
  if (known(auth, set.authorisation)) return true;
  const choices = set.choices ?? [];
  return choices.length > 0 && choices.every((c) => known(auth, c.authorisation));
}

/**
 * Check the choices sent with a new job. Returns { choices } (sorted, unique;
 * null for a set without choices) or { error }.
 */
export function validateChoices(set, input) {
  const offered = set.choices ?? [];
  const given = input == null ? [] : input;
  if (!Array.isArray(given)) return { error: 'scopeChoices must be a list' };
  if (!offered.length) {
    return given.length ? { error: `"${set.name ?? set.key}" has no scope choices` } : { choices: null };
  }
  if (!given.length) {
    return { error: `pick at least one scope for "${set.name ?? set.key}": ${offered.map((c) => c.label ?? c.key).join('; ')}` };
  }
  const keys = new Set(offered.map((c) => c.key));
  const bad = given.filter((k) => typeof k !== 'string' || !keys.has(k));
  if (bad.length) return { error: `unknown scope choice: ${bad.map((k) => JSON.stringify(k)).join(', ')}` };
  const unique = [...new Set(given)].sort();
  // A set whose choices describe one fact (a process container is either
  // pre-2006 or not: 25 Nov 2026) takes exactly one.
  if (set.choicesExclusive && unique.length > 1) {
    return { error: `pick one scope for "${set.name ?? set.key}": ${offered.map((c) => c.label ?? c.key).join(' or ')}` };
  }
  return { choices: unique };
}

/**
 * The sections an inspection on this set does not assess: [{ template, ordinal, reason }].
 * choices null means the whole set: every job made before choices existed.
 * pinnedCodes: the sheets the inspection is opened on (for an omit's `when`);
 * null means the whole set.
 */
export function excludedSections(set, choices, pinnedCodes = null) {
  const chosen = new Set(choices ?? (set.choices ?? []).map((c) => c.key));
  const id = (t, o) => `${t}\u0000${o}`;
  const kept = new Set();
  for (const c of set.choices ?? []) {
    if (!chosen.has(c.key)) continue;
    for (const s of c.sections ?? []) for (const o of s.ordinals ?? []) kept.add(id(s.template, o));
  }
  const out = new Map();
  for (const c of set.choices ?? []) {
    if (chosen.has(c.key)) continue;
    for (const s of c.sections ?? []) {
      for (const o of s.ordinals ?? []) {
        if (!kept.has(id(s.template, o))) out.set(id(s.template, o), { template: s.template, ordinal: o, reason: 'not_chosen' });
      }
    }
  }
  // A set-level omit (17 Nov 2026): sections no new job on the set assesses,
  // e.g. general §8 once the site plan has its own tab. Resolved at open, so
  // jobs opened before stay as they were.
  for (const s of set.omit ?? []) {
    // `when`: only if that sheet is on the job too (an older app that does not
    // send the site plan tab keeps general §8; a job never has neither).
    if (s.when && !(pinnedCodes ?? set.templates ?? []).includes(s.when)) continue;
    for (const o of s.ordinals ?? []) out.set(id(s.template, o), { template: s.template, ordinal: o, reason: 'not_chosen' });
  }
  for (const s of set.notInScope ?? []) {
    for (const o of s.ordinals ?? []) out.set(id(s.template, o), { template: s.template, ordinal: o, reason: 'not_in_scope' });
  }
  return [...out.values()];
}

/**
 * Whether a new job on this set is peer reviewed (reg 17.91). A set with
 * `peerReview: "always"` (stationary containers: "each tank needs peer
 * review", Tatenda 17 Nov 2026) is, whatever was asked, and the flag is
 * locked on; otherwise the certifier's tick decides, as before.
 */
/**
 * The outcome rules of a set (stationary containers, 25 Nov 2026): which
 * decisions it may take, and what a grant must carry. A set without
 * `outcome` keeps every decision and no extra requirement, as before.
 * Returns { decisions, problems: [{ error, clause }] } for a proposed issue.
 */
const realDate = (v) => {
  const s = String(v ?? '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const d = new Date(`${s}T00:00:00Z`);
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== s ? null : d;
};

export function outcomeCheck(set, { decision, subject, expiryDate, issueDate } = {}) {
  const o = set?.outcome;
  const decisions = o?.decisions ?? ['granted', 'conditional', 'refused'];
  const problems = [];
  if (!o) return { decisions, problems };
  if (decision && !decisions.includes(decision)) {
    problems.push({
      error: `a ${set.name ?? set.key} certificate is ${decisions.join(' or ')}: a conditional certificate is only for a hazardous substance location`,
      clause: o.clause ?? 'r 6.24(1)',
    });
  }
  if (decision === 'granted' || decision == null) {
    const s = subject && typeof subject === 'object' ? subject : {};
    const missing = (o.requiredSubject ?? []).filter((k) => s[k] == null || String(s[k]).trim() === '');
    if (missing.length) problems.push({ error: `the certificate must show: ${missing.join('; ')}`, clause: 'r 17.97(1)', grantOnly: true });
    if (o.requiresExpiry && decision === 'granted') {
      // A real calendar date (2027-02-31 is not), after the issue date.
      const exp = realDate(String(expiryDate ?? '').slice(0, 10));
      const iss = realDate(String(issueDate ?? '').slice(0, 10));
      if (!exp) problems.push({ error: 'the certificate must show the date it expires (yyyy-mm-dd)', clause: 'r 17.97(1)(h)', grantOnly: true });
      else if (iss && exp <= iss) problems.push({ error: 'the expiry date must be after the issue date', clause: 'r 17.97(1)(h)', grantOnly: true });
    }
  }
  return { decisions, problems };
}

export function peerReviewFor(set, asked) {
  const always = set?.peerReview === 'always';
  return { required: always || asked === true, locked: always };
}

// ── quantity limits (docs/20261129-quantity-limits) ─────────────────────────
// Bryan, 29 Nov 2026: "The app should stop certification if quantities
// exceed authorisation limits." Each limited scope asks for its declared
// maximum quantity at the location, as a job field (the certificate states
// the maximum quantity); each figure is checked against its own limit in
// authorisation.json. Substances are not summed: their class is free text
// and some limits are per store, per tank or in use (adviser round 1).

/** The figures each authorisation (or, for class 3.1, each arrangement) asks for. */
const QUANTITY_FIELDS = {
  'location-6-8': [['Maximum quantity, classes 6 and 8 (kg)', 'kg', 'maxKg'], ['Maximum quantity, classes 6 and 8 (L)', 'L', 'maxL']],
  'location-2-1-1': [['Maximum quantity, class 2.1.1 gases (kg)', 'kg', 'maxKg']],
  'location-2-1-2': [['Aggregate water capacity, class 2.1.2 aerosols (L)', 'L', 'maxWaterCapacityL']],
  'location-4-1-1': [['Maximum quantity, class 4.1.1 (kg)', 'kg', 'maxKg'], ['Maximum quantity, class 4.1.1 (L)', 'L', 'maxL']],
  'location-5-1-1': [['Maximum quantity in packages, class 5.1.1 (kg)', 'kg', 'maxPackagesKg'],
    ['Maximum quantity in packages, class 5.1.1 (L)', 'L', 'maxPackagesL'], ['Maximum quantity in stationary tanks, class 5.1.1 (L)', 'L', 'maxStationaryL']],
};
// Class 3.1 limits differ by arrangement; cabinets, retail and workrooms have no figure.
const QUANTITY_BY_CHOICE = {
  '3_1_separate_building': [['Maximum quantity, class 3.1 building or external store (L)', 'L', 'maxL']],
  '3_1_store_in_building': [['Maximum quantity, class 3.1 store inside a building (L)', 'L', 'maxL']],
  '3_1_use': [['Maximum quantity of class 3.1 in use (L)', 'L', 'maxUseL']],
};

/** [{ key, unit, limit }] the job must state, for its set and scope choices. */
export function quantityFields(set, choices, auth) {
  if (!set) return [];
  const byKey = Object.fromEntries((auth?.authorisations ?? []).map((a) => [a.key, a]));
  const picked = (set.choices ?? []).filter((c) => !Array.isArray(choices) || choices.includes(c.key));
  const specs = set.choices?.length
    ? picked.flatMap((c) => (QUANTITY_BY_CHOICE[c.key] ?? (c.authorisation?.startsWith('location-3-1') ? [] : QUANTITY_FIELDS[c.authorisation] ?? []))
        .map((f) => [...f, c.authorisation]))
    : (QUANTITY_FIELDS[set.authorisation] ?? []).map((f) => [...f, set.authorisation]);
  const out = [];
  for (const [key, unit, limitKey, authKey] of specs) {
    const limit = byKey[authKey]?.limits?.[limitKey];
    if (typeof limit === 'number' && !out.some((f) => f.key === key)) out.push({ key, unit, limit });
  }
  return out;
}

/**
 * "5,000" or "5 000" → 5000; '' or null → null; anything else → NaN. Only a
 * string or a number; commas only as thousands groups ("1,5" is not 15).
 */
export function parseQuantity(v) {
  if (v == null) return null;
  if (typeof v === 'number') return Number.isFinite(v) && v >= 0 ? v : Number.NaN;
  if (typeof v !== 'string') return Number.NaN;
  const t = v.trim();
  if (t === '') return null;
  if (!/^(\d{1,3}([, ]\d{3})+|\d+)(\.\d+)?$/.test(t)) return Number.NaN;
  return Number(t.replace(/[, ]/g, ''));
}

const fmt = (n) => n.toLocaleString('en-NZ');

/** { fields, over: [{ key, value, limit, unit, reason }], missing: [key], invalid: [key] } */
export function quantityCheck(set, choices, subject, auth) {
  const fields = quantityFields(set, choices, auth);
  const s = subject && typeof subject === 'object' ? subject : {};
  const over = [], missing = [], invalid = [];
  for (const f of fields) {
    const v = parseQuantity(s[f.key]);
    if (v === null) missing.push(f.key);
    else if (Number.isNaN(v)) invalid.push(f.key);
    else if (v > f.limit) {
      over.push({ ...f, value: v, reason: `${f.key}: ${fmt(v)} ${f.unit} is over the ${fmt(f.limit)} ${f.unit} your WorkSafe authorisation allows` });
    }
  }
  return { fields, over, missing, invalid };
}

/** The keys that must be a number when recorded, for any set. */
export const QUANTITY_KEYS = new Set([...Object.values(QUANTITY_FIELDS), ...Object.values(QUANTITY_BY_CHOICE)].flat().map(([k]) => k));
