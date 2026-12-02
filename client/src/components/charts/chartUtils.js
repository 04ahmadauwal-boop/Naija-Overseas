// Helpers shared by the dashboard charts. No chart library: plain SVG + HTML.

export const SLOTS = ['var(--viz-1)', 'var(--viz-2)', 'var(--viz-3)', 'var(--viz-4)'];
export const OTHER = 'var(--viz-other)';

const nf = new Intl.NumberFormat('en-NG');
export const fmtNum = (n) => nf.format(Math.round(n || 0));

/** 1,284 · 12.9K · 4.2M */
export function fmtCompact(n) {
  const v = Math.abs(n || 0);
  if (v < 10000) return nf.format(Math.round(n || 0));
  if (v < 1e6) return `${+(n / 1e3).toFixed(v < 1e5 ? 1 : 0)}K`;
  return `${+(n / 1e6).toFixed(1)}M`;
}
export const fmtNaira = (n) => `₦${fmtNum(n)}`;
export const fmtNairaCompact = (n) => `₦${fmtCompact(n)}`;

/** A round axis maximum and evenly spaced ticks. */
export function niceScale(max, count = 4) {
  if (!max || max <= 0) return { max: count, ticks: Array.from({ length: count + 1 }, (_, i) => i) };
  const raw = max / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) || 10 * mag;
  const niceStep = step < 1 ? 1 : step;
  const top = Math.ceil(max / niceStep) * niceStep;
  const ticks = [];
  for (let v = 0; v <= top + 1e-9; v += niceStep) ticks.push(+v.toFixed(6));
  return { max: top, ticks };
}

const pad = (n) => String(n).padStart(2, '0');
export const isoDay = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Day buckets up to a month, weeks up to a quarter, months beyond. */
export function granularityFor(days) {
  if (days <= 31) return 'day';
  if (days <= 120) return 'week';
  return 'month';
}

/**
 * Turn daily rows ({day:'YYYY-MM-DD', key, [field]}) into continuous buckets for the last `days` days,
 * ending today. Missing days count as zero, so gaps are real gaps.
 * Returns [{ id, label, long, values: { [key]: number } }].
 */
export function bucketize(rows, { days, field = 'count', keyOf = (r) => r.key, end = new Date() }) {
  const gran = granularityFor(days);
  const last = new Date(end.getFullYear(), end.getMonth(), end.getDate());
  const first = new Date(last); first.setDate(first.getDate() - days + 1);

  const buckets = [];
  const index = new Map();
  const startOf = (d) => {
    if (gran === 'day') return new Date(d.getFullYear(), d.getMonth(), d.getDate());
    if (gran === 'week') { const s = new Date(d.getFullYear(), d.getMonth(), d.getDate()); s.setDate(s.getDate() - ((s.getDay() + 6) % 7)); return s; } // Monday
    return new Date(d.getFullYear(), d.getMonth(), 1);
  };
  for (let d = new Date(first); d <= last; d.setDate(d.getDate() + 1)) {
    const s = startOf(d);
    const id = isoDay(s);
    if (!index.has(id)) {
      const label = gran === 'month' ? MONTHS[s.getMonth()] : `${s.getDate()} ${MONTHS[s.getMonth()]}`;
      const long = gran === 'month'
        ? `${MONTHS[s.getMonth()]} ${s.getFullYear()}`
        : gran === 'week' ? `Week of ${s.getDate()} ${MONTHS[s.getMonth()]} ${s.getFullYear()}`
        : s.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
      const b = { id, label, long, values: {} };
      index.set(id, b);
      buckets.push(b);
    }
    index.get(id).dayIds = [...(index.get(id).dayIds || []), isoDay(d)];
  }
  const dayToBucket = new Map();
  buckets.forEach((b) => b.dayIds.forEach((d) => dayToBucket.set(d, b)));
  for (const r of rows || []) {
    const b = dayToBucket.get(r.day);
    if (!b) continue;
    const k = keyOf(r);
    b.values[k] = (b.values[k] || 0) + (r[field] || 0);
  }
  buckets.forEach((b) => delete b.dayIds);
  return buckets;
}

/** Client-side daily rows from a list of records with a date field (for role dashboards). */
export function rowsFromRecords(records, { dateOf = (r) => r.createdAt, keyOf = () => 'all', valueFn = () => 1 } = {}) {
  const map = new Map();
  for (const r of records || []) {
    const raw = dateOf(r);
    if (!raw) continue;
    const d = new Date(raw);
    if (Number.isNaN(+d)) continue;
    const day = isoDay(d);
    const key = keyOf(r);
    const id = `${day}|${key}`;
    const row = map.get(id) || { day, key, count: 0, total: 0 };
    row.count += 1;
    row.total += Number(valueFn(r)) || 0;
    map.set(id, row);
  }
  return [...map.values()];
}

/** Percentage change for stat deltas; null when there is nothing to compare with. */
export function pctChange(value, previous) {
  if (!previous) return null;
  return ((value - previous) / previous) * 100;
}
