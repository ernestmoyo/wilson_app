/**
 * Working days, as the Legislation Act 2019 (s 13) defines them for
 * legislation such as reg 6.22(5)'s "15 working days": every day except
 * Saturdays, Sundays, Waitangi Day, Good Friday, Easter Monday, Anzac Day,
 * the Sovereign's Birthday, Matariki, Labour Day, and the days from 25
 * December to 2 January; Waitangi and Anzac on a weekend move to the Monday.
 * Regional anniversary days are not excluded by the Act.
 *
 * Dates are 'yyyy-mm-dd' strings, calendar dates in New Zealand.
 */

// Matariki moves each year (Te Kāhui o Matariki Public Holiday Act 2022,
// Schedule 1). Add the years after 2030 from the Schedule before then: a year
// missing here counts Matariki as a working day (a due date one day early,
// never late).
const MATARIKI = {
  2022: '06-24', 2023: '07-14', 2024: '06-28', 2025: '06-20', 2026: '07-10', 2027: '06-25',
  2028: '07-14', 2029: '07-06', 2030: '06-21',
};

const iso = (d) => d.toISOString().slice(0, 10);
const utc = (y, m, d) => new Date(Date.UTC(y, m - 1, d));

/** Easter Sunday (anonymous Gregorian algorithm). */
function easter(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return utc(y, month, day);
}
const plusDays = (d, n) => new Date(d.getTime() + n * 86400e3);
/** The nth Monday (1-based) of a month. */
const nthMonday = (y, m, n) => { const first = utc(y, m, 1); return plusDays(first, ((8 - first.getUTCDay()) % 7) + 7 * (n - 1)); };
/** A fixed holiday that moves to Monday when it falls on a weekend. */
const mondayised = (y, m, d) => { const x = utc(y, m, d); const w = x.getUTCDay(); return w === 6 ? plusDays(x, 2) : w === 0 ? plusDays(x, 1) : x; };

const cache = new Map();
function holidays(y) {
  if (!cache.has(y)) {
    const e = easter(y);
    const days = [
      utc(y, 2, 6), mondayised(y, 2, 6), plusDays(e, -2), plusDays(e, 1), utc(y, 4, 25), mondayised(y, 4, 25),
      nthMonday(y, 6, 1), nthMonday(y, 10, 4),
      ...(MATARIKI[y] ? [new Date(`${y}-${MATARIKI[y]}T00:00:00Z`)] : []),
    ];
    cache.set(y, new Set(days.map(iso)));
  }
  return cache.get(y);
}

export function isWorkingDay(date) {
  const d = new Date(`${String(date).slice(0, 10)}T00:00:00Z`);
  const w = d.getUTCDay();
  if (w === 0 || w === 6) return false;
  const m = d.getUTCMonth() + 1, day = d.getUTCDate();
  if ((m === 12 && day >= 25) || (m === 1 && day <= 2)) return false;
  // 1 January on a Friday: the following Monday too; on a weekend: the
  // following Monday and Tuesday (adviser round 1 on the register, 1).
  if (m === 1 && day <= 5) {
    const jan1 = new Date(Date.UTC(d.getUTCFullYear(), 0, 1)).getUTCDay();
    // Friday 1 Jan → Monday 4; Saturday → Monday 3, Tuesday 4; Sunday → Monday 2 (already out), Tuesday 3.
    const off = { 5: [4], 6: [3, 4], 0: [2, 3] }[jan1] ?? [];
    if (off.includes(day)) return false;
  }
  return !holidays(d.getUTCFullYear()).has(iso(d));
}

/** The [n]th working day after [date] ('yyyy-mm-dd'). */
export function addWorkingDays(date, n) {
  let d = new Date(`${String(date).slice(0, 10)}T00:00:00Z`);
  let left = n;
  while (left > 0) {
    d = plusDays(d, 1);
    if (isWorkingDay(iso(d))) left--;
  }
  return iso(d);
}
