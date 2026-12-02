// Shared layout for the focused, header-less checkout pages (/book/:id, /subscribe/:id).
import { Link } from 'react-router-dom';
import { ChevronLeft, Star } from 'lucide-react';
import Logo from './Logo';

export const eyebrow = 'text-[12px] font-semibold uppercase tracking-[0.16em] text-gray-600';

/** Selectable tile (date, time, option). */
export const choice = (on, disabled = false) => `border transition-colors ${
  on ? 'bg-gray-900 border-gray-900 text-white'
    : disabled ? 'border-gray-900/10 text-gray-400 cursor-not-allowed'
    : 'bg-white border-gray-900/25 text-gray-900 hover:border-gray-900'
}`;

export const primaryBtn = 'w-full inline-flex items-center justify-center gap-2 min-h-12 px-6 rounded-full bg-gray-900 text-white text-[15px] font-semibold hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed';

export function CheckoutShell({ backTo, backLabel, aside, children }) {
  return (
    <div className="min-h-screen bg-paper">
      <header className="border-b border-gray-900/10">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" aria-label="Education Naija & Overseas home"><Logo size="sm" /></Link>
          {backTo && (
            <Link to={backTo} className="inline-flex items-center gap-1 min-h-11 text-[14px] font-semibold text-gray-900 underline underline-offset-4 decoration-1">
              <ChevronLeft size={15} aria-hidden="true" /> {backLabel}
            </Link>
          )}
        </div>
      </header>
      <main className="max-w-6xl mx-auto px-5 sm:px-6 py-8 sm:py-12 grid lg:grid-cols-[21rem_1fr] gap-8 lg:gap-12 items-start">
        {aside}
        <div className="min-w-0">{children}</div>
      </main>
    </div>
  );
}

/** Forest summary column: who you are booking and what it costs. */
export function TutorSummary({ tutor, label, rows = [], total }) {
  const name = tutor?.displayName || tutor?.name || 'Tutor';
  const initials = name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
  return (
    <aside className="bg-green-800 text-white p-5 sm:p-7 lg:sticky lg:top-8">
      <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-white/65">{label}</p>
      <div className="mt-4 flex items-center gap-4">
        {tutor?.profilePhoto
          ? <img src={tutor.profilePhoto} alt="" className="w-14 h-14 object-cover shrink-0" />
          : <span className="w-14 h-14 bg-white/15 font-display text-[1.3rem] flex items-center justify-center shrink-0" aria-hidden="true">{tutor ? initials : ''}</span>}
        <div className="min-w-0">
          <p className="font-display text-[1.5rem] leading-tight text-white">{tutor ? name : 'Loading…'}</p>
          {tutor?.rating > 0 && (
            <p className="mt-0.5 inline-flex items-center gap-1 text-[13px] text-white/80">
              <Star size={13} className="text-yellow-400 fill-yellow-400" aria-hidden="true" /> {tutor.rating.toFixed(1)}
              {tutor.reviewCount > 0 && <span className="text-white/60">({tutor.reviewCount})</span>}
            </p>
          )}
        </div>
      </div>
      {tutor?.headline && <p className="hidden lg:block mt-3 text-[14px] leading-relaxed text-white/80">{tutor.headline}</p>}

      {rows.length > 0 && (
        <dl className="hidden lg:block mt-6 text-[14px]">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 py-2.5 border-t border-white/20">
              <dt className="text-white/65">{k}</dt>
              <dd className="text-right text-white">{v}</dd>
            </div>
          ))}
        </dl>
      )}

      {total && (
        <div className="mt-4 lg:mt-6 pt-3 lg:pt-4 border-t border-white/40 flex items-baseline justify-between gap-4 lg:block">
          <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-white/65">{total.label}</p>
          <p className="lg:mt-1 font-display font-light text-[1.9rem] lg:text-[2.5rem] leading-none tabular-nums text-yellow-400">{total.value}</p>
          {total.note && <p className="hidden lg:block mt-2 text-[13px] text-white/70">{total.note}</p>}
        </div>
      )}
    </aside>
  );
}

/** Ruled step indicator. */
export function CheckoutSteps({ steps, step }) {
  return (
    <ol className="grid gap-3 mb-8" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
      {steps.map((label, i) => {
        const n = i + 1;
        const state = step > n ? 'done' : step === n ? 'current' : 'todo';
        return (
          <li key={label} aria-current={state === 'current' ? 'step' : undefined}
            className={`pt-2 border-t-2 ${state === 'todo' ? 'border-gray-900/20' : state === 'done' ? 'border-green-700' : 'border-gray-900'}`}>
            <span className={`block text-[11px] sm:text-[12px] font-semibold uppercase tracking-[0.14em] ${state === 'todo' ? 'text-gray-500' : 'text-gray-600'}`}>
              Step {n}<span className="sr-only">{state === 'done' ? ' (done)' : ''}</span>
            </span>
            <span className={`block text-[13px] sm:text-[15px] leading-tight ${state === 'todo' ? 'text-gray-500' : 'text-gray-900 font-semibold'}`}>{label}</span>
          </li>
        );
      })}
    </ol>
  );
}

/** Panel heading with optional back button. */
export function StepHead({ title, intro, onBack, backLabel = 'Back' }) {
  return (
    <div className="mb-6">
      {onBack && (
        <button type="button" onClick={onBack} className="-ml-1 mb-3 inline-flex items-center gap-1 min-h-11 text-[14px] font-semibold text-gray-700 hover:text-gray-900">
          <ChevronLeft size={16} aria-hidden="true" /> {backLabel}
        </button>
      )}
      <h1 className="font-display font-light text-[2rem] sm:text-[2.5rem] leading-[1.02] tracking-[-0.03em] text-gray-900">{title}</h1>
      {intro && <p className="mt-3 text-[15px] leading-relaxed text-gray-700 max-w-[56ch]">{intro}</p>}
    </div>
  );
}

/** Full-page message (sign-in gate, already-used offer, success). */
export function StatusScreen({ label, title, children, actions }) {
  return (
    <div className="min-h-screen bg-paper">
      <header className="border-b border-gray-900/10">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 h-16 flex items-center">
          <Link to="/" aria-label="Education Naija & Overseas home"><Logo size="sm" /></Link>
        </div>
      </header>
      <main className="max-w-6xl mx-auto px-5 sm:px-6 py-16 sm:py-24">
        <div className="max-w-xl">
          {label && <p className={eyebrow}>{label}</p>}
          <h1 className="mt-4 font-display font-light text-[2.6rem] sm:text-[3.4rem] leading-[0.98] tracking-[-0.035em] text-gray-900">{title}</h1>
          <div className="mt-5 text-[17px] leading-relaxed text-gray-700 space-y-4">{children}</div>
          {actions && <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3">{actions}</div>}
        </div>
      </main>
    </div>
  );
}
