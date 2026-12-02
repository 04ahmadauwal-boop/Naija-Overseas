// Dashboard chart kit — plain SVG/HTML, themed by the --viz-* variables in index.css.
// Rules followed: thin marks (≤24px bars, 4px rounded data-end, square at baseline),
// 2px surface gaps between stacked segments, hairline solid grid, legend for ≥2 series,
// hover + keyboard tooltip, and a table view for every chart.
import { useEffect, useId, useRef, useState } from 'react';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { SLOTS, OTHER, fmtNum, fmtCompact, niceScale, pctChange } from './chartUtils';

/* ── layout helpers ─────────────────────────────────────────────── */

function useWidth() {
  const ref = useRef(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    if (!ref.current) return undefined;
    const ro = new ResizeObserver(([e]) => setW(Math.floor(e.contentRect.width)));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

/** Path for a bar with 4px rounded top corners and a square base. */
function barPath(x, y, w, h, r = 4) {
  if (h <= 0 || w <= 0) return '';
  const rr = Math.min(r, w / 2, h);
  return `M${x},${y + h}V${y + rr}Q${x},${y} ${x + rr},${y}H${x + w - rr}Q${x + w},${y} ${x + w},${y + rr}V${y + h}Z`;
}

export const vizEyebrow = 'font-sans text-[12px] font-semibold uppercase tracking-[0.16em] text-gray-600';

/* ── Range filter (one row, above everything it scopes) ─────────── */

export function RangeTabs({ value, onChange, options = [[7, '7 days'], [30, '30 days'], [90, '90 days'], [365, '12 months']], label = 'Date range' }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex border border-gray-900/20 bg-white p-0.5">
      {options.map(([v, l]) => {
        const on = v === value;
        return (
          <button key={v} type="button" role="radio" aria-checked={on} onClick={() => onChange(v)}
            className={`min-h-10 px-3.5 text-[13px] font-semibold transition-colors ${on ? 'bg-gray-900 text-white' : 'text-gray-700 hover:bg-paper-deep'}`}>
            {l}
          </button>
        );
      })}
    </div>
  );
}

/* ── Card with chart/table toggle ───────────────────────────────── */

export function ChartCard({ title, subtitle, table, children, empty, emptyText = 'Nothing in this period yet.', footnote, className = '', busy = false }) {
  const [view, setView] = useState('chart');
  const id = useId();
  return (
    <section aria-labelledby={`${id}-t`} className={`bg-white border border-gray-900/10 p-5 sm:p-6 flex flex-col ${className}`}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 id={`${id}-t`} className="font-sans text-[15px] font-semibold text-gray-900">{title}</h3>
          {subtitle && <p className="mt-0.5 text-[13px] text-gray-600">{subtitle}</p>}
        </div>
        {table && !empty && (
          <div className="flex shrink-0 text-[12px] font-semibold" role="group" aria-label={`${title}: view`}>
            {['chart', 'table'].map((v) => (
              <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)}
                className={`min-h-9 px-2.5 capitalize border-b-2 transition-colors ${view === v ? 'border-gray-900 text-gray-900' : 'border-transparent text-gray-500 hover:text-gray-900'}`}>
                {v}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className={`mt-5 flex-1 transition-opacity ${busy ? 'opacity-50' : ''}`} aria-busy={busy}>
        {empty ? (
          <p className="py-10 text-center text-[14px] text-gray-600">{emptyText}</p>
        ) : view === 'table' && table ? (
          <DataTable {...table} />
        ) : children}
      </div>
      {footnote && <p className="mt-4 text-[12px] leading-relaxed text-gray-500">{footnote}</p>}
    </section>
  );
}

export function DataTable({ columns, rows, caption }) {
  return (
    <div className="max-h-72 overflow-auto">
      <table className="w-full text-[13px]">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead className="sticky top-0 bg-white">
          <tr className="border-b border-gray-900">
            {columns.map((c, i) => (
              <th key={c.key} scope="col" className={`py-2 font-semibold text-gray-700 ${i ? 'text-right pl-3' : 'text-left'}`}>{c.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, ri) => (
            <tr key={ri} className="border-b border-gray-900/10">
              {columns.map((c, i) => (
                <td key={c.key} className={`py-1.5 ${i ? 'text-right pl-3 tabular-nums text-gray-900' : 'text-gray-700'}`}>
                  {c.format ? c.format(r[c.key]) : r[c.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ── Legend ─────────────────────────────────────────────────────── */

export function Legend({ series, kind = 'rect' }) {
  if (!series || series.length < 2) return null;
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-[13px] text-gray-700">
      {series.map((s, i) => (
        <li key={s.key} className="inline-flex items-center gap-2">
          {kind === 'line'
            ? <span className="w-4 h-[2px] rounded-full" style={{ background: s.color || SLOTS[i] }} aria-hidden="true" />
            : <span className="w-2.5 h-2.5 rounded-[2px]" style={{ background: s.color || SLOTS[i] }} aria-hidden="true" />}
          {s.label}
        </li>
      ))}
    </ul>
  );
}

/* ── Column chart (stacked when there are several series) ──────── */

/**
 * buckets: [{ id, label, long, values: { [seriesKey]: number } }]
 * series:  [{ key, label }]  — colour follows array position (slot order), never rank.
 */
export function ColumnChart({ buckets, series, format = fmtNum, axisFormat = fmtCompact, height = 200, label }) {
  const [ref, width] = useWidth();
  const [active, setActive] = useState(null);
  const colored = series.map((s, i) => ({ ...s, color: s.color || SLOTS[i] || OTHER }));

  const totals = buckets.map((b) => colored.reduce((s, c) => s + (b.values[c.key] || 0), 0));
  const { max, ticks } = niceScale(Math.max(...totals, 0));
  const labelW = Math.max(28, axisFormat(max).length * 7 + 8);
  const m = { top: 8, right: 4, bottom: 26, left: labelW };
  const plotW = Math.max(0, width - m.left - m.right);
  const plotH = height;
  const n = buckets.length || 1;
  const band = plotW / n;
  const barW = Math.max(2, Math.min(24, band * 0.62, band - 2));
  const y = (v) => m.top + plotH - (v / max) * plotH;
  const maxLabels = Math.max(2, Math.floor(plotW / 64));
  const step = Math.ceil(n / maxLabels);

  const onKey = (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); setActive((a) => Math.min(n - 1, a == null ? 0 : a + 1)); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); setActive((a) => Math.max(0, a == null ? n - 1 : a - 1)); }
    if (e.key === 'Escape') setActive(null);
  };

  const tip = active != null ? buckets[active] : null;
  const tipX = active != null ? m.left + band * active + band / 2 : 0;

  return (
    <div className="space-y-4">
      <Legend series={colored} />
      <div ref={ref} className="relative">
        {width > 0 && (
          <svg width={width} height={plotH + m.top + m.bottom} role="img" tabIndex={0}
            aria-label={`${label || 'Chart'}. Use left and right arrow keys to read each period.`}
            onKeyDown={onKey} onFocus={() => setActive((a) => a ?? n - 1)} onBlur={() => setActive(null)}
            onPointerLeave={() => setActive(null)} className="block outline-none focus-visible:ring-2 focus-visible:ring-gray-900/40">
            {ticks.map((t) => (
              <g key={t}>
                <line x1={m.left} x2={width - m.right} y1={y(t)} y2={y(t)} stroke={t === 0 ? 'var(--viz-axis)' : 'var(--viz-grid)'} strokeWidth="1" shapeRendering="crispEdges" />
                <text x={m.left - 8} y={y(t)} dy="0.32em" textAnchor="end" className="fill-gray-600 text-[11px] tabular-nums">{axisFormat(t)}</text>
              </g>
            ))}
            {active != null && <rect x={m.left + band * active} y={m.top} width={band} height={plotH} fill="var(--viz-grid)" opacity="0.6" />}
            {buckets.map((b, i) => {
              const x = m.left + band * i + (band - barW) / 2;
              let base = y(0);
              const visible = colored.filter((c) => (b.values[c.key] || 0) > 0);
              return (
                <g key={b.id}>
                  {visible.map((c, si) => {
                    const v = b.values[c.key];
                    const full = y(0) - y(v);
                    const gap = si > 0 ? 2 : 0;
                    const h = Math.max(0, full - gap);
                    const top = base - gap - h;
                    base = top;
                    const isTop = si === visible.length - 1;
                    return isTop
                      ? <path key={c.key} d={barPath(x, top, barW, h)} fill={c.color} />
                      : <rect key={c.key} x={x} y={top} width={barW} height={h} fill={c.color} />;
                  })}
                  {i % step === 0 && (
                    <text x={m.left + band * i + band / 2} y={m.top + plotH + 18} textAnchor="middle" className="fill-gray-600 text-[11px]">{b.label}</text>
                  )}
                  <rect x={m.left + band * i} y={m.top} width={band} height={plotH + m.bottom} fill="transparent"
                    onPointerEnter={() => setActive(i)} onPointerDown={() => setActive(i)} />
                </g>
              );
            })}
          </svg>
        )}
        {tip && (
          <div role="status" className="pointer-events-none absolute z-10 top-0 min-w-40 bg-white border border-gray-900/15 shadow-lg px-3 py-2.5 text-[13px]"
            style={tipX + band / 2 + 180 < width ? { left: tipX + band / 2 + 8 } : { left: Math.max(0, tipX - band / 2 - 176) }}>
            <p className="text-[12px] text-gray-600">{tip.long}</p>
            <ul className="mt-1.5 space-y-1">
              {colored.map((c) => (
                <li key={c.key} className="flex items-center gap-2">
                  <span className="w-3 h-[2px] shrink-0" style={{ background: c.color }} aria-hidden="true" />
                  <span className="font-semibold text-gray-900 tabular-nums">{format(tip.values[c.key] || 0)}</span>
                  <span className="text-gray-600 truncate">{c.label}</span>
                </li>
              ))}
              {colored.length > 1 && (
                <li className="pt-1 mt-1 border-t border-gray-900/10 flex gap-2">
                  <span className="font-semibold text-gray-900 tabular-nums">{format(totals[active])}</span>
                  <span className="text-gray-600">total</span>
                </li>
              )}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

/** Table rows/columns for a ColumnChart, so every chart has a table twin. */
export function columnTable(buckets, series, format = fmtNum) {
  const columns = [{ key: 'period', label: 'Period' }, ...series.map((s) => ({ key: s.key, label: s.label, format })),
    ...(series.length > 1 ? [{ key: '__total', label: 'Total', format }] : [])];
  const rows = buckets.map((b) => {
    const r = { period: b.long };
    let t = 0;
    series.forEach((s) => { r[s.key] = b.values[s.key] || 0; t += r[s.key]; });
    r.__total = t;
    return r;
  });
  return { columns, rows };
}

/* ── Ranked horizontal bars (one series → one colour) ─────────── */

export function BarList({ items, format = fmtNum, color = SLOTS[0] }) {
  const max = Math.max(...items.map((i) => i.value), 0) || 1;
  return (
    <ul className="space-y-3">
      {items.map((it) => (
        <li key={it.label} className="grid grid-cols-[minmax(0,9rem)_1fr] sm:grid-cols-[minmax(0,11rem)_1fr] items-center gap-3">
          <span className="text-[13px] text-gray-800 truncate" title={it.label}>{it.label}</span>
          <span className="flex items-center gap-2 min-w-0">
            <span className="h-3 rounded-r-[4px] shrink-0" style={{ width: `${Math.max(2, (it.value / max) * 100)}%`, maxWidth: 'calc(100% - 3.5rem)', background: color }} aria-hidden="true" />
            <span className="text-[13px] font-semibold text-gray-900 tabular-nums">{format(it.value)}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

/* ── Part-to-whole: thin segmented bar + legend with numbers ──── */

export function SegmentedBar({ parts, format = fmtNum, label }) {
  const total = parts.reduce((s, p) => s + p.value, 0);
  const colored = parts.map((p, i) => ({ ...p, color: p.color || SLOTS[i] || OTHER }));
  if (!total) return <p className="text-[14px] text-gray-600">No data yet.</p>;
  const shown = colored.filter((p) => p.value > 0);
  return (
    <div>
      <div className="flex gap-[2px] h-2" role="img"
        aria-label={`${label ? `${label}: ` : ''}${colored.map((p) => `${p.label} ${format(p.value)} (${Math.round((p.value / total) * 100)}%)`).join(', ')}`}>
        {shown.map((p, i) => (
          <span key={p.label} className={`h-full ${i === 0 ? 'rounded-l-full' : ''} ${i === shown.length - 1 ? 'rounded-r-full' : ''}`}
            style={{ flexGrow: p.value, flexBasis: 0, background: p.color }} title={`${p.label}: ${format(p.value)}`} />
        ))}
      </div>
      <ul className="mt-4 space-y-2">
        {colored.map((p) => (
          <li key={p.label} className="flex items-center gap-2.5 text-[13px]">
            <span className="w-2.5 h-2.5 rounded-[2px] shrink-0" style={{ background: p.color }} aria-hidden="true" />
            <span className="flex-1 text-gray-800 truncate">{p.label}</span>
            <span className="font-semibold text-gray-900 tabular-nums">{format(p.value)}</span>
            <span className="w-10 text-right text-gray-600 tabular-nums">{Math.round((p.value / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ── Stat tile: label · value · delta · sparkline ─────────────── */

export function Sparkline({ values, width = 96, height = 28 }) {
  if (!values || values.length < 2 || values.every((v) => !v)) return null;
  const max = Math.max(...values) || 1;
  const pts = values.map((v, i) => [(i / (values.length - 1)) * (width - 6) + 3, height - 3 - (v / max) * (height - 6)]);
  const last = pts[pts.length - 1];
  return (
    <svg width={width} height={height} aria-hidden="true" className="block">
      <polyline points={pts.map((p) => p.join(',')).join(' ')} fill="none" stroke="var(--viz-muted)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={last[0]} cy={last[1]} r="4" fill="var(--viz-1)" stroke="var(--color-surface)" strokeWidth="2" />
    </svg>
  );
}

export function StatTile({ label, value, format = fmtNum, previous, upIsGood = true, periodLabel, trend, note }) {
  const change = previous == null ? null : pctChange(value, previous);
  const dir = change == null || Math.abs(change) < 0.5 ? 0 : change > 0 ? 1 : -1;
  const good = dir === 0 ? null : (dir > 0) === upIsGood;
  return (
    <div className="bg-white border border-gray-900/10 p-5 flex flex-col">
      <p className="text-[13px] font-semibold text-gray-700">{label}</p>
      <div className="mt-3 flex items-end justify-between gap-3">
        <p className="text-[2rem] leading-none font-semibold tracking-[-0.02em] text-gray-900">{format(value)}</p>
        <Sparkline values={trend} />
      </div>
      <p className="mt-3 text-[12.5px] text-gray-600 min-h-[1.2em]">
        {change == null ? (note || (previous === 0 && value > 0 ? `New this period${periodLabel ? ` · ${periodLabel}` : ''}` : periodLabel || '')) : (
          <>
            <span className="inline-flex items-center gap-0.5 font-semibold" style={{ color: good == null ? undefined : good ? 'var(--viz-up)' : 'var(--viz-down)' }}>
              {dir > 0 ? <ArrowUpRight size={14} aria-hidden="true" /> : dir < 0 ? <ArrowDownRight size={14} aria-hidden="true" /> : null}
              {dir > 0 ? '+' : ''}{Math.round(change)}%
            </span>{' '}vs previous {periodLabel || 'period'}
          </>
        )}
      </p>
    </div>
  );
}

/* ── Meter: progress toward a whole ───────────────────────────── */

export function Meter({ value, max = 100, label, format = (v) => `${Math.round(v)}%` }) {
  const pct = Math.max(0, Math.min(100, (value / (max || 1)) * 100));
  return (
    <div>
      {label && (
        <div className="flex justify-between text-[13px] mb-1.5">
          <span className="text-gray-700">{label}</span>
          <span className="font-semibold text-gray-900 tabular-nums">{format(value)}</span>
        </div>
      )}
      <div className="h-2 rounded-full overflow-hidden" style={{ background: 'var(--viz-grid)' }}
        role="meter" aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} aria-label={label}>
        <div className="h-full rounded-full" style={{ width: `${pct}%`, background: 'var(--viz-1)' }} />
      </div>
    </div>
  );
}
