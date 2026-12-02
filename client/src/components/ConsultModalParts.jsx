// Shared chrome for the "Book a consultation" pop-up (Study Abroad + country pages).

const INCLUDED = (country) => [
  country ? `A shortlist of ${country} universities` : 'A personalised university shortlist',
  'Scholarships you qualify for',
  'Visa requirements review',
  'Application strategy session',
  'A reply within 48 hours',
];

/** Left column on desktop: what the consultation includes and what it costs. */
export function ConsultAside({ country }) {
  return (
    <aside className="hidden md:flex flex-col w-64 lg:w-72 shrink-0 bg-green-800 text-white p-7">
      <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-white/65">Consultation</p>
      <h2 className="mt-3 font-display font-light text-[2rem] leading-[1.02] tracking-[-0.02em] text-white">
        {country ? <>Study in <span className="italic">{country}</span></> : 'Book your consultation'}
      </h2>
      <p className="mt-2 text-[14px] text-white/75">With a senior admissions counsellor.</p>

      <p className="mt-8 text-[12px] font-semibold uppercase tracking-[0.16em] text-white/65">What’s included</p>
      <ul className="mt-2">
        {INCLUDED(country).map((item) => (
          <li key={item} className="py-2 border-t border-white/20 text-[14px] text-white/90">{item}</li>
        ))}
      </ul>

      <div className="mt-auto pt-8">
        <div className="pt-3 border-t border-white/40">
          <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-white/65">Fee</p>
          <p className="mt-1 font-display font-light text-[2.5rem] leading-none tabular-nums text-yellow-400">₦10,000</p>
          <p className="mt-2 text-[13px] text-white/70">Paid securely with Paystack</p>
        </div>
      </div>
    </aside>
  );
}

/** Compact header shown on phones instead of the side column. */
export function ConsultMobileHeader({ country }) {
  return (
    <div className="md:hidden bg-green-800 text-white px-5 py-4 pr-16">
      <p className="font-display text-[1.25rem] leading-tight text-white">{country ? `Study in ${country}` : 'Book a consultation'}</p>
      <p className="text-[13px] text-white/75">Senior admissions counsellor · ₦10,000</p>
    </div>
  );
}

/** Two-step indicator: Your details → Review & pay. */
export function ConsultSteps({ step }) {
  const steps = ['Your details', 'Review & pay'];
  return (
    <ol className="grid grid-cols-2 gap-3 px-6 pt-5 pb-4 border-b border-gray-200 pr-16">
      {steps.map((label, i) => {
        const n = i + 1;
        const state = step > n ? 'done' : step === n ? 'current' : 'todo';
        return (
          <li key={label} aria-current={state === 'current' ? 'step' : undefined}
            className={`pt-2 border-t-2 ${state === 'todo' ? 'border-gray-300' : state === 'done' ? 'border-green-700' : 'border-gray-900'}`}>
            <span className={`block text-[12px] font-semibold uppercase tracking-[0.14em] ${state === 'todo' ? 'text-gray-500' : 'text-gray-600'}`}>Step {n}</span>
            <span className={`block text-[15px] ${state === 'todo' ? 'text-gray-500' : 'text-gray-900 font-semibold'}`}>{label}</span>
          </li>
        );
      })}
    </ol>
  );
}
