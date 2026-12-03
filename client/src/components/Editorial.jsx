import { useState } from 'react';
import { Plus, Minus } from 'lucide-react';

/*
 * Shared editorial building blocks — the same patterns as the home page, so inner
 * pages read as one site: big serif "Title /" headings, ruled lists instead of
 * icon cards, ruled numbers instead of stat tiles, a ruled accordion for FAQs.
 */

const wrap = 'max-w-7xl mx-auto px-5 sm:px-6 lg:px-8';

export function Section({ tone = 'paper', id, className = '', children, ...rest }) {
  const bg = {
    paper: 'bg-paper',
    deep: 'bg-paper-deep',
    white: 'bg-white border-t border-gray-900/10',
    forest: 'bg-green-800 text-white',
    ink: 'bg-gray-950 text-white',
  }[tone];
  return (
    <section id={id} className={`${bg} ph-sec py-16 sm:py-20 lg:py-28 ${className}`} {...rest}>
      <div className={wrap}>{children}</div>
    </section>
  );
}

export function SectionHead({ title, label, intro, dark = false, children }) {
  return (
    <header className="ph-head grid lg:grid-cols-12 gap-x-10 gap-y-5 mb-10 lg:mb-14">
      <div className="lg:col-span-7 flex flex-wrap items-baseline gap-x-5 gap-y-2">
        <h2 className={`font-display font-light text-[2.4rem] sm:text-[3.1rem] lg:text-[4rem] leading-[0.98] tracking-[-0.035em] ${dark ? 'text-white' : 'text-gray-900'}`}>
          {title} <span className={dark ? 'text-white/35' : 'text-gray-400'} aria-hidden="true">/</span>
        </h2>
        {label && <span className={`text-[12px] font-semibold uppercase tracking-[0.18em] ${dark ? 'text-white/70' : 'text-gray-600'}`}>{label}</span>}
      </div>
      {(intro || children) && (
        <div className="lg:col-span-5 lg:pt-3">
          {intro && <p className={`text-[17px] leading-relaxed max-w-[52ch] ${dark ? 'text-white/80' : 'text-gray-700'}`}>{intro}</p>}
          {children}
        </div>
      )}
    </header>
  );
}

/** Title + description items separated by rules (replaces icon-tile cards). */
export function RuledList({ items, cols = 3, dark = false }) {
  const grid = { 1: '', 2: 'sm:grid-cols-2', 3: 'sm:grid-cols-2 lg:grid-cols-3' }[cols];
  return (
    <div className={`ph-rl grid ${grid} gap-x-10 gap-y-10`}>
      {items.map(({ title, desc, meta }) => (
        <div key={title} className={`pt-4 max-md:pt-2.5 border-t ${dark ? 'border-white/25' : 'border-gray-900/25'}`}>
          {meta && <p className={`text-[12px] font-semibold uppercase tracking-[0.14em] mb-2 ${dark ? 'text-white/60' : 'text-gray-600'}`}>{meta}</p>}
          <h3 className={`text-[17px] font-semibold ${dark ? 'text-white' : 'text-gray-900'}`}>{title}</h3>
          <p className={`ph-clamp2 mt-2 max-md:mt-1 text-[15px] leading-relaxed ${dark ? 'text-white/75' : 'text-gray-700'}`}>{desc}</p>
        </div>
      ))}
    </div>
  );
}

/** Large numbers on ink rules (replaces coloured stat tiles and progress bars). */
export function NumberRow({ items, cols = 4, dark = false, size = 'lg' }) {
  const grid = { 2: 'grid-cols-2', 3: 'grid-cols-2 lg:grid-cols-3', 4: 'grid-cols-2 lg:grid-cols-4' }[cols];
  const num = size === 'lg' ? 'text-[2.75rem] sm:text-[3.5rem]' : 'text-[2.25rem] sm:text-[2.75rem]';
  return (
    <dl className={`grid ${grid} gap-x-8 gap-y-8`}>
      {items.map(({ value, label, sub }) => (
        <div key={label} className={`pt-4 border-t flex flex-col-reverse ${dark ? 'border-white/40' : 'border-gray-900'}`}>
          <dt className={`mt-2 text-[15px] ${dark ? 'text-white/80' : 'text-gray-700'}`}>
            {label}
            {sub && <span className={`block text-[13px] ${dark ? 'text-white/60' : 'text-gray-500'}`}>{sub}</span>}
          </dt>
          <dd className={`font-display font-light ${num} leading-none tracking-[-0.03em] tabular-nums ${dark ? 'text-white' : 'text-gray-900'}`}>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Ordered process — the numbers carry meaning here (it is a sequence). */
export function Steps({ items }) {
  return (
    <ol className="grid sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-10">
      {items.map(({ title, desc, time }, i) => (
        <li key={title} className="pt-4 max-md:pt-2.5 border-t border-gray-900">
          <div className="flex items-baseline justify-between gap-3">
            <span className="font-display font-light text-[2.5rem] leading-none text-gray-900 tabular-nums">{i + 1}</span>
            {time && <span className="text-[12px] font-semibold uppercase tracking-[0.14em] text-gray-600">{time}</span>}
          </div>
          <h3 className="mt-4 max-md:mt-1 text-[17px] font-semibold text-gray-900">{title}</h3>
          <p className="ph-clamp2 mt-2 max-md:mt-1 text-[15px] leading-relaxed text-gray-700">{desc}</p>
        </li>
      ))}
    </ol>
  );
}

/** One large featured quote, then a ruled grid of the rest. */
export function Quotes({ items }) {
  if (!items?.length) return null;
  const [first, ...rest] = items;
  return (
    <>
      <figure className="grid lg:grid-cols-12 gap-x-12 mb-16">
        <blockquote className="lg:col-span-9 border-l-4 border-yellow-400 pl-6 sm:pl-10 max-md:pl-3!">
          <p className="ph-quote font-display text-[1.6rem] sm:text-[2.2rem] lg:text-[2.6rem] leading-[1.15] tracking-[-0.02em] text-gray-900">“{first.text}”</p>
        </blockquote>
        <figcaption className="lg:col-span-3 mt-6 lg:mt-0 lg:self-end pl-6 sm:pl-10 lg:pl-0 max-md:pl-4! text-[15px] text-gray-700">
          <span className="block font-semibold text-gray-900">{first.name}</span>
          {first.role}
        </figcaption>
      </figure>
      <div className="ph-scroll grid sm:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-10">
        {rest.map((t) => (
          <figure key={t.name} className="pt-4 border-t border-gray-900/25">
            {t.meta && <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-gray-600">{t.meta}</p>}
            <blockquote className="mt-3 text-[16px] leading-relaxed text-gray-800">“{t.text}”</blockquote>
            <figcaption className="mt-4 text-[14px] text-gray-700">
              <span className="font-semibold text-gray-900">{t.name}</span> — {t.role}
            </figcaption>
          </figure>
        ))}
      </div>
    </>
  );
}

function FAQItem({ q, a, id }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-gray-900/20">
      <h3>
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls={id}
          className="w-full flex items-start justify-between gap-6 py-5 text-left max-md:gap-3 max-md:py-3">
          <span className="font-display text-[1.2rem] sm:text-[1.35rem] leading-snug text-gray-900">{q}</span>
          <span className="mt-1 w-8 h-8 shrink-0 rounded-full border border-gray-900 flex items-center justify-center">
            {open ? <Minus size={14} /> : <Plus size={14} />}
          </span>
        </button>
      </h3>
      <div id={id} hidden={!open} className="pb-6 pr-14 max-md:pb-3 max-md:pr-2 text-[16px] leading-relaxed text-gray-700 max-w-[62ch]">{a}</div>
    </div>
  );
}

/** Questions / — heading column + ruled accordion. */
export function FAQBlock({ items, intro, action, idPrefix = 'faq' }) {
  return (
    <div className="grid lg:grid-cols-12 gap-x-12 gap-y-10">
      <div className="lg:col-span-4">
        <h2 className="font-display font-light text-[2.4rem] sm:text-[3.1rem] leading-[0.98] tracking-[-0.035em] text-gray-900">
          Questions <span className="text-gray-400" aria-hidden="true">/</span>
        </h2>
        {intro && <p className="ph-hide mt-5 text-[17px] text-gray-700 max-w-[34ch]">{intro}</p>}
        {action && <div className="mt-6">{action}</div>}
      </div>
      <div className="lg:col-span-8 border-t border-gray-900/20">
        {items.map((f, i) => <FAQItem key={f.q} id={`${idPrefix}-${i}`} {...f} />)}
      </div>
    </div>
  );
}

export const pillPrimary = 'inline-flex items-center gap-2 h-12 px-6 rounded-full bg-gray-900 text-white text-[15px] font-semibold hover:bg-green-700 transition-colors';
export const pillOutline = 'inline-flex items-center gap-2 h-11 px-5 rounded-full border border-gray-900 text-[15px] font-semibold text-gray-900 hover:bg-gray-900 hover:text-white transition-colors';
export const pillMarigold = 'inline-flex items-center gap-2 h-12 px-6 rounded-full bg-yellow-400 text-gray-900 text-[15px] font-semibold hover:bg-white transition-colors';
export const textLink = 'min-h-11 inline-flex items-center text-[15px] font-semibold underline underline-offset-4 decoration-1 hover:decoration-2';
