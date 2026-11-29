/**
 * Invented sample data for previewing the Overview (docs/20261129-landing, B7).
 *
 * LOCAL ONLY. Every client, site and number here is made up. `assertLocalOnly`
 * refuses to run when a database URL is set, so this can never reach Neon,
 * and nothing calls it from seedDefaults (which runs on Vercel boot).
 */
import { randomUUID } from 'crypto';

export function assertLocalOnly(env = process.env) {
  if (env.DATABASE_URL || env.POSTGRES_URL) {
    throw new Error('sample data is local only: unset DATABASE_URL and POSTGRES_URL (they point at a real database)');
  }
}

const GENERAL = 'wks17-general';
const CLASS = {
  '6/8': { key: 'class_6_8', sheet: 'wks17-class-6-1a-6-1b-6-1c-8-2a-8', months: 36 },
  '2/3.1': { key: 'class_2_3', sheet: 'wks17-class-2-and-3-1-substances', months: 12, scope: ['3_1_cabinet'] },
  '5.1': { key: 'class_5_1', sheet: 'wks17-class-5-1-1-and-5-1-2', months: 12 },
  '3.2/4': { key: 'class_3_2_4', sheet: 'wks17-class-3-2-and-4', months: 12 },
};
// General sheet sections, by ordinal: 3 training, 4 signage, 5 extinguishers,
// 6 ERP, 7 secondary containment, 8 site plan.
export const SAMPLE = [
  { client: 'Kaipara Fertilisers', loc: 'Bulk store', address: '12 Port Road, Whangārei', cls: '5.1', end: 'granted', issuedMonthsAgo: 5 },
  { client: 'Harbourside Cold Stores', loc: 'Ammonia plant room', address: '40 Station Road, Penrose, Auckland', cls: '6/8', end: 'inspected', fails: [4, 6, 7] },
  { client: 'Westgate Paints', loc: 'Solvent store', address: '8 Fred Taylor Drive, Westgate, Auckland', cls: '2/3.1', end: 'conditional', issuedMonthsAgo: 11, fails: [4] },
  { client: 'Manukau Pool Supplies', loc: 'Chlorine store', address: '3 Lambie Drive, Manukau', cls: '5.1', end: 'inspected', fails: [6, 7], overdue: true },
  { client: 'Waikato Dairy Co-op', loc: 'Chemical store', address: '220 Te Rapa Road, Hamilton', cls: '6/8', end: 'granted', issuedMonthsAgo: 4 },
  { client: 'Bay Orchard Sprays', loc: 'Agrichemical shed', address: '15 Hewletts Road, Tauranga', cls: '6/8', end: 'conditional', issuedMonthsAgo: 3, fails: [6, 3] },
  { client: 'Rotorua Timber Treatment', loc: 'Treatment plant', address: '2 Vaughan Road, Rotorua', cls: '6/8', end: 'site_inspection' },
  { client: 'Taranaki Gas Services', loc: 'Gas compound', address: '9 Hurlstone Drive, New Plymouth', cls: '2/3.1', end: 'granted', issuedMonthsAgo: 2 },
  { client: 'Hawke’s Bay Vineyards', loc: 'Spray store', address: '77 Taradale Road, Napier', cls: '6/8', end: 'conditional', issuedMonthsAgo: 34, fails: [7] },
  { client: 'Manawatū Agri', loc: 'Depot store', address: '5 Kelvin Grove Road, Palmerston North', cls: '6/8', end: 'application' },
  { client: 'Capital Labs', loc: 'Reagent store', address: '1 Kelburn Parade, Wellington', cls: '6/8', end: 'granted', issuedMonthsAgo: 8 },
  { client: 'Hutt Valley Plating', loc: 'Acid store', address: '30 Seaview Road, Lower Hutt', cls: '6/8', end: 'inspected', fails: [4, 3] },
  { client: 'Nelson Seafoods', loc: 'Refrigeration plant', address: '4 Vickerman Street, Nelson', cls: '2/3.1', end: 'conditional', issuedMonthsAgo: 6, fails: [4, 6] },
  { client: 'Marlborough Wines', loc: 'Winery store', address: '200 Rapaura Road, Blenheim', cls: '6/8', end: 'document_review' },
  { client: 'Canterbury Grain', loc: 'Fumigant store', address: '60 Halswell Junction Road, Christchurch', cls: '5.1', end: 'granted', issuedMonthsAgo: 8 },
  { client: 'Ashburton Farm Supplies', loc: 'Retail store', address: '11 West Street, Ashburton', cls: '6/8', end: 'conditional', issuedMonthsAgo: 35, fails: [4, 5] },
  { client: 'Timaru Processing', loc: 'Boiler house', address: '25 Hilton Highway, Timaru', cls: '3.2/4', end: 'conditional', issuedMonthsAgo: 1, fails: [5] },
  { client: 'Otago Pools', loc: 'Plant room', address: '50 Andersons Bay Road, Dunedin', cls: '5.1', end: 'refused', issuedMonthsAgo: 0, fails: [7] },
  { client: 'Queenstown Resort Services', loc: 'Gas cage', address: '18 Glenda Drive, Queenstown', cls: '2/3.1', end: 'granted', issuedMonthsAgo: 0 },
  { client: 'Southland Meats', loc: 'Engine room', address: '100 Bluff Highway, Invercargill', cls: '6/8', end: 'enquiry' },
  { client: 'Tairāwhiti Kiwifruit', loc: 'Packhouse store', address: '6 Awapuni Road, Gisborne', cls: '6/8', end: 'conditional', issuedMonthsAgo: 7, fails: [4, 8] },
];

const ymd = (d) => d.toISOString().slice(0, 10);
const monthsFrom = (months, from = new Date()) => {
  const d = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth() + months, Math.min(from.getUTCDate(), 28)));
  return d;
};

/** Create the sample through the app's own API at `base`, as `userId`. */
export async function seedSample(base, userId, { log = () => {} } = {}) {
  assertLocalOnly();
  const headers = { 'content-type': 'application/json', 'x-device-id': 'sample-seed', 'x-user-id': String(userId) };
  const call = async (method, path, body) => {
    const r = await fetch(base + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
    const text = await r.text();
    if (!r.ok) throw new Error(`${method} ${path} → ${r.status} ${text.slice(0, 300)}`);
    return text ? JSON.parse(text) : null;
  };
  const sync = async (events) => {
    const r = await call('POST', '/api/sync', { deviceId: 'sample-seed', events: events.map((e) => ({ id: randomUUID(), occurredAt: new Date().toISOString(), ...e })) });
    // Items outside the job's chosen scope are refused by design; the app
    // never offers them either. Anything else is a real failure.
    const real = (r.rejected ?? []).filter((x) => !/outside the scope/.test(x.reason ?? ''));
    if (real.length) throw new Error(`sync rejected: ${JSON.stringify(real).slice(0, 300)}`);
    return r;
  };
  const ORDER = ['enquiry', 'application', 'document_review', 'site_inspection', 'compliance_evaluation', 'final_validation'];
  const walkTo = (jobId, stage, from = 'enquiry') => sync(ORDER.slice(ORDER.indexOf(from) + 1, ORDER.indexOf(stage) + 1).map((toStage) => ({ type: 'job.transition', payload: { jobId, toStage } })));
  const templates = {};
  const template = async (code) => (templates[code] ??= await call('GET', `/api/templates/${code}`));

  for (const s of SAMPLE) {
    const c = CLASS[s.cls];
    const job = await call('POST', '/api/jobs', {
      client: { legalName: `${s.client} Limited` }, site: { address: s.address }, location: { name: s.loc },
      classKey: c.key, ...(c.scope ? { scopeChoices: c.scope } : {}),
    });
    const { jobId, hsLocationId } = job;
    const inspected = !['enquiry', 'application', 'document_review', 'site_inspection'].includes(s.end);
    if (!inspected) {
      if (s.end !== 'enquiry') await walkTo(jobId, s.end);
      log(`  ${s.client}: ${s.end}`);
      continue;
    }
    await walkTo(jobId, 'site_inspection');
    const codes = [GENERAL, c.sheet];
    const o = await sync([{ type: 'inspection.open', payload: { jobId, hsLocationId, equipmentUsed: 'iPad', templateCodes: codes } }]);
    const inspectionId = o.applied[0].result.inspectionId;
    const events = [];
    for (const code of codes) {
      const t = await template(code);
      for (const sec of t.sections) for (const [k, it] of sec.items.entries()) {
        const bad = code === GENERAL && (s.fails ?? []).includes(sec.ordinal) && k === 0;
        events.push({ type: 'finding.upsert', payload: { inspectionId, templateCode: code, sectionOrdinal: sec.ordinal, itemOrdinal: it.ordinal,
          status: bad ? 'non_compliant' : 'compliant', failureReason: bad ? 'Not in place at the visit' : null } });
      }
    }
    events.push({ type: 'interest.declare', payload: { jobId, conflictFound: false } });
    await sync(events);
    if (s.overdue) {
      await sync([{ type: 'corrective_action.raise', payload: { inspectionId, templateCode: GENERAL, sectionOrdinal: s.fails[0], itemOrdinal: (await template(GENERAL)).sections.find((x) => x.ordinal === s.fails[0]).items[0].ordinal,
        severity: 'major', description: 'Fix the emergency response plan', dueDate: ymd(monthsFrom(-1)) } }]);
    }
    await walkTo(jobId, 'final_validation', 'site_inspection');
    if (s.end === 'inspected') { log(`  ${s.client}: inspected`); continue; }
    const issued = monthsFrom(-s.issuedMonthsAgo);
    const expiry = monthsFrom(c.months, issued);
    const decision = s.end;
    await call('POST', `/api/jobs/${jobId}/certificate`, {
      inspectionId, decision, issuedTo: 'Site manager', appliesTo: s.address,
      certificateNumber: `TST100250-${issued.getUTCFullYear()}-S${String(jobId).padStart(4, '0')}`,
      issueDate: ymd(issued), ...(decision === 'refused' ? {} : { expiryDate: ymd(expiry) }),
      ...(decision === 'conditional' ? { conditions: ['Close the open non-compliance'], conditionsDue: ymd(monthsFrom(2, issued)) } : {}),
    });
    log(`  ${s.client}: ${decision}, issued ${ymd(issued)}`);
  }
}
