/**
 * Sites on the map (docs/20261129-landing, Phase 2, adviser round 3).
 *
 * The regions a pin can sit in, and the address lookup. The lookup is a
 * server route the Place on map dialog calls; the `site.place` event only
 * carries its result, so it replays without the network (B13).
 */

/** The 16 regions, plus the Chatham Islands (outside any region). */
export const NZ_REGIONS = [
  'Northland', 'Auckland', 'Waikato', 'Bay of Plenty', 'Gisborne', "Hawke's Bay",
  'Taranaki', 'Manawatū-Whanganui', 'Wellington', 'Tasman', 'Nelson', 'Marlborough',
  'West Coast', 'Canterbury', 'Otago', 'Southland', 'Chatham Islands',
];

const fold = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '')
  .toLowerCase().replace(/[’']/g, "'").replace(/\bregion\b/g, '').replace(/[^a-z' -]/g, '').replace(/\s+/g, ' ').trim();
const BY_FOLD = new Map(NZ_REGIONS.map((r) => [fold(r), r]));

/** "Wellington Region", "Manawatu-Wanganui", "Hawke's Bay Region" → one of NZ_REGIONS, else null. */
export function normaliseRegion(s) {
  const f = fold(s);
  if (!f) return null;
  if (BY_FOLD.has(f)) return BY_FOLD.get(f);
  if (f.startsWith('manawatu')) return 'Manawatū-Whanganui';
  if (f.includes('chatham')) return 'Chatham Islands';
  return null;
}

/** The key a pin is grouped by, in SQL: the same as the Overview's place key. */
export const addressKeySql = (col) => `lower(trim(COALESCE(${col}, '')))`;
export const addressKey = (address) => String(address ?? '').trim().toLowerCase();

export const inNz = (lat, lon) => lat >= -53 && lat <= -28 && ((lon >= 165 && lon <= 180) || (lon >= -180 && lon <= -175));

/**
 * OpenStreetMap Nominatim, used only when GEOCODER_USER_AGENT is set: its
 * policy needs a User-Agent that identifies the app and a contact, which is
 * the owner's to choose. One call a second per instance, 5 s timeout,
 * results cached per address. Returns [] on any failure: placing by hand
 * always works.
 */
export function nominatimGeocoder({
  userAgent = process.env.GEOCODER_USER_AGENT,
  url = process.env.GEOCODER_URL || 'https://nominatim.openstreetmap.org/search',
  fetchImpl = globalThis.fetch,
} = {}) {
  if (!userAgent) return null;
  const cache = new Map();
  let last = 0;
  let waiting = 0;
  let queue = Promise.resolve();
  /**
   * Resolves to candidates (possibly none: not found). Rejects when the
   * provider could not be asked or answered badly, or the queue is too long
   * to answer in time (adviser round 4, 9 and 10): the dialog then says so.
   */
  return (address) => {
    const key = addressKey(address);
    if (cache.has(key)) return Promise.resolve(cache.get(key));
    if (waiting >= 3) return Promise.reject(new Error('lookup busy'));
    waiting++;
    const run = queue.then(async () => {
      const wait = last + 1100 - Date.now();
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
      last = Date.now();
      const q = new URLSearchParams({ q: address, format: 'jsonv2', countrycodes: 'nz', addressdetails: '1', limit: '3' });
      const res = await fetchImpl(`${url}?${q}`, { headers: { 'User-Agent': userAgent, Accept: 'application/json' }, signal: AbortSignal.timeout(5000) });
      if (!res.ok) throw new Error(`lookup answered ${res.status}`);
      const rows = await res.json();
      const out = (Array.isArray(rows) ? rows : []).map((r) => ({
        lat: Number(r.lat), lon: Number(r.lon),
        region: normaliseRegion(r.address?.state ?? r.address?.region),
        label: String(r.display_name ?? ''),
      })).filter((c) => Number.isFinite(c.lat) && Number.isFinite(c.lon) && inNz(c.lat, c.lon));
      if (cache.size >= 500) cache.delete(cache.keys().next().value);
      cache.set(key, out);
      return out;
    }).finally(() => { waiting--; });
    queue = run.catch(() => {});
    return run;
  };
}
