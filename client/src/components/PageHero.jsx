import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';

/** Underlined search field in the house style (same as the home hero). */
export function HeroSearch({ value, onChange, onSubmit, placeholder, label = 'Search', id = 'page-search' }) {
  return (
    <form role="search" onSubmit={(e) => { e.preventDefault(); onSubmit?.(e); }}
      className="mt-9 max-w-xl flex items-center gap-3 border-b-2 border-gray-900 pb-2">
      <Search size={20} className="text-gray-900 shrink-0" aria-hidden="true" />
      <label htmlFor={id} className="sr-only">{label}</label>
      <input id={id} type="text" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} autoComplete="off"
        className="flex-1 min-w-0 bg-transparent border-0 rounded-none px-0 py-2 text-[18px] text-gray-900 placeholder-gray-500 focus:shadow-none" />
      <button type="submit" className="shrink-0 h-11 px-5 rounded-full bg-gray-900 text-white text-[15px] font-semibold hover:bg-green-700 transition-colors">
        Search
      </button>
    </form>
  );
}

/**
 * Editorial page header used by every inner page.
 * Paper background, large serif title, tracked label, optional photo on a marigold block.
 *
 * actions: [{ label, to? , href?, onClick?, primary? }]
 */
export default function PageHero({ label, title, intro, actions = [], image, imageAlt = '', children, compact = false }) {
  const hasImage = Boolean(image);
  return (
    <section className="bg-paper border-b border-gray-900/10">
      <div className={`ph-hero max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 ${compact ? 'pt-10 pb-10 sm:pt-14 sm:pb-12' : 'pt-12 pb-14 sm:pt-16 lg:pt-20 lg:pb-20'} ${hasImage ? 'grid lg:grid-cols-12 gap-x-12 gap-y-12 items-end' : ''}`}>
        <div className={hasImage ? 'lg:col-span-7' : ''}>
          {label && (
            <p className="ph-hero-label text-[12px] font-semibold uppercase tracking-[0.18em] text-gray-600 mb-5">{label}</p>
          )}
          <h1 className={`font-display font-light text-gray-900 tracking-[-0.035em] leading-[0.98] max-w-[18ch] ${
            compact ? 'text-[2.4rem] sm:text-[3.25rem] lg:text-[4rem]' : 'text-[2.6rem] sm:text-[3.75rem] lg:text-[4.75rem]'
          }`}>
            {title}
          </h1>
          {intro && (
            <p className="ph-hero-intro mt-6 text-[17px] sm:text-[19px] leading-relaxed text-gray-700 max-w-[58ch]">{intro}</p>
          )}
          {actions.length > 0 && (
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 max-md:gap-x-4 max-md:gap-y-1">
              {actions.map((a) => {
                const cls = a.primary
                  ? 'inline-flex items-center h-12 px-6 rounded-full bg-gray-900 text-white text-[15px] font-semibold hover:bg-green-700 transition-colors'
                  : 'inline-flex items-center min-h-11 text-[15px] font-semibold text-gray-900 underline underline-offset-4 decoration-gray-400 hover:decoration-gray-900';
                if (a.to) return <Link key={a.label} to={a.to} className={cls}>{a.label}</Link>;
                if (a.href) return <a key={a.label} href={a.href} className={cls}>{a.label}</a>;
                return <button key={a.label} type="button" onClick={a.onClick} className={cls}>{a.label}</button>;
              })}
            </div>
          )}
          {children}
        </div>

        {hasImage && (
          <div className="lg:col-span-5 relative">
            <div className="ph-offset absolute -bottom-5 -right-5 sm:-bottom-7 sm:-right-7 w-3/4 h-3/4 bg-yellow-400" aria-hidden="true" />
            <img src={image} alt={imageAlt} width="900" height="700" className="ph-media relative w-full aspect-[4/3] object-cover" />
          </div>
        )}
      </div>
    </section>
  );
}
