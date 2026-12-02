import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Star, CheckCircle, ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import VideoTile from '../components/VideoTile';
import { pillPrimary, pillMarigold, textLink } from '../components/Editorial';

const DAY_ABBR = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_ABBR = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const FULL_DAY   = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const FULL_MONTH = ['January','February','March','April','May','June','July','August','September','October','November','December'];

// YouTube ID of a real "how tutoring works" explainer. Left empty on purpose: the
// previous ID ('hT_nvWreIhg') pointed at an unrelated music video. The tile shows once set.
const HOW_IT_WORKS_VIDEO_ID = '';

const LEVEL_LABELS = {
  primary: 'Primary school', jss: 'Junior secondary (JSS)', sss: 'Senior secondary (SSS)',
  waec: 'WAEC preparation', jamb: 'JAMB / UTME', neco: 'NECO preparation', gcse: 'GCSE / IGCSE',
  'a-level': 'A-Level', ib: 'IB Programme', sat: 'SAT / ACT', university: 'University', adult: 'Adult learners',
};
const levelLabel = (l) => LEVEL_LABELS[String(l).toLowerCase()] || l;
const lowerFirst = (t) => (t ? t.charAt(0).toLowerCase() + t.slice(1) : t);

const eyebrow = 'text-[12px] font-semibold uppercase tracking-[0.16em] text-gray-600';
const field = 'w-full border border-gray-900/30 bg-white px-3 text-[15px] text-gray-900';

function getWeekDates(offset = 0) {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + offset * 7 + i);
    return d;
  });
}

function fmt(date) {
  return date.toISOString().split('T')[0];
}

function formatTime(utc) {
  const d = new Date(utc);
  let h = d.getHours();
  const m = d.getMinutes();
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${String(m).padStart(2, '0')} ${ampm}`;
}

/** Section block inside the profile column: ruled serif heading + content. */
function Block({ title, aside, children }) {
  return (
    <section className="pt-12 sm:pt-14">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 pb-4 border-b border-gray-900">
        <h2 className="font-display font-light text-[2rem] sm:text-[2.4rem] leading-none tracking-[-0.03em] text-gray-900">
          {title} <span className="text-gray-400" aria-hidden="true">/</span>
        </h2>
        {aside}
      </div>
      <div className="mt-6">{children}</div>
    </section>
  );
}

function Stars({ rating, size = 14, interactive = false, onChange }) {
  const [hover, setHover] = useState(0);
  if (interactive) {
    return (
      <div className="flex items-center gap-1" role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map(n => (
          <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? 's' : ''}`}
            onClick={() => onChange?.(n)} onMouseEnter={() => setHover(n)} onMouseLeave={() => setHover(0)}
            className="w-10 h-10 flex items-center justify-center">
            <Star size={size} className={n <= (hover || rating) ? 'text-yellow-500 fill-yellow-500' : 'text-gray-300 fill-gray-300'} />
          </button>
        ))}
      </div>
    );
  }
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${rating} out of 5`}>
      {[1, 2, 3, 4, 5].map(n => (
        <Star key={n} size={size} aria-hidden="true"
          className={n <= Math.round(rating) ? 'text-yellow-500 fill-yellow-500' : 'text-gray-300 fill-gray-300'} />
      ))}
    </span>
  );
}

function AvailabilitySection({ tutorId, trialDurationMins, bookUrl }) {
  const [weekOffset, setWeekOffset] = useState(0);
  const [slots, setSlots] = useState({});
  const [loading, setLoading] = useState(true);
  const [selectedIdx, setSelectedIdx] = useState(0);

  const weekDates = getWeekDates(weekOffset);
  const today = fmt(new Date());

  const rangeLabel = (() => {
    const s = weekDates[0], e = weekDates[6];
    return s.getMonth() === e.getMonth()
      ? `${FULL_MONTH[s.getMonth()]} ${s.getDate()}–${e.getDate()}, ${e.getFullYear()}`
      : `${MONTH_ABBR[s.getMonth()]} ${s.getDate()} – ${MONTH_ABBR[e.getMonth()]} ${e.getDate()}, ${e.getFullYear()}`;
  })();

  // Load one week of slots whenever the tutor or the week changes.
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all(
      getWeekDates(weekOffset).map(d =>
        api.get(`/schedule/slots/${tutorId}?date=${fmt(d)}`)
          .then(({ data }) => ({ date: fmt(d), slots: data.slots || [] }))
          .catch(() => ({ date: fmt(d), slots: [] }))
      )
    ).then((results) => {
      if (cancelled) return;
      const map = {};
      results.forEach(({ date, slots: s }) => { map[date] = s; });
      setSlots(map);
      setLoading(false);
    });
    return () => { cancelled = true; };
  }, [tutorId, weekOffset]);

  const daySlots = (date) => slots[fmt(date)] || [];
  const hasAny = weekDates.some(d => daySlots(d).length > 0);
  const selDate = weekDates[selectedIdx];
  const selSlots = daySlots(selDate);
  const selLabel = `${FULL_DAY[selDate.getDay()]}, ${FULL_MONTH[selDate.getMonth()]} ${selDate.getDate()}`;
  const moveWeek = (delta) => { setWeekOffset(w => Math.max(0, w + delta)); setSelectedIdx(0); };

  return (
    <div>
      {trialDurationMins && (
        <p className="mb-5 text-[15px] text-gray-700">Pick a time for your {trialDurationMins}-minute first session. Times are shown in your local time zone.</p>
      )}

      <div className="flex items-center justify-between gap-3">
        <button type="button" onClick={() => moveWeek(-1)} disabled={weekOffset === 0} aria-label="Previous week"
          className="w-11 h-11 rounded-full border border-gray-900/25 flex items-center justify-center text-gray-900 hover:border-gray-900 disabled:opacity-30 disabled:cursor-not-allowed transition-colors">
          <ChevronLeft size={17} />
        </button>
        <span className="text-[15px] font-semibold text-gray-900" aria-live="polite">{rangeLabel}</span>
        <button type="button" onClick={() => moveWeek(1)} aria-label="Next week"
          className="w-11 h-11 rounded-full border border-gray-900/25 flex items-center justify-center text-gray-900 hover:border-gray-900 transition-colors">
          <ChevronRight size={17} />
        </button>
      </div>

      <div className="mt-4 grid grid-cols-7 border-t border-l border-gray-900/15">
        {weekDates.map((d, i) => {
          const key = fmt(d);
          const free = daySlots(d).some(s => !s.booked);
          const on = selectedIdx === i;
          return (
            <button key={key} type="button" onClick={() => setSelectedIdx(i)} aria-pressed={on}
              aria-label={`${FULL_DAY[d.getDay()]} ${d.getDate()} ${FULL_MONTH[d.getMonth()]}${free ? ', times available' : ''}`}
              className={`relative flex flex-col items-center py-3 border-r border-b border-gray-900/15 transition-colors ${
                on ? 'bg-gray-900 text-white' : free ? 'bg-white text-gray-900 hover:bg-paper-deep' : 'text-gray-400'
              }`}>
              <span className={`text-[11px] font-semibold uppercase tracking-[0.12em] ${on ? 'text-white/70' : ''}`}>{DAY_ABBR[d.getDay()]}</span>
              <span className="mt-1 font-display text-[1.5rem] leading-none tabular-nums">{d.getDate()}</span>
              <span className={`mt-1.5 w-1.5 h-1.5 rounded-full ${free ? (on ? 'bg-yellow-400' : 'bg-green-700') : 'bg-transparent'}`} aria-hidden="true" />
              {key === today && <span className="sr-only">(today)</span>}
            </button>
          );
        })}
      </div>

      <div className="mt-6 min-h-32">
        {loading ? (
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2" aria-busy="true">
            {Array.from({ length: 8 }).map((_, i) => <div key={i} className="h-12 skeleton-shimmer" />)}
          </div>
        ) : !hasAny ? (
          <div className="py-4">
            <p className="text-[16px] text-gray-800">No open times this week.</p>
            <button type="button" onClick={() => moveWeek(1)} className={`${textLink} text-gray-900`}>Check next week</button>
          </div>
        ) : (
          <>
            <p className={`${eyebrow} mb-3`}>{selLabel}</p>
            {selSlots.length === 0 ? (
              <p className="py-2 text-[15px] text-gray-600">No times on this day. Try another day.</p>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {selSlots.map((slot) =>
                  slot.booked ? (
                    <span key={slot.utc} className="h-12 flex flex-col items-center justify-center border border-dashed border-gray-900/20 text-gray-400 select-none">
                      <span className="text-[13px] line-through">{formatTime(slot.utc)}</span>
                      <span className="text-[11px]">Booked</span>
                    </span>
                  ) : (
                    <Link key={slot.utc} to={bookUrl}
                      className="h-12 flex items-center justify-center border border-gray-900/30 bg-white text-[15px] font-semibold text-gray-900 tabular-nums hover:bg-gray-900 hover:text-white hover:border-gray-900 transition-colors">
                      {formatTime(slot.utc)}
                    </Link>
                  )
                )}
              </div>
            )}
          </>
        )}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
        <Link to={bookUrl} className={pillPrimary}>Book a session <ArrowRight size={16} aria-hidden="true" /></Link>
        <Link to={bookUrl} className={`${textLink} text-gray-900`}>See the full schedule</Link>
      </div>
    </div>
  );
}

export default function TutorDetail() {
  const { id } = useParams();
  const { user } = useAuth();

  const [tutor, setTutor] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '', subject: '' });
  const [submitting, setSubmitting] = useState(false);
  const [playVideo, setPlayVideo] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get(`/tutors/${id}`);
        setTutor(data.tutor);
        setReviews(data.reviews || []);
        if (data.tutor.subjects?.length) {
          setReviewForm(f => ({ ...f, subject: data.tutor.subjects[0] }));
        }
      } catch { setNotFound(true); }
      finally { setLoading(false); }
    })();
  }, [id]);

  const handleReview = async (e) => {
    e.preventDefault();
    if (!user) { toast.error('Please log in to leave a review'); return; }
    setSubmitting(true);
    try {
      const { data } = await api.post(`/tutors/${id}/review`, reviewForm);
      setReviews(prev => [data.review, ...prev]);
      const all = [...reviews, data.review].map(r => r.rating);
      const avg = all.reduce((s, r) => s + r, 0) / all.length;
      setTutor(t => ({ ...t, rating: Math.round(avg * 10) / 10, reviewCount: all.length }));
      setShowReviewForm(false);
      toast.success('Review submitted!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit review');
    } finally { setSubmitting(false); }
  };

  /* ── Loading / 404 ────────────────────────────────────────────── */
  if (loading) return (
    <div className="min-h-screen bg-paper" aria-busy="true">
      <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 py-16 grid sm:grid-cols-[9rem_1fr] gap-8">
        <div className="w-28 h-28 sm:w-36 sm:h-36 skeleton-shimmer" />
        <div className="space-y-4">
          <div className="h-12 w-2/3 skeleton-shimmer" />
          <div className="h-5 w-1/2 skeleton-shimmer" />
          <div className="h-5 w-1/3 skeleton-shimmer" />
        </div>
      </div>
      <p className="sr-only">Loading tutor profile…</p>
    </div>
  );

  if (notFound) return (
    <div className="min-h-[70vh] bg-paper flex items-center">
      <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 w-full">
        <p className={eyebrow}>Tutors</p>
        <h1 className="mt-4 font-display font-light text-[2.6rem] sm:text-[3.6rem] leading-[0.98] tracking-[-0.035em] text-gray-900">Tutor not found.</h1>
        <p className="mt-4 text-[17px] text-gray-700 max-w-[46ch]">This profile may have been removed, or the link is wrong.</p>
        <Link to="/find-tutoring" className={`mt-8 ${pillPrimary}`}>Browse all tutors <ArrowRight size={16} aria-hidden="true" /></Link>
      </div>
    </div>
  );

  /* ── Derived values ───────────────────────────────────────────── */
  const name = tutor.displayName || tutor.user?.name || 'Tutor';
  const firstName = name.split(' ')[0];
  const initials = name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
  const since = tutor.user?.createdAt
    ? new Date(tutor.user.createdAt).toLocaleDateString('en-NG', { month: 'short', year: 'numeric' })
    : null;
  const discount = tutor.trialDiscountPercent ?? 50;
  const trialMins = tutor.trialDurationMins || 30;
  const trialPrice = tutor.hourlyRateNaira > 0
    ? Math.round(tutor.hourlyRateNaira * (1 - discount / 100) * ((tutor.trialDurationMins || 60) / 60))
    : null;
  const bookUrl = `/book/${id}`;
  const modes = (tutor.teachingMode || []).map(m => (m === 'in-person' ? 'In person' : m === 'online' ? 'Online' : m));
  const place = [tutor.city, tutor.state, tutor.country].filter(Boolean).join(', ');

  const facts = [
    modes.length > 0 && ['Lessons', modes.join(' and ')],
    place && ['Based in', place],
    tutor.languages?.length > 0 && ['Teaches in', tutor.languages.join(', ')],
    tutor.responseTime && ['Usually replies', lowerFirst(tutor.responseTime)],
    since && ['On the platform since', since],
  ].filter(Boolean);

  const stats = [
    tutor.reviewCount > 0 && { value: tutor.rating.toFixed(1), label: `${tutor.reviewCount} review${tutor.reviewCount !== 1 ? 's' : ''}` },
    tutor.yearsExperience > 0 && { value: tutor.yearsExperience, label: `year${tutor.yearsExperience !== 1 ? 's' : ''} teaching` },
    tutor.totalSessions > 0 && { value: tutor.totalSessions, label: 'sessions taught' },
  ].filter(Boolean);

  const rates = [
    tutor.trialAvailable && {
      label: 'First session',
      value: trialPrice ? `₦${trialPrice.toLocaleString()}` : `${discount}% off`,
      note: `${trialMins} minutes · ${discount}% off`,
      highlight: true,
    },
    tutor.hourlyRateNaira > 0 && { label: 'One-to-one', value: `₦${tutor.hourlyRateNaira.toLocaleString()}`, note: 'per hour' },
    tutor.groupRateNaira > 0 && { label: 'Group', value: `₦${tutor.groupRateNaira.toLocaleString()}`, note: 'per person, per hour' },
  ].filter(Boolean);

  return (
    <div className="min-h-screen bg-paper pb-24 lg:pb-0">

      {/* ── STICKY MOBILE BOOKING BAR ─────────────────────────────── */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-50 bg-white border-t border-gray-900">
        <div className="px-5 py-3 flex items-center gap-4">
          <div className="flex-1 min-w-0">
            {tutor.hourlyRateNaira > 0 ? (
              <p className="font-display text-[1.4rem] leading-none tabular-nums text-gray-900">
                ₦{tutor.hourlyRateNaira.toLocaleString()}<span className="font-sans text-[13px] text-gray-600"> / hr</span>
              </p>
            ) : (
              <p className="text-[14px] text-gray-700">Rate on request</p>
            )}
            {tutor.trialAvailable && <p className="mt-1 text-[12px] font-semibold text-green-700">{discount}% off the first session</p>}
          </div>
          <Link to={bookUrl} className="shrink-0 inline-flex items-center gap-2 h-12 px-5 rounded-full bg-gray-900 text-white text-[15px] font-semibold hover:bg-green-700 transition-colors">
            Book session <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* ── HEADER ────────────────────────────────────────────────── */}
      <header className="border-b border-gray-900/10">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 pt-8 sm:pt-10 pb-12 sm:pb-16">
          <nav aria-label="Breadcrumb" className={eyebrow}>
            <Link to="/find-tutoring" className="underline underline-offset-4 decoration-1 hover:text-gray-900">Tutors</Link>
            <span className="mx-2 text-gray-400" aria-hidden="true">/</span>
            <span className="text-gray-900" aria-current="page">{name}</span>
          </nav>

          <div className="mt-10 grid sm:grid-cols-[9rem_1fr] lg:grid-cols-[11rem_1fr] gap-x-10 gap-y-6 items-start">
            {tutor.profilePhoto ? (
              <img src={tutor.profilePhoto} alt={name} className="w-28 h-28 sm:w-36 sm:h-36 lg:w-44 lg:h-44 object-cover" />
            ) : (
              <span className="w-28 h-28 sm:w-36 sm:h-36 lg:w-44 lg:h-44 bg-green-800 text-white font-display text-[2.6rem] lg:text-[3.4rem] flex items-center justify-center" aria-hidden="true">
                {initials}
              </span>
            )}
            <div className="min-w-0">
              {tutor.isVerified && (
                <p className="inline-flex items-center gap-1.5 text-[13px] font-semibold uppercase tracking-[0.14em] text-green-700">
                  <CheckCircle size={15} aria-hidden="true" /> Verified tutor
                </p>
              )}
              <h1 className="mt-2 font-display font-light text-[2.6rem] sm:text-[3.6rem] lg:text-[4.4rem] leading-[0.95] tracking-[-0.04em] text-gray-900">
                {name}
              </h1>
              {tutor.headline && <p className="mt-4 text-[17px] sm:text-[19px] leading-relaxed text-gray-700 max-w-[52ch]">{tutor.headline}</p>}

              {stats.length > 0 && (
                <dl className="mt-8 grid grid-cols-3 gap-x-4 sm:gap-x-10 max-w-xl">
                  {stats.map(({ value, label }, i) => (
                    <div key={label} className="pt-3 border-t border-gray-900 min-w-0">
                      <dt className="sr-only">{label}</dt>
                      <dd className="font-display font-light text-[1.9rem] sm:text-[2.2rem] leading-none tabular-nums text-gray-900">
                        {value}{i === 0 && tutor.reviewCount > 0 && <Star size={18} className="inline ml-1 -mt-2 text-yellow-500 fill-yellow-500" aria-hidden="true" />}
                      </dd>
                      <dd className="mt-1.5 text-[14px] text-gray-600">{label}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* ── BODY ──────────────────────────────────────────────────── */}
      <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 pb-20 sm:pb-28 grid lg:grid-cols-[1fr_22rem] gap-x-16 items-start">

        {/* Profile column */}
        <div className="min-w-0">
          {tutor.bio && (
            <Block title={`About ${firstName}`}>
              <p className="text-[17px] leading-[1.7] text-gray-800 whitespace-pre-line max-w-[65ch]">{tutor.bio}</p>
            </Block>
          )}

          {facts.length > 0 && (
            <dl className={tutor.bio ? 'mt-10' : 'pt-12'}>
              {facts.map(([k, v]) => (
                <div key={k} className="grid grid-cols-[10rem_1fr] sm:grid-cols-[13rem_1fr] gap-4 py-3.5 border-b border-gray-900/15 first:border-t first:border-t-gray-900/15">
                  <dt className="text-[14px] text-gray-600">{k}</dt>
                  <dd className="text-[15px] text-gray-900">{v}</dd>
                </div>
              ))}
            </dl>
          )}

          {(tutor.subjects?.length > 0 || tutor.levels?.length > 0 || tutor.specializations?.length > 0) && (
            <Block title="What I teach">
              <div className="grid sm:grid-cols-2 gap-x-10 gap-y-8">
                {tutor.subjects?.length > 0 && (
                  <div>
                    <p className={eyebrow}>Subjects</p>
                    <p className="mt-3 font-display text-[1.35rem] leading-[1.5] text-gray-900">
                      {tutor.subjects.map((s, i) => (
                        <span key={s} className="whitespace-nowrap">{s}{i < tutor.subjects.length - 1 && <span className="text-gray-400" aria-hidden="true"> · </span>}</span>
                      )).reduce((acc, el) => [...acc, el, ' '], [])}
                    </p>
                  </div>
                )}
                {tutor.levels?.length > 0 && (
                  <div>
                    <p className={eyebrow}>Levels</p>
                    <ul className="mt-3">
                      {tutor.levels.map(l => (
                        <li key={l} className="py-2 border-b border-gray-900/10 text-[15px] text-gray-800">{levelLabel(l)}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {tutor.specializations?.length > 0 && (
                  <div className="sm:col-span-2">
                    <p className={eyebrow}>Specialisms</p>
                    <ul className="mt-3 grid sm:grid-cols-2 gap-x-10">
                      {tutor.specializations.map(s => (
                        <li key={s} className="py-2 border-b border-gray-900/10 text-[15px] text-gray-800">{s}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </Block>
          )}

          {tutor.qualifications?.length > 0 && (
            <Block title="Qualifications">
              <ol>
                {[...tutor.qualifications].sort((a, b) => (Number(a.year) || 9999) - (Number(b.year) || 9999)).map((q, i) => (
                  <li key={i} className="grid grid-cols-[4.5rem_1fr] gap-4 py-4 border-b border-gray-900/15 first:pt-0">
                    <span className="font-display text-[1.35rem] leading-tight text-gray-500 tabular-nums">{q.year || '—'}</span>
                    <span>
                      <span className="block text-[16px] font-semibold text-gray-900">{q.title}</span>
                      {q.institution && <span className="block text-[14px] text-gray-600">{q.institution}</span>}
                    </span>
                  </li>
                ))}
              </ol>
            </Block>
          )}

          {rates.length > 0 && (
            <Block title="Rates">
              <div className={`grid gap-px bg-gray-900/15 border border-gray-900/15 ${rates.length === 3 ? 'sm:grid-cols-3' : rates.length === 2 ? 'sm:grid-cols-2' : ''}`}>
                {rates.map(({ label, value, note, highlight }) => (
                  <div key={label} className={`p-6 ${highlight ? 'bg-yellow-400 text-gray-900' : 'bg-white'}`}>
                    <p className="text-[12px] font-semibold uppercase tracking-[0.16em]">{label}</p>
                    <p className="mt-3 font-display font-light text-[2.25rem] leading-none tabular-nums">{value}</p>
                    <p className={`mt-2 text-[14px] ${highlight ? 'text-gray-900/80' : 'text-gray-600'}`}>{note}</p>
                  </div>
                ))}
              </div>
            </Block>
          )}

          <Block title="Availability">
            <AvailabilitySection tutorId={id} trialDurationMins={tutor.trialDurationMins} bookUrl={bookUrl} />
          </Block>

          <Block
            title="Reviews"
            aside={user && !showReviewForm && (
              <button type="button" onClick={() => setShowReviewForm(true)} className={`${textLink} text-gray-900`}>Write a review</button>
            )}>
            {tutor.reviewCount > 0 && (
              <p className="mb-6 flex items-center gap-3 text-[15px] text-gray-700">
                <span className="font-display text-[2rem] leading-none text-gray-900 tabular-nums">{tutor.rating.toFixed(1)}</span>
                <Stars rating={tutor.rating} size={16} />
                <span>from {tutor.reviewCount} review{tutor.reviewCount !== 1 ? 's' : ''}</span>
              </p>
            )}

            {showReviewForm && (
              <form onSubmit={handleReview} className="mb-10 bg-white border border-gray-900/15 p-5 sm:p-6 space-y-5">
                <p className="font-display text-[1.5rem] leading-tight text-gray-900">Your review of {firstName}</p>
                <div>
                  <p className={`${eyebrow} mb-1`}>Rating</p>
                  <Stars rating={reviewForm.rating} size={24} interactive onChange={r => setReviewForm(f => ({ ...f, rating: r }))} />
                </div>
                {tutor.subjects?.length > 0 && (
                  <label className="block">
                    <span className={`block ${eyebrow} mb-2`}>Subject</span>
                    <select value={reviewForm.subject} onChange={e => setReviewForm(f => ({ ...f, subject: e.target.value }))} className={`${field} h-12`}>
                      {tutor.subjects.map(s => <option key={s}>{s}</option>)}
                    </select>
                  </label>
                )}
                <label className="block">
                  <span className={`block ${eyebrow} mb-2`}>Comment (optional)</span>
                  <textarea value={reviewForm.comment} onChange={e => setReviewForm(f => ({ ...f, comment: e.target.value }))}
                    rows={4} placeholder="What was it like learning with this tutor?" className={`${field} py-3 resize-none`} />
                </label>
                <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                  <button type="submit" disabled={submitting} className={`${pillPrimary} disabled:opacity-50`}>
                    {submitting ? 'Submitting…' : 'Submit review'}
                  </button>
                  <button type="button" onClick={() => setShowReviewForm(false)} className={`${textLink} text-gray-900`}>Cancel</button>
                </div>
              </form>
            )}

            {reviews.length === 0 ? (
              <p className="text-[16px] text-gray-700">No reviews yet. Students who book {firstName} can leave the first one.</p>
            ) : (
              <ul>
                {reviews.map(r => (
                  <li key={r._id} className="py-6 border-b border-gray-900/15 first:pt-0">
                    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                      <Stars rating={r.rating} size={14} />
                      <span className="text-[13px] text-gray-600">
                        {new Date(r.createdAt).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </span>
                    </div>
                    {r.comment && <p className="mt-3 font-display text-[1.25rem] leading-[1.45] text-gray-900 max-w-[60ch]">“{r.comment}”</p>}
                    <p className="mt-3 text-[14px] text-gray-700">
                      <span className="font-semibold text-gray-900">{r.student?.name || 'Student'}</span>
                      {r.subject && <span className="text-gray-600"> · {r.subject}</span>}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Block>
        </div>

        {/* Booking column */}
        <aside className="hidden lg:block pt-12 sticky top-24 self-start">
          <div className="bg-green-800 text-white p-7">
            <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-white/65">Book {firstName}</p>
            {tutor.hourlyRateNaira > 0 ? (
              <p className="mt-3 font-display font-light text-[2.8rem] leading-none tabular-nums text-white">
                ₦{tutor.hourlyRateNaira.toLocaleString()}<span className="font-sans text-[15px] text-white/70"> / hr</span>
              </p>
            ) : (
              <p className="mt-3 font-display text-[1.8rem] leading-tight text-white">Rate on request</p>
            )}
            {tutor.trialAvailable && (
              <p className="mt-3 text-[15px] text-white/85">
                First session{trialPrice ? <> <span className="font-semibold text-yellow-400">₦{trialPrice.toLocaleString()}</span></> : ''} · {trialMins} min · {discount}% off
              </p>
            )}
            <Link to={bookUrl} className={`mt-6 ${pillMarigold} w-full justify-center`}>
              Book a session <ArrowRight size={16} aria-hidden="true" />
            </Link>
            {modes.length > 0 && (
              <ul className="mt-7 text-[14px] text-white/85">
                {[modes.join(' and ') + ' lessons', tutor.responseTime && `Replies ${lowerFirst(tutor.responseTime)}`, place].filter(Boolean).map(t => (
                  <li key={t} className="py-2.5 border-t border-white/20">{t}</li>
                ))}
              </ul>
            )}
          </div>

          <div className="mt-10">
            <p className={eyebrow}>How tutoring works</p>
            {HOW_IT_WORKS_VIDEO_ID && <div className="mt-4">
              <VideoTile url={`https://www.youtube.com/watch?v=${HOW_IT_WORKS_VIDEO_ID}`} title="How tutoring works"
                playing={playVideo} onPlay={() => setPlayVideo(true)} />
            </div>}
            <ol className="mt-6 border-t border-gray-900">
              {[
                ['Book a first session', 'Pick a time and pay the discounted rate.'],
                ['Meet your tutor', 'A live session, so you can judge the fit.'],
                ['Subscribe weekly', 'Paid monthly in naira, with reminders.'],
              ].map(([title, desc], i) => (
                <li key={title} className="grid grid-cols-[2.25rem_1fr] gap-2 py-4 border-b border-gray-900/15">
                  <span className="font-display font-light text-[1.8rem] leading-none text-gray-900 tabular-nums">{i + 1}</span>
                  <span>
                    <span className="block text-[15px] font-semibold text-gray-900">{title}</span>
                    <span className="block mt-0.5 text-[14px] text-gray-700">{desc}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </aside>
      </div>
    </div>
  );
}
