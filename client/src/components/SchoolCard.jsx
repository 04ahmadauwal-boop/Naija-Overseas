import { Link } from 'react-router-dom';
import { Check, Plus, Star } from 'lucide-react';
import { schoolCover } from '../utils/schoolImage';

const TYPE_LABEL = {
  private: "Private",
  public: "Public",
  federal: "Federal",
  international: "International",
};

// phone: 'row' (default) = compact list row on phones; 'card' = keeps the card shape (carousels).
// Both only affect screens under 768px (see the PHONE LAYER in index.css).
export default function SchoolCard({ school, onCompare, isSelected, phone = 'row' }) {
  const href = `/schools/${school.slug || school._id}`;
  const type = { label: TYPE_LABEL[school.type] || school.type || 'School' };
  const cover = schoolCover(school, 640);
  const location = [school.city, school.state].filter(Boolean).join(', ') || 'Nigeria';
  const meta = [type.label, school.level].filter(Boolean).join(' · ');

  return (
    <article
      className={`${phone === 'card' ? 'sc-card' : 'sc-row'} group relative flex flex-col h-full bg-white border transition-colors duration-200 ${
        isSelected ? 'border-gray-900 ring-1 ring-gray-900' : 'border-gray-200 hover:border-gray-900'
      }`}
    >
      {/* ── Visual ─────────────────────────────── */}
      <Link to={href} className="sc-media relative block aspect-[4/3] overflow-hidden shrink-0" tabIndex={-1} aria-hidden="true">
        <img
          src={cover.src}
          alt=""
          loading="lazy"
          className="w-full h-full object-cover bg-gray-200 transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
        {cover.illustrative && (
          <span className="sc-ill absolute left-2 bottom-2 bg-black/60 text-white text-[11px] px-1.5 py-0.5" title="This school has not uploaded photos yet">
            Illustrative photo
          </span>
        )}

        {school.isFeatured && (
          <span className="sc-feat absolute top-0 right-0 bg-yellow-400 text-gray-900 text-[11px] font-semibold uppercase tracking-[0.12em] px-2.5 py-1">
            Featured
          </span>
        )}
      </Link>

      {/* ── Body ───────────────────────────────── */}
      <div className="sc-body flex flex-col flex-1 p-4 gap-1.5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-gray-500">{meta}</p>

        <h3 className="sc-title font-display text-[1.1875rem] font-medium leading-[1.2] tracking-[-0.01em] text-gray-900 line-clamp-2">
          <Link to={href} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
            {school.name}
          </Link>
        </h3>

        <p className="sc-loc text-sm text-gray-600">{location}</p>

        <div className="sc-foot mt-auto pt-3 flex items-end justify-between gap-3 border-t border-gray-100">
          <div className="text-sm leading-tight">
            {school.fees?.tuition ? (
              <>
                <span className="font-semibold text-gray-900 tabular-nums">₦{Number(school.fees.tuition).toLocaleString()}</span>
                <span className="text-gray-500"> / yr</span>
              </>
            ) : (
              <span className="text-gray-500">Fees on request</span>
            )}
            {school.rating > 0 && (
              <span className="ml-2 inline-flex items-center gap-0.5 text-gray-700 tabular-nums">
                <Star size={11} className="fill-yellow-400 text-yellow-400" /> {school.rating.toFixed(1)}
              </span>
            )}
          </div>

          {onCompare && (
            <button
              type="button"
              onClick={() => onCompare(school)}
              aria-pressed={!!isSelected}
              className={`sc-compare relative z-10 inline-flex items-center gap-1.5 min-h-11 px-3 -mr-1 text-[13px] font-semibold rounded-full border transition-colors ${
                isSelected
                  ? 'bg-gray-900 border-gray-900 text-white'
                  : 'border-gray-300 text-gray-800 hover:border-gray-900'
              }`}
            >
              {isSelected ? <Check size={13} /> : <Plus size={13} />}
              {isSelected ? 'Comparing' : 'Compare'}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
