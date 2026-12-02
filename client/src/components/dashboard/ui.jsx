// Shared building blocks for every signed-in area, so dashboards read like the rest of the site:
// ruled white panels instead of shadow cards, plain status text instead of pill badges,
// ruled numbers instead of icon stat tiles, ink pill buttons, sentence-case copy.

/* ── Class strings ─────────────────────────────────────────────── */
export const eyebrow = 'text-[12px] font-semibold uppercase tracking-[0.16em] text-gray-600';
export const label = 'block text-[13px] font-semibold text-gray-800 mb-1.5';
export const input = 'w-full bg-white border border-gray-900/20 px-3 py-2.5 text-[14px] text-gray-900 placeholder:text-gray-500 focus:outline-none focus:border-gray-900 transition-colors';
export const btn = 'inline-flex items-center justify-center gap-2 min-h-11 px-5 rounded-full bg-gray-900 text-white text-[14px] font-semibold hover:bg-green-700 transition-colors disabled:opacity-60 disabled:cursor-not-allowed';
export const btnOutline = 'inline-flex items-center justify-center gap-2 min-h-11 px-5 rounded-full border border-gray-900 text-gray-900 text-[14px] font-semibold hover:bg-gray-900 hover:text-white transition-colors disabled:opacity-60 disabled:cursor-not-allowed';
export const btnSm = 'inline-flex items-center justify-center gap-1.5 min-h-9 px-4 rounded-full bg-gray-900 text-white text-[13px] font-semibold hover:bg-green-700 transition-colors disabled:opacity-60 disabled:cursor-not-allowed';
export const btnSmOutline = 'inline-flex items-center justify-center gap-1.5 min-h-9 px-4 rounded-full border border-gray-900/30 text-gray-900 text-[13px] font-semibold hover:border-gray-900 transition-colors disabled:opacity-60 disabled:cursor-not-allowed';
export const link = 'inline-flex items-center gap-1 text-[14px] font-semibold text-gray-900 underline underline-offset-4 decoration-1 hover:decoration-2';
export const linkDanger = 'inline-flex items-center gap-1 text-[13px] font-semibold text-red-700 underline underline-offset-4 decoration-1 hover:decoration-2';
export const box = 'bg-white border border-gray-900/10';

/* ── Headings ──────────────────────────────────────────────────── */
export function SectionTitle({ children, action, note, as: Tag = 'h2' }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2 mb-4">
      <div className="min-w-0">
        <Tag className="font-display text-[1.5rem] sm:text-[1.65rem] leading-none tracking-[-0.02em] text-gray-900">{children}</Tag>
        {note && <p className="mt-1.5 text-[14px] text-gray-600">{note}</p>}
      </div>
      {action}
    </div>
  );
}

/* ── Containers ────────────────────────────────────────────────── */
/** White panel with a ruled header row. */
export function Panel({ title, action, children, className = '', bodyClass = 'p-5' }) {
  return (
    <section className={`${box} ${className}`}>
      {(title || action) && (
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-gray-900/10">
          {title && <h3 className="text-[15px] font-semibold text-gray-900">{title}</h3>}
          {action}
        </div>
      )}
      <div className={bodyClass}>{children}</div>
    </section>
  );
}

/** Plain empty state: what is missing, why, and one way forward. No illustration. */
export function Empty({ title, children, action, className = '' }) {
  return (
    <div className={`${box} px-5 py-8 sm:px-8 ${className}`}>
      <p className="text-[16px] font-semibold text-gray-900">{title}</p>
      {children && <p className="mt-1.5 text-[14px] text-gray-700 max-w-[60ch]">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Loading({ children = 'Loading…' }) {
  return <p className="py-8 text-[14px] text-gray-600" role="status">{children}</p>;
}

/* ── Filters ───────────────────────────────────────────────────── */
/** Underlined filter row. options: [[value, label, count?], …] */
export function FilterTabs({ value, onChange, options, label: aria = 'Filter' }) {
  return (
    <div role="tablist" aria-label={aria} className="flex flex-wrap gap-x-1 border-b border-gray-900/15">
      {options.map(([v, l, n]) => {
        const on = v === value;
        return (
          <button key={v} type="button" role="tab" aria-selected={on} onClick={() => onChange(v)}
            className={`-mb-px min-h-10 px-3 text-[14px] border-b-2 transition-colors ${on ? 'border-gray-900 text-gray-900 font-semibold' : 'border-transparent text-gray-600 hover:text-gray-900'}`}>
            {l}{n ? <span className="ml-1.5 tabular-nums text-gray-500">{n}</span> : null}
          </button>
        );
      })}
    </div>
  );
}

/** Choice buttons for multi/single select (subjects, levels, durations). */
export function Chip({ on, onClick, children }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on}
      className={`min-h-9 px-3 text-[13px] border transition-colors ${on ? 'bg-gray-900 border-gray-900 text-white font-semibold' : 'bg-white border-gray-900/20 text-gray-800 hover:border-gray-900'}`}>
      {children}
    </button>
  );
}

/** On/off switch with a visible label. */
export function Toggle({ on, onChange, children, hint }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <p className="text-[14px] font-semibold text-gray-900">{children}</p>
        {hint && <p className="text-[13px] text-gray-600">{hint}</p>}
      </div>
      <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)}
        className={`relative w-11 h-6 rounded-full shrink-0 transition-colors ${on ? 'bg-gray-900' : 'bg-gray-300'}`}>
        <span className="sr-only">{children}</span>
        <span className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${on ? 'translate-x-5' : ''}`} />
      </button>
    </div>
  );
}

/** Centred modal with a ruled header. */
export function Modal({ title, onClose, children, width = 'max-w-lg' }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className={`relative bg-white shadow-2xl w-full ${width} max-h-[90vh] overflow-y-auto`}>
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-gray-900/10 sticky top-0 bg-white z-10">
          <h2 className="font-display text-[1.35rem] leading-tight text-gray-900">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="w-9 h-9 -mr-2 flex items-center justify-center text-gray-500 hover:text-gray-900">
            <span aria-hidden="true" className="text-[22px] leading-none">×</span>
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

/* ── Status ────────────────────────────────────────────────────── */
const TONE_DOT = {
  success: 'bg-green-600',
  warning: 'bg-yellow-400',
  critical: 'bg-red-600',
  info: 'bg-blue-500',
  neutral: 'bg-gray-400',
};

/** Status as words with a small dot — not a coloured pill. */
export function Status({ tone = 'neutral', children, className = '' }) {
  return (
    <span className={`inline-flex items-center gap-1.5 text-[13px] font-semibold text-gray-800 whitespace-nowrap ${className}`}>
      <span className={`w-2 h-2 rounded-full shrink-0 ${TONE_DOT[tone] || TONE_DOT.neutral}`} aria-hidden="true" />
      {children}
    </span>
  );
}

const STATUS_TONE = {
  confirmed: 'success', completed: 'success', approved: 'success', admitted: 'success', paid: 'success', active: 'success', live: 'success', published: 'success', verified: 'success',
  pending: 'warning', submitted: 'warning', 'in-review': 'info', under_review: 'info', in_review: 'info', processing: 'info', scheduled: 'info', changes_requested: 'warning', 'documents-requested': 'warning', draft: 'neutral',
  cancelled: 'critical', rejected: 'critical', failed: 'critical', suspended: 'critical', expired: 'neutral', inactive: 'neutral',
};
const humanize = (s = '') => String(s).replace(/[-_]+/g, ' ').replace(/^\w/, (c) => c.toUpperCase());

/** Status from a raw value such as 'pending' or 'under_review'. */
export function StatusText({ status, label: text }) {
  return <Status tone={STATUS_TONE[status] || 'neutral'}>{text || humanize(status || 'pending')}</Status>;
}

/* ── Numbers ───────────────────────────────────────────────────── */
/** Ruled numbers (replaces icon stat tiles). items: [{ label, value, note?, onClick? }] */
export function Figures({ items, cols }) {
  const grid = cols || (items.length >= 4 ? 'grid-cols-2 lg:grid-cols-4' : items.length === 3 ? 'grid-cols-3' : 'grid-cols-2');
  return (
    <ul className={`grid ${grid} gap-x-6 gap-y-6`}>
      {items.map(({ label: l, value, note, onClick }) => {
        const inner = (
          <>
            <span className="block font-display text-[2.1rem] sm:text-[2.5rem] leading-none tracking-[-0.03em] text-gray-900 tabular-nums group-hover:text-green-700 transition-colors">{value}</span>
            <span className="block mt-2 text-[13px] font-semibold text-gray-800 leading-snug">{l}</span>
            {note && <span className="block mt-0.5 text-[12.5px] text-gray-600">{note}</span>}
          </>
        );
        return (
          <li key={l} className="pt-3 border-t border-gray-900">
            {onClick
              ? <button type="button" onClick={onClick} className="group block w-full text-left">{inner}</button>
              : inner}
          </li>
        );
      })}
    </ul>
  );
}

/** Label / value rows separated by rules. rows: [[label, value], …] */
export function Facts({ rows }) {
  return (
    <dl>
      {rows.filter(Boolean).map(([k, v]) => (
        <div key={k} className="flex items-baseline justify-between gap-4 py-2.5 border-b border-gray-900/10 last:border-0">
          <dt className="text-[13px] text-gray-600">{k}</dt>
          <dd className="text-[14px] font-semibold text-gray-900 text-right">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** A note from a person (school, counsellor, admin) set off with a marigold rule. */
export function Note({ from, children, className = '' }) {
  return (
    <div className={`border-l-[3px] border-yellow-400 bg-paper pl-4 pr-3 py-3 ${className}`}>
      {from && <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-gray-600">{from}</p>}
      <div className={`${from ? 'mt-1 ' : ''}text-[14px] text-gray-900 whitespace-pre-wrap`}>{children}</div>
    </div>
  );
}
