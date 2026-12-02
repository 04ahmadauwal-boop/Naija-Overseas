// Focused layout for sign-in, sign-up and password pages: brand panel + form column, no site chrome.
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import Logo from './Logo';
import ThemeToggle from './ThemeToggle';

const PHOTO = 'https://images.unsplash.com/photo-1632215861513-130b66fe97f4?auto=format&fit=crop&w=1000&q=70';

const DEFAULT_POINTS = [
  ['Schools', 'Compare verified schools by fees, results and location.'],
  ['Study abroad', 'Book a consultation with an admissions counsellor.'],
  ['Tutoring', 'Find a one-to-one tutor for WAEC, JAMB, IGCSE and more.'],
];

/** Shared form field styles for auth pages. */
export const authField = 'w-full h-12 border border-gray-900/30 bg-white px-3.5 text-[15px] text-gray-900 placeholder:text-gray-400 focus:border-gray-900 transition-colors';
export const authLabel = 'block text-[14px] font-semibold text-gray-900 mb-2';
export const authPrimary = 'w-full inline-flex items-center justify-center gap-2 min-h-12 px-6 rounded-full bg-gray-900 text-white text-[15px] font-semibold hover:bg-green-700 transition-colors disabled:opacity-60 disabled:cursor-not-allowed';
export const authLink = 'font-semibold text-gray-900 underline underline-offset-4 decoration-1 hover:decoration-2';

export default function AuthLayout({ heading, intro, points = DEFAULT_POINTS, topLink, children, narrow = true }) {
  return (
    <div className="min-h-screen bg-paper lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      {/* Brand panel */}
      <aside className="hidden lg:flex flex-col bg-green-800 text-white sticky top-0 h-screen overflow-hidden">
        <div className="px-12 pt-10">
          <Link to="/" aria-label="Education Naija & Overseas home" className="inline-block"><Logo variant="dark" /></Link>
        </div>
        <div className="px-12 mt-14 xl:mt-20">
          <h2 className="font-display font-light text-[2.6rem] xl:text-[3.1rem] leading-[1] tracking-[-0.035em] text-white max-w-[14ch]">{heading}</h2>
          {intro && <p className="mt-5 text-[16px] leading-relaxed text-white/80 max-w-[40ch]">{intro}</p>}
          {points?.length > 0 && (
            <dl className="mt-10 max-w-md">
              {points.map(([k, v]) => (
                <div key={k} className="grid grid-cols-[7.5rem_1fr] gap-4 py-3 border-t border-white/20 text-[14px]">
                  <dt className="font-semibold text-white">{k}</dt>
                  <dd className="text-white/75">{v}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
        <div className="mt-auto relative h-[34%] min-h-48">
          <img src={PHOTO} alt="" className="absolute inset-0 w-full h-full object-cover opacity-90" loading="lazy" />
          <div className="absolute left-0 bottom-0 w-1/3 h-2 bg-yellow-400" aria-hidden="true" />
        </div>
      </aside>

      {/* Form column */}
      <div className="min-h-screen flex flex-col">
        <header className="flex items-center justify-between gap-4 px-5 sm:px-10 h-16 lg:h-20">
          <Link to="/" className="lg:hidden" aria-label="Education Naija & Overseas home"><Logo size="sm" /></Link>
          <Link to="/" className="hidden lg:inline-flex items-center gap-1.5 min-h-11 text-[14px] text-gray-700 hover:text-gray-900">
            <ArrowLeft size={15} aria-hidden="true" /> Back to the site
          </Link>
          <div className="flex items-center gap-4">
            <span className="hidden sm:block"><ThemeToggle className="min-h-11 text-[13px]" /></span>
            {topLink}
          </div>
        </header>
        <main className="flex-1 flex items-center px-5 sm:px-10 py-8 lg:py-12">
          <div className={`w-full mx-auto ${narrow ? 'max-w-[26rem]' : 'max-w-xl'}`}>{children}</div>
        </main>
        <p className="px-5 sm:px-10 pb-6 text-[12px] text-gray-500">
          © {new Date().getFullYear()} Education Naija &amp; Overseas ·{' '}
          <Link to="/contact" className="underline underline-offset-2 hover:text-gray-800">Help</Link>
        </p>
      </div>
    </div>
  );
}

/** Eyebrow + serif title + intro used at the top of each auth form. */
export function AuthHeading({ eyebrow, title, children }) {
  return (
    <div className="mb-8">
      {eyebrow && <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-gray-600">{eyebrow}</p>}
      <h1 className="mt-3 font-display font-light text-[2.4rem] sm:text-[2.8rem] leading-[0.98] tracking-[-0.035em] text-gray-900">{title}</h1>
      {children && <div className="mt-3 text-[15px] leading-relaxed text-gray-700">{children}</div>}
    </div>
  );
}
