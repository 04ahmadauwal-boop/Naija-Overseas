import { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight, ArrowLeft, CheckCircle, ChevronLeft, ChevronRight, Play, X, Star, Trash2,
} from 'lucide-react';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import AdmissionModal from '../components/AdmissionModal';
import VideoTile from '../components/VideoTile';
import { schoolCover } from '../utils/schoolImage';
import { pillPrimary, pillMarigold, pillOutline, textLink } from '../components/Editorial';

/* ── Copy + formatting helpers ─────────────────────────────────────────────── */

const REVIEW_CATEGORIES = [
  'General', 'Teaching Quality', 'Communication', 'Fee Structure',
  'Infrastructure', 'Extracurricular Activities', 'Discipline',
  'Transport Facilities', 'Student-Teacher Ratio', 'Environment', 'Academic Results',
];

const TYPE_LABEL  = { private: 'Private', public: 'Public', federal: 'Federal government' };
const LEVEL_LABEL = { primary: 'primary school', secondary: 'secondary school', both: 'primary and secondary school' };

const eyebrow = 'text-[12px] font-semibold uppercase tracking-[0.16em] text-gray-600';
const field = 'w-full border border-gray-900/30 bg-white px-3 text-[15px] text-gray-900';

const naira = (n) => `₦${Number(n).toLocaleString()}`;
const capFirst = (t) => (t ? t.charAt(0).toUpperCase() + t.slice(1) : t);
const longDate = (d) => new Date(d).toLocaleDateString('en-NG', { day: 'numeric', month: 'long', year: 'numeric' });
const shortDate = (d) => new Date(d).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' });
const isYoutube = (url) => url && (url.includes('youtube.com') || url.includes('youtu.be'));
const isVideoUrl = (url) => url && /\.(mp4|webm|ogg|mov)$/i.test(url);

/* ── Small building blocks ─────────────────────────────────────────────────── */

/** Ruled serif "Title /" section heading, same as the tutor profile. */
function Block({ id, title, aside, children }) {
  return (
    <section id={id} className="pt-12 sm:pt-16 scroll-mt-32 lg:scroll-mt-44">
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
        {[1, 2, 3, 4, 5].map((n) => (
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
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} size={size} aria-hidden="true"
          className={n <= Math.round(rating) ? 'text-yellow-500 fill-yellow-500' : 'text-gray-300 fill-gray-300'} />
      ))}
    </span>
  );
}

function StudentPhoto({ photo, name }) {
  const initials = (name || '?').split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase();
  return photo ? (
    <img src={photo} alt={name} className="w-14 h-[4.5rem] object-cover shrink-0" />
  ) : (
    <span className="w-14 h-[4.5rem] bg-green-800 text-white font-display text-[1.3rem] flex items-center justify-center shrink-0" aria-hidden="true">
      {initials}
    </span>
  );
}

function JambCard({ report }) {
  return (
    <article className="bg-white border border-gray-900/15 p-5 sm:p-6 h-full">
      <p className={eyebrow}>JAMB UTME{report.year ? ` · ${report.year}` : ''}</p>
      <div className="mt-4 flex items-start gap-4">
        <StudentPhoto photo={report.photo} name={report.studentName} />
        <div className="min-w-0">
          <p className="text-[16px] font-semibold text-gray-900 leading-snug">{report.studentName}</p>
          <p className="mt-2 font-display font-light text-[2.6rem] leading-none tabular-nums text-gray-900">
            {report.total}<span className="font-sans text-[15px] text-gray-500"> / 400</span>
          </p>
        </div>
      </div>
      {report.subjects?.length > 0 && (
        <dl className="mt-5">
          {report.subjects.map((s) => (
            <div key={s.subject} className="flex justify-between gap-4 py-2 border-t border-gray-900/10 text-[14px]">
              <dt className="text-gray-700">{s.subject}</dt>
              <dd className="font-semibold text-gray-900 tabular-nums">{s.score}</dd>
            </div>
          ))}
        </dl>
      )}
    </article>
  );
}

function WaecCard({ report }) {
  const grades = report.grades || [];
  const a1s = grades.filter((g) => g.grade === 'A1').length;
  return (
    <article className="bg-white border border-gray-900/15 p-5 sm:p-6 h-full">
      <p className={eyebrow}>WAEC SSCE{report.year ? ` · ${report.year}` : ''}</p>
      <div className="mt-4 flex items-start gap-4">
        <StudentPhoto photo={report.photo} name={report.studentName} />
        <div className="min-w-0">
          <p className="text-[16px] font-semibold text-gray-900 leading-snug">{report.studentName}</p>
          {grades.length > 0 && (
            <p className="mt-2 font-display font-light text-[2.6rem] leading-none tabular-nums text-gray-900">
              {a1s > 0 ? a1s : grades.length}
              <span className="font-sans text-[15px] text-gray-500"> {a1s > 0 ? `A1${a1s !== 1 ? 's' : ''}` : 'subjects'}</span>
            </p>
          )}
        </div>
      </div>
      {grades.length > 0 && (
        <dl className="mt-5">
          {grades.map((g) => (
            <div key={g.subject} className="flex justify-between gap-4 py-2 border-t border-gray-900/10 text-[14px]">
              <dt className="text-gray-700">{g.subject}</dt>
              <dd className={`font-semibold tabular-nums ${g.grade === 'A1' ? 'text-green-700' : 'text-gray-900'}`}>{g.grade}</dd>
            </div>
          ))}
        </dl>
      )}
    </article>
  );
}

/* ── Page ──────────────────────────────────────────────────────────────────── */

export default function SchoolDetail() {
  const { identifier } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [school, setSchool] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [galleryLightboxIdx, setGalleryLightboxIdx] = useState(null);
  const [videoLightbox, setVideoLightbox] = useState(null);
  const [showAllResults, setShowAllResults] = useState(false);

  const [reviews, setReviews]           = useState([]);
  const [reviewTotal, setReviewTotal]   = useState(0);
  const [reviewDist, setReviewDist]     = useState({ 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 });
  const [userReview, setUserReview]     = useState(null);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [reviewPage, setReviewPage]     = useState(1);
  const [reviewPages, setReviewPages]   = useState(1);
  const [submitting, setSubmitting]     = useState(false);
  const [showForm, setShowForm]         = useState(false);
  const [form, setForm] = useState({ rating: 5, title: '', text: '', category: 'General', isAnonymous: false });
  const [activeSection, setActiveSection] = useState('sd-about');
  const [showAdmission, setShowAdmission] = useState(false);

  useEffect(() => {
    setLoading(true);
    setNotFound(false);
    (async () => {
      try {
        const { data } = await api.get(`/schools/${identifier}`);
        setSchool(data.school);
        api.post(`/schools/${data.school._id}/view`).catch(() => {});
      } catch {
        setNotFound(true);
      } finally {
        setLoading(false);
      }
    })();
  }, [identifier]);

  const fetchReviews = useCallback(async (schoolId, page = 1) => {
    if (!schoolId) return;
    setReviewsLoading(true);
    try {
      const { data } = await api.get(`/reviews/school/${schoolId}`, { params: { page, limit: 5 } });
      setReviews(data.reviews);
      setReviewTotal(data.total);
      setReviewDist(data.dist || { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 });
      setUserReview(data.userReview || null);
      setReviewPage(data.page);
      setReviewPages(data.pages);
    } catch {
      // Reviews are secondary — the rest of the page still works without them.
    } finally {
      setReviewsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (school?._id) fetchReviews(school._id, 1);
  }, [school?._id, fetchReviews]);

  // Highlight the section-nav link for whichever section is in view.
  useEffect(() => {
    if (!school) return;
    const observers = ['sd-about', 'sd-gallery', 'sd-videos', 'sd-results', 'sd-facilities', 'sd-fees', 'sd-admission', 'sd-reviews']
      .map((id) => {
        const el = document.getElementById(id);
        if (!el) return null;
        const obs = new IntersectionObserver(
          ([entry]) => { if (entry.isIntersecting) setActiveSection(id); },
          { rootMargin: '-30% 0px -60% 0px' }
        );
        obs.observe(el);
        return obs;
      });
    return () => observers.forEach((obs) => obs?.disconnect());
  }, [school]);

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!form.text.trim()) return toast.error('Write a few words about your experience first.');
    setSubmitting(true);
    try {
      await api.post('/reviews', { ...form, schoolId: school._id });
      toast.success('Thanks — your review is posted.');
      setShowForm(false);
      setForm({ rating: 5, title: '', text: '', category: 'General', isAnonymous: false });
      fetchReviews(school._id, 1);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Your review didn’t go through. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteReview = async (reviewId) => {
    if (!window.confirm('Delete this review? This can’t be undone.')) return;
    try {
      await api.delete(`/reviews/${reviewId}`);
      toast.success('Review deleted.');
      fetchReviews(school._id, reviewPage);
    } catch {
      toast.error('Couldn’t delete the review. Please try again.');
    }
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({ title: school.name, url: window.location.href }).catch(() => {});
    } else {
      navigator.clipboard.writeText(window.location.href);
      toast.success('Link copied.');
    }
  };

  const handleAddToCompare = () => {
    const existing = JSON.parse(sessionStorage.getItem('compareList') || '[]');
    if (existing.find((s) => s._id === school._id)) {
      navigate('/compare', { state: { schools: existing } });
      return;
    }
    if (existing.length >= 3) { toast.error('You can compare up to three schools. Remove one first.'); return; }
    const updated = [...existing, school];
    sessionStorage.setItem('compareList', JSON.stringify(updated));
    if (updated.length >= 2) navigate('/compare', { state: { schools: updated } });
    else toast.success('Added to compare. Pick one more school to see them side by side.');
  };

  /* ── Loading / not found ──────────────────────────────────────────────── */

  if (loading) {
    return (
      <div className="min-h-screen bg-paper" aria-busy="true">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 py-14 grid lg:grid-cols-12 gap-12">
          <div className="lg:col-span-7 space-y-5">
            <div className="h-4 w-40 skeleton-shimmer" />
            <div className="h-14 w-4/5 skeleton-shimmer" />
            <div className="h-5 w-1/2 skeleton-shimmer" />
            <div className="h-20 w-full skeleton-shimmer" />
          </div>
          <div className="lg:col-span-5 aspect-[4/3] skeleton-shimmer" />
        </div>
        <p className="sr-only">Loading school profile…</p>
      </div>
    );
  }

  if (notFound || !school) {
    return (
      <div className="min-h-[70vh] bg-paper flex items-center">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 w-full">
          <p className={eyebrow}>Schools</p>
          <h1 className="mt-4 font-display font-light text-[2.6rem] sm:text-[3.6rem] leading-[0.98] tracking-[-0.035em] text-gray-900">
            We couldn’t find that school.
          </h1>
          <p className="mt-4 text-[17px] text-gray-700 max-w-[46ch]">
            The listing may have been removed or is still being reviewed, or the link is slightly wrong.
          </p>
          <Link to="/schools" className={`mt-8 ${pillPrimary}`}>Browse all schools <ArrowRight size={16} aria-hidden="true" /></Link>
        </div>
      </div>
    );
  }

  /* ── Derived values ───────────────────────────────────────────────────── */

  const images = school.images || [];
  const photos = images.filter((src) => !isYoutube(src) && !isVideoUrl(src));
  const schoolVideos = [...new Set([
    ...(school.videos || []),
    ...images.filter((src) => isYoutube(src) || isVideoUrl(src)),
  ])];
  const heroCover = photos[0] ? { src: photos[0], illustrative: false } : schoolCover(school, 1400);

  const place = [school.city, school.state].filter(Boolean).join(', ');
  const fullAddress = [school.address, school.lga, school.city, school.state].filter(Boolean)
    .filter((v, i, arr) => arr.indexOf(v) === i).join(', ');
  const curriculum = Array.isArray(school.curriculum) ? school.curriculum : [school.curriculum].filter(Boolean);
  const kind = [TYPE_LABEL[school.type] || capFirst(school.type), LEVEL_LABEL[school.level] || (school.level ? `${school.level} school` : 'school')]
    .filter(Boolean).join(' ');

  const tuition  = Number(school.fees?.tuition || school.fees?.termly || 0);
  const boarding = Number(school.fees?.boarding || 0);
  const feeRows = [
    tuition > 0 && { label: 'Tuition', value: naira(tuition), note: 'per year' },
    boarding > 0 && { label: 'Boarding', value: naira(boarding), note: 'per year, on top of tuition' },
    Number(school.fees?.registration) > 0 && { label: 'Registration', value: naira(school.fees.registration), note: 'one-off' },
    Number(school.fees?.uniform) > 0 && { label: 'Uniform', value: naira(school.fees.uniform), note: 'one-off' },
  ].filter(Boolean);

  const admission = school.admission || {};
  const openClasses = (admission.classes || []).filter((c) => c.isAvailable);
  const enquireHref = school.contact?.email
    ? `mailto:${school.contact.email}?subject=${encodeURIComponent(`Enquiry about ${school.name}`)}`
    : school.contact?.phone ? `tel:${school.contact.phone}` : null;

  const avgRating = school.rating
    || (reviewTotal ? Object.entries(reviewDist).reduce((a, [k, v]) => a + Number(k) * v, 0) / reviewTotal : 0);

  const stats = [
    reviewTotal > 0 && { value: avgRating.toFixed(1), label: `from ${reviewTotal} review${reviewTotal !== 1 ? 's' : ''}`, star: true },
    school.established && { value: school.established, label: 'founded' },
    school.studentCount && { value: Number(school.studentCount).toLocaleString(), label: 'students' },
    tuition > 0 && { value: `₦${tuition >= 1e6 ? `${+(tuition / 1e6).toFixed(1)}m` : `${Math.round(tuition / 1e3)}k`}`, label: 'tuition a year' },
  ].filter(Boolean).slice(0, 3);

  const facts = [
    ['School type', capFirst(kind)],
    curriculum.length > 0 && ['Exams and curriculum', curriculum.join(', ')],
    school.gender && ['Admits', capFirst(school.gender)],
    school.boardingType && ['Boarding', capFirst(school.boardingType)],
    boarding > 0 && !school.boardingType && ['Boarding', 'Available'],
    school.religion && ['Religious affiliation', school.religion],
    fullAddress && ['Address', fullAddress],
  ].filter(Boolean);

  const results = [
    ...(school.jambReports || []).map((r) => ({ kind: 'jamb', r })),
    ...(school.waecReports || []).map((r) => ({ kind: 'waec', r })),
  ];
  const visibleResults = showAllResults ? results : results.slice(0, 4);

  const sections = [
    { id: 'sd-about', label: 'About' },
    photos.length > 0 && { id: 'sd-gallery', label: 'Photos' },
    schoolVideos.length > 0 && { id: 'sd-videos', label: 'Videos' },
    results.length > 0 && { id: 'sd-results', label: 'Results' },
    school.facilities?.length > 0 && { id: 'sd-facilities', label: 'Facilities' },
    { id: 'sd-fees', label: 'Fees' },
    admission.isOpen && { id: 'sd-admission', label: 'Admission' },
    { id: 'sd-reviews', label: 'Reviews' },
  ].filter(Boolean);

  const jumpTo = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const prevPhoto = () => setGalleryLightboxIdx((i) => ((i ?? 0) - 1 + photos.length) % photos.length);
  const nextPhoto = () => setGalleryLightboxIdx((i) => ((i ?? 0) + 1) % photos.length);

  return (
    <div className="bg-paper min-h-screen pb-24 lg:pb-0">

      {/* ── HEADER ─────────────────────────────────────────────────────── */}
      <header className="border-b border-gray-900/10">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 pt-8 sm:pt-10 pb-12 sm:pb-16">
          <nav aria-label="Breadcrumb" className={eyebrow}>
            <Link to="/schools" className="underline underline-offset-4 decoration-1 hover:text-gray-900">Schools</Link>
            {school.state && (
              <>
                <span className="mx-2 text-gray-400" aria-hidden="true">/</span>
                <Link to={`/schools/state/${encodeURIComponent(school.state)}`} className="underline underline-offset-4 decoration-1 hover:text-gray-900">
                  {school.state}
                </Link>
              </>
            )}
          </nav>

          <div className="mt-8 sm:mt-10 grid lg:grid-cols-12 gap-x-12 gap-y-12 items-end">
            <div className="lg:col-span-7 min-w-0">
              <p className="text-[15px] text-gray-700">
                {capFirst(kind)}{place && <> in {place}</>}
              </p>
              <h1 className="mt-3 font-display font-light text-[2.5rem] sm:text-[3.5rem] lg:text-[4.25rem] leading-[0.98] tracking-[-0.04em] text-gray-900 max-w-[18ch]">
                {school.name}
              </h1>
              {(school.status === 'approved' || school.isFeatured) && (
                <p className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-[13px] font-semibold uppercase tracking-[0.14em] text-green-700">
                  {school.status === 'approved' && (
                    <span className="inline-flex items-center gap-1.5"><CheckCircle size={15} aria-hidden="true" /> Listing reviewed by our team</span>
                  )}
                  {school.isFeatured && <span className="text-gray-700">Editor’s pick</span>}
                </p>
              )}

              {stats.length > 0 && (
                <dl className="mt-8 grid grid-cols-3 gap-x-4 sm:gap-x-10 max-w-xl">
                  {stats.map(({ value, label, star }) => (
                    <div key={label} className="pt-3 border-t border-gray-900 min-w-0">
                      <dt className="sr-only">{label}</dt>
                      <dd className="font-display font-light text-[1.9rem] sm:text-[2.3rem] leading-none tabular-nums text-gray-900">
                        {value}{star && <Star size={18} className="inline ml-1 -mt-2 text-yellow-500 fill-yellow-500" aria-hidden="true" />}
                      </dd>
                      <dd className="mt-1.5 text-[14px] text-gray-600">{label}</dd>
                    </div>
                  ))}
                </dl>
              )}

              <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3">
                {admission.isOpen ? (
                  <button type="button" onClick={() => setShowAdmission(true)} className={pillPrimary}>
                    Apply for admission <ArrowRight size={16} aria-hidden="true" />
                  </button>
                ) : enquireHref && (
                  <a href={enquireHref} className={pillPrimary}>Contact the school <ArrowRight size={16} aria-hidden="true" /></a>
                )}
                {admission.isOpen && enquireHref && (
                  <a href={enquireHref} className={`${textLink} text-gray-900`}>Ask a question</a>
                )}
                <button type="button" onClick={handleAddToCompare} className={`${textLink} text-gray-900`}>Compare</button>
                <button type="button" onClick={handleShare} className={`${textLink} text-gray-900`}>Share</button>
              </div>
            </div>

            <figure className="lg:col-span-5 relative">
              <div className="ph-offset absolute -bottom-5 -right-5 sm:-bottom-7 sm:-right-7 w-3/4 h-3/4 bg-yellow-400" aria-hidden="true" />
              <button type="button" disabled={!photos.length} onClick={() => setGalleryLightboxIdx(0)}
                className="relative block w-full disabled:cursor-default max-md:opacity-100" aria-label={photos.length ? `Open ${photos.length} photo${photos.length !== 1 ? 's' : ''}` : undefined}>
                <img src={heroCover.src} alt={heroCover.illustrative ? '' : school.name} width="900" height="675"
                  className="w-full aspect-[4/3] max-md:aspect-[16/9]! object-cover bg-gray-200" />
                {photos.length > 1 && (
                  <span className="absolute left-0 bottom-0 bg-gray-900 text-white text-[13px] font-semibold px-3 py-2">
                    {photos.length} photos
                  </span>
                )}
              </button>
              {school.campusStory && (
                <button type="button" onClick={() => setVideoLightbox(school.campusStory)}
                  className="absolute top-4 left-4 inline-flex items-center gap-2 h-10 pl-1.5 pr-4 rounded-full bg-white text-gray-900 text-[14px] font-semibold hover:bg-yellow-400 transition-colors">
                  <span className="w-7 h-7 rounded-full bg-yellow-400 flex items-center justify-center" aria-hidden="true">
                    <Play size={12} className="fill-gray-900 ml-0.5" />
                  </span>
                  Campus tour
                </button>
              )}
              {heroCover.illustrative && (
                <figcaption className="relative mt-3 text-[13px] text-gray-600">
                  Illustrative photo. This school hasn’t added its own photos yet.
                </figcaption>
              )}
            </figure>
          </div>
        </div>
      </header>

      {/* ── SECTION NAV ───────────────────────────────────────────────── */}
      <nav aria-label="On this page" className="sticky top-16 lg:top-[109px] z-30 bg-paper border-b border-gray-900/15">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 flex items-center gap-6 h-13 overflow-x-auto scrollbar-hide">
          {sections.map(({ id, label }) => (
            <button key={id} type="button" onClick={() => jumpTo(id)} aria-current={activeSection === id ? 'true' : undefined}
              className={`relative shrink-0 h-full text-[14px] font-semibold transition-colors ${
                activeSection === id ? 'text-gray-900' : 'text-gray-600 hover:text-gray-900'
              }`}>
              {label}
              <span className={`absolute left-0 right-0 bottom-0 h-[3px] bg-yellow-400 transition-opacity ${activeSection === id ? 'opacity-100' : 'opacity-0'}`} aria-hidden="true" />
            </button>
          ))}
          {school.contact?.phone && (
            <a href={`tel:${school.contact.phone}`} className="hidden md:inline-flex ml-auto shrink-0 text-[14px] font-semibold text-gray-900 tabular-nums underline underline-offset-4 decoration-gray-400 hover:decoration-gray-900">
              {school.contact.phone}
            </a>
          )}
        </div>
      </nav>

      {/* ── BODY ───────────────────────────────────────────────────────── */}
      <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 pb-20 sm:pb-28 grid lg:grid-cols-[1fr_22rem] gap-x-16 items-start">

        <div className="min-w-0">

          {/* ABOUT */}
          <Block id="sd-about" title="About the school">
            {school.description ? (
              <p className="text-[17px] leading-[1.7] text-gray-800 whitespace-pre-line max-w-[65ch]">{school.description}</p>
            ) : (
              <p className="text-[16px] leading-relaxed text-gray-700 max-w-[60ch]">
                {school.name} hasn’t written about itself yet. The details below come from its listing.
                {enquireHref && <> For anything else, <a href={enquireHref} className="font-semibold text-gray-900 underline underline-offset-4">ask the school directly</a>.</>}
              </p>
            )}

            <dl className="mt-8">
              {facts.map(([k, v]) => (
                <div key={k} className="grid grid-cols-[9rem_1fr] sm:grid-cols-[13rem_1fr] gap-4 py-3.5 border-b border-gray-900/15 first:border-t">
                  <dt className="text-[14px] text-gray-600">{k}</dt>
                  <dd className="text-[15px] text-gray-900">{v}</dd>
                </div>
              ))}
            </dl>

            {school.achievements?.length > 0 && (
              <div className="mt-10">
                <p className={eyebrow}>Achievements</p>
                <ol className="mt-3">
                  {school.achievements.slice(0, 6).map((ach, i) => {
                    const a = typeof ach === 'string' ? { title: ach } : ach;
                    return (
                      <li key={a.id || i} className="grid grid-cols-[4.5rem_1fr] gap-4 py-4 border-b border-gray-900/15">
                        <span className="font-display text-[1.35rem] leading-tight text-gray-500 tabular-nums">{a.year || '—'}</span>
                        <span>
                          <span className="block text-[16px] font-semibold text-gray-900">{a.title}</span>
                          {(a.description || a.category) && (
                            <span className="block mt-0.5 text-[14px] text-gray-600">{a.description || a.category}</span>
                          )}
                        </span>
                      </li>
                    );
                  })}
                </ol>
              </div>
            )}
          </Block>

          {/* PHOTOS */}
          {photos.length > 0 && (
            <Block id="sd-gallery" title="Photos"
              aside={photos.length > 6 && (
                <button type="button" onClick={() => setGalleryLightboxIdx(0)} className={`${textLink} text-gray-900`}>See all {photos.length}</button>
              )}>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {photos.slice(0, 6).map((src, i) => (
                  <button key={src + i} type="button" onClick={() => setGalleryLightboxIdx(i)}
                    className={`relative overflow-hidden group ${i === 0 ? 'sm:col-span-2 sm:row-span-2' : ''}`}
                    aria-label={`Open photo ${i + 1} of ${photos.length}`}>
                    <img src={src} alt="" loading="lazy" className="w-full h-full aspect-square object-cover group-hover:opacity-90 transition-opacity" />
                    {i === 5 && photos.length > 6 && (
                      <span className="absolute inset-0 bg-gray-900/70 flex items-center justify-center font-display text-[2rem] text-white">
                        +{photos.length - 6}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </Block>
          )}

          {/* VIDEOS */}
          {schoolVideos.length > 0 && (
            <Block id="sd-videos" title="Videos">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {schoolVideos.map((url, i) => (
                  <VideoTile key={url + i} url={url} title={`${school.name} — video ${i + 1}`}
                    onPlay={() => setVideoLightbox(url)} playSize="sm" previewStart={5} />
                ))}
              </div>
            </Block>
          )}

          {/* RESULTS */}
          {results.length > 0 && (
            <Block id="sd-results" title="Exam results"
              aside={<span className="text-[14px] text-gray-600">Top students, as reported by the school</span>}>
              <div className="grid sm:grid-cols-2 gap-4">
                {visibleResults.map(({ kind: k, r }, i) => (
                  <div key={r.id || `${k}-${i}`}>
                    {k === 'jamb' ? <JambCard report={r} /> : <WaecCard report={r} />}
                  </div>
                ))}
              </div>
              {results.length > 4 && (
                <button type="button" onClick={() => setShowAllResults((v) => !v)} className={`mt-4 ${textLink} text-gray-900`}>
                  {showAllResults ? 'Show fewer' : `Show all ${results.length} results`}
                </button>
              )}
            </Block>
          )}

          {/* FACILITIES */}
          {school.facilities?.length > 0 && (
            <Block id="sd-facilities" title="Facilities"
              aside={<span className="text-[14px] text-gray-600">{school.facilities.length} listed</span>}>
              <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-10">
                {school.facilities.map((f) => (
                  <li key={f} className="py-2.5 border-b border-gray-900/10 text-[15px] text-gray-800">{f}</li>
                ))}
              </ul>
            </Block>
          )}

          {/* FEES */}
          <Block id="sd-fees" title="Fees">
            {feeRows.length > 0 ? (
              <div className={`grid gap-px bg-gray-900/15 border border-gray-900/15 ${feeRows.length >= 2 ? 'sm:grid-cols-2' : ''}`}>
                {feeRows.map(({ label, value, note }) => (
                  <div key={label} className="p-6 bg-white">
                    <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-gray-700">{label}</p>
                    <p className="mt-3 font-display font-light text-[2.25rem] leading-none tabular-nums text-gray-900">{value}</p>
                    <p className="mt-2 text-[14px] text-gray-600">{note}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[16px] text-gray-700 max-w-[60ch]">
                The school hasn’t published its fees.
                {enquireHref && <> <a href={enquireHref} className="font-semibold text-gray-900 underline underline-offset-4">Ask them for the current fee schedule</a>.</>}
              </p>
            )}
            {school.fees?.notes && (
              <p className="mt-5 pl-4 border-l-[3px] border-yellow-400 text-[15px] leading-relaxed text-gray-800 max-w-[62ch]">{school.fees.notes}</p>
            )}
            {feeRows.length > 0 && (
              <p className="mt-4 text-[14px] text-gray-600">Fees change from session to session, so confirm the figure with the school before you pay.</p>
            )}
          </Block>

          {/* ADMISSION */}
          {admission.isOpen && (
            <section id="sd-admission" className="mt-12 sm:mt-16 scroll-mt-32 lg:scroll-mt-44 bg-yellow-400 text-gray-900 p-6 sm:p-9">
              <p className="text-[12px] font-semibold uppercase tracking-[0.16em]">
                Admission open{admission.session && ` · ${admission.session} session`}
              </p>
              <h2 className="mt-3 font-display font-light text-[2rem] sm:text-[2.6rem] leading-[1.02] tracking-[-0.03em] max-w-[20ch]">
                {school.name} is taking applications.
              </h2>
              {admission.description && (
                <p className="mt-4 text-[16px] leading-relaxed text-gray-900/85 max-w-[60ch]">{admission.description}</p>
              )}

              {admission.type === 'class-based' && openClasses.length > 0 && (
                <dl className="mt-6 max-w-md">
                  {openClasses.map((cls) => (
                    <div key={cls.name} className="flex justify-between gap-4 py-2.5 border-t border-gray-900/30 text-[15px]">
                      <dt>{cls.name}</dt>
                      <dd className="font-semibold tabular-nums">{cls.price > 0 ? `${naira(cls.price)} form` : 'Free form'}</dd>
                    </div>
                  ))}
                </dl>
              )}
              {admission.type === 'general' && admission.generalPrice > 0 && (
                <p className="mt-5 text-[16px]">Application form: <span className="font-semibold tabular-nums">{naira(admission.generalPrice)}</span></p>
              )}
              {admission.deadline && (
                <p className="mt-2 text-[15px] text-gray-900/80">Closes {longDate(admission.deadline)}</p>
              )}

              <button type="button" onClick={() => setShowAdmission(true)}
                className="mt-7 inline-flex items-center gap-2 h-12 px-6 rounded-full bg-gray-900 text-white text-[15px] font-semibold hover:bg-white hover:text-gray-900 transition-colors">
                Start your application <ArrowRight size={16} aria-hidden="true" />
              </button>
            </section>
          )}

          {/* REVIEWS */}
          <Block id="sd-reviews" title="Reviews"
            aside={user ? (!userReview && !showForm && (
              <button type="button" onClick={() => setShowForm(true)} className={`${textLink} text-gray-900`}>Write a review</button>
            )) : (
              <Link to="/login" className={`${textLink} text-gray-900`}>Log in to write a review</Link>
            )}>

            {reviewTotal > 0 && (
              <div className="mb-8 grid sm:grid-cols-[auto_1fr] gap-x-10 gap-y-5 items-center">
                <div>
                  <p className="font-display font-light text-[3.25rem] leading-none tabular-nums text-gray-900">{avgRating.toFixed(1)}</p>
                  <p className="mt-2 flex items-center gap-2 text-[14px] text-gray-600">
                    <Stars rating={avgRating} size={14} /> {reviewTotal} review{reviewTotal !== 1 ? 's' : ''}
                  </p>
                </div>
                <dl className="space-y-1.5 max-w-sm w-full">
                  {[5, 4, 3, 2, 1].map((star) => (
                    <div key={star} className="grid grid-cols-[3.5rem_1fr_1.5rem] items-center gap-3 text-[13px] text-gray-600">
                      <dt>{star} star{star !== 1 ? 's' : ''}</dt>
                      <dd className="h-1.5 bg-gray-900/10">
                        <span className="block h-full bg-gray-900" style={{ width: `${((reviewDist[star] || 0) / reviewTotal) * 100}%` }} />
                      </dd>
                      <dd className="text-right tabular-nums">{reviewDist[star] || 0}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}

            {showForm && (
              <form onSubmit={handleSubmitReview} className="mb-10 bg-white border border-gray-900/15 p-5 sm:p-6 space-y-5">
                <div className="flex items-start justify-between gap-4">
                  <p className="font-display text-[1.5rem] leading-tight text-gray-900">Your review of {school.name}</p>
                  <button type="button" onClick={() => setShowForm(false)} aria-label="Close the review form" className="text-gray-500 hover:text-gray-900">
                    <X size={20} />
                  </button>
                </div>
                <div>
                  <p className={`${eyebrow} mb-1`}>Rating</p>
                  <Stars rating={form.rating} size={24} interactive onChange={(r) => setForm((f) => ({ ...f, rating: r }))} />
                </div>
                <label className="block">
                  <span className={`block ${eyebrow} mb-2`}>What’s it mainly about?</span>
                  <select value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))} className={`${field} h-12`}>
                    {REVIEW_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </label>
                <label className="block">
                  <span className={`block ${eyebrow} mb-2`}>Headline (optional)</span>
                  <input type="text" maxLength={100} value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                    className={`${field} h-12`} />
                </label>
                <label className="block">
                  <span className={`block ${eyebrow} mb-2`}>Your experience</span>
                  <textarea rows={5} maxLength={1000} required value={form.text}
                    onChange={(e) => setForm((f) => ({ ...f, text: e.target.value }))}
                    placeholder="What would you tell another parent thinking about this school?"
                    className={`${field} py-3 resize-none`} />
                  <span className="mt-1 block text-right text-[12px] text-gray-500 tabular-nums">{form.text.length} / 1000</span>
                </label>
                <label className="flex items-center gap-2.5 text-[15px] text-gray-800 cursor-pointer">
                  <input type="checkbox" checked={form.isAnonymous} onChange={(e) => setForm((f) => ({ ...f, isAnonymous: e.target.checked }))} className="w-4 h-4 accent-green-700" />
                  Don’t show my name
                </label>
                <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                  <button type="submit" disabled={submitting} className={`${pillPrimary} disabled:opacity-50`}>
                    {submitting ? 'Posting…' : 'Post review'}
                  </button>
                  <button type="button" onClick={() => setShowForm(false)} className={`${textLink} text-gray-900`}>Cancel</button>
                </div>
              </form>
            )}

            {userReview && (
              <div className="mb-8 pl-4 border-l-[3px] border-green-700 flex items-start justify-between gap-4">
                <div>
                  <p className="text-[15px] font-semibold text-gray-900">You’ve reviewed this school.</p>
                  <p className="mt-1 text-[14px] text-gray-700">
                    {userReview.text?.slice(0, 120)}{userReview.text?.length > 120 ? '…' : ''}
                  </p>
                </div>
                <button type="button" onClick={() => handleDeleteReview(userReview._id)} className={`${textLink} text-gray-700 shrink-0`}>Delete</button>
              </div>
            )}

            {reviewsLoading ? (
              <div className="space-y-4" aria-busy="true">
                {[1, 2, 3].map((i) => <div key={i} className="h-24 skeleton-shimmer" />)}
              </div>
            ) : reviews.length === 0 ? (
              <p className="text-[16px] text-gray-700 max-w-[58ch]">
                No reviews yet. If your child goes here, or went here, yours would be the first and would help other parents a lot.
              </p>
            ) : (
              <ul>
                {reviews.map((r) => {
                  const reviewerName = r.isAnonymous ? 'A parent' : (r.user?.name || r.authorName || 'A parent');
                  const canDelete = user && (user._id === r.user?._id || user.role === 'admin');
                  return (
                    <li key={r._id} className="py-6 border-b border-gray-900/15 first:pt-0">
                      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                        <Stars rating={r.rating} size={14} />
                        <span className="text-[13px] text-gray-600">{shortDate(r.createdAt)}</span>
                      </div>
                      {r.title && <p className="mt-3 text-[16px] font-semibold text-gray-900">{r.title}</p>}
                      <p className="mt-2 font-display text-[1.2rem] leading-[1.5] text-gray-900 max-w-[62ch]">“{r.text}”</p>
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                        <p className="text-[14px] text-gray-700">
                          <span className="font-semibold text-gray-900">{reviewerName}</span>
                          {r.category && r.category !== 'General' && <span className="text-gray-600"> · on {r.category.toLowerCase()}</span>}
                        </p>
                        {canDelete && (
                          <button type="button" onClick={() => handleDeleteReview(r._id)}
                            className="inline-flex items-center gap-1.5 text-[13px] text-gray-500 hover:text-red-700">
                            <Trash2 size={13} aria-hidden="true" /> Delete
                          </button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}

            {reviewPages > 1 && (
              <div className="mt-6 flex items-center gap-4">
                <button type="button" disabled={reviewPage === 1} onClick={() => fetchReviews(school._id, reviewPage - 1)}
                  className={`${pillOutline} disabled:opacity-30 disabled:pointer-events-none`}>
                  <ArrowLeft size={15} aria-hidden="true" /> Newer
                </button>
                <span className="text-[14px] text-gray-600 tabular-nums">Page {reviewPage} of {reviewPages}</span>
                <button type="button" disabled={reviewPage === reviewPages} onClick={() => fetchReviews(school._id, reviewPage + 1)}
                  className={`${pillOutline} disabled:opacity-30 disabled:pointer-events-none`}>
                  Older <ArrowRight size={15} aria-hidden="true" />
                </button>
              </div>
            )}
          </Block>
        </div>

        {/* ── SIDEBAR ─────────────────────────────────────────────────── */}
        <aside className="hidden lg:block pt-16 sticky top-[180px] self-start">
          <div className="bg-green-800 text-white p-7">
            <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-white/65">
              {admission.isOpen ? 'Admission is open' : 'Get in touch'}
            </p>
            {tuition > 0 ? (
              <p className="mt-3 font-display font-light text-[2.6rem] leading-none tabular-nums text-white">
                {naira(tuition)}<span className="font-sans text-[15px] text-white/70"> a year</span>
              </p>
            ) : (
              <p className="mt-3 font-display text-[1.7rem] leading-tight text-white">Fees on request</p>
            )}
            {admission.isOpen && admission.deadline && (
              <p className="mt-3 text-[15px] text-white/85">Applications close {longDate(admission.deadline)}</p>
            )}

            {admission.isOpen ? (
              <button type="button" onClick={() => setShowAdmission(true)} className={`mt-6 ${pillMarigold} w-full justify-center`}>
                Apply for admission <ArrowRight size={16} aria-hidden="true" />
              </button>
            ) : enquireHref && (
              <a href={enquireHref} className={`mt-6 ${pillMarigold} w-full justify-center`}>
                Contact the school <ArrowRight size={16} aria-hidden="true" />
              </a>
            )}

            {(school.contact?.phone || school.contact?.email || school.contact?.website || fullAddress) && (
              <ul className="mt-7 text-[14px] text-white/85">
                {school.contact?.phone && (
                  <li className="py-2.5 border-t border-white/20">
                    <a href={`tel:${school.contact.phone}`} className="hover:text-white underline-offset-4 hover:underline tabular-nums">{school.contact.phone}</a>
                  </li>
                )}
                {school.contact?.email && (
                  <li className="py-2.5 border-t border-white/20 break-all">
                    <a href={`mailto:${school.contact.email}`} className="hover:text-white underline-offset-4 hover:underline">{school.contact.email}</a>
                  </li>
                )}
                {school.contact?.website && (
                  <li className="py-2.5 border-t border-white/20">
                    <a href={school.contact.website} target="_blank" rel="noopener noreferrer" className="hover:text-white underline-offset-4 hover:underline">
                      Visit their website
                    </a>
                  </li>
                )}
                {fullAddress && <li className="py-2.5 border-t border-white/20 leading-snug">{fullAddress}</li>}
              </ul>
            )}
          </div>

          <div className="mt-6 flex flex-wrap gap-x-6">
            <button type="button" onClick={handleAddToCompare} className={`${textLink} text-gray-900`}>Compare with another school</button>
            <button type="button" onClick={handleShare} className={`${textLink} text-gray-900`}>Share this page</button>
          </div>

          <div className="mt-10 pt-5 border-t border-gray-900">
            <p className={eyebrow}>After secondary school</p>
            <p className="mt-3 text-[15px] leading-relaxed text-gray-800">
              Thinking about university in the UK, Canada or the US? Our counsellors help with choosing, applying and the visa.
            </p>
            <Link to="/study-abroad" className={`mt-2 ${textLink} text-gray-900`}>Study abroad with us</Link>
          </div>
        </aside>
      </div>

      {/* ── MOBILE ACTION BAR ─────────────────────────────────────────── */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-gray-900">
        <div className="px-5 py-3 flex items-center gap-4">
          <div className="flex-1 min-w-0">
            {tuition > 0 ? (
              <p className="font-display text-[1.35rem] leading-none tabular-nums text-gray-900">
                {naira(tuition)}<span className="font-sans text-[13px] text-gray-600"> / yr</span>
              </p>
            ) : (
              <p className="text-[14px] text-gray-700">Fees on request</p>
            )}
            {admission.isOpen && <p className="mt-1 text-[12px] font-semibold text-green-700">Admission open</p>}
          </div>
          {admission.isOpen ? (
            <button type="button" onClick={() => setShowAdmission(true)}
              className="shrink-0 inline-flex items-center gap-2 h-12 px-5 rounded-full bg-gray-900 text-white text-[15px] font-semibold">
              Apply <ArrowRight size={15} aria-hidden="true" />
            </button>
          ) : enquireHref ? (
            <a href={enquireHref} className="shrink-0 inline-flex items-center gap-2 h-12 px-5 rounded-full bg-gray-900 text-white text-[15px] font-semibold">
              {school.contact?.email ? 'Email school' : 'Call school'} <ArrowRight size={15} aria-hidden="true" />
            </a>
          ) : (
            <button type="button" onClick={handleAddToCompare}
              className="shrink-0 inline-flex items-center h-12 px-5 rounded-full bg-gray-900 text-white text-[15px] font-semibold">
              Compare
            </button>
          )}
        </div>
      </div>

      {/* ── PHOTO LIGHTBOX ────────────────────────────────────────────── */}
      {galleryLightboxIdx !== null && photos[galleryLightboxIdx] && (
        <div className="fixed inset-0 z-[100] bg-gray-950/95 flex items-center justify-center p-4"
          role="dialog" aria-modal="true" aria-label="Photos" onClick={() => setGalleryLightboxIdx(null)}>
          <button type="button" aria-label="Close" className="absolute top-4 right-4 text-white/70 hover:text-white z-10">
            <X size={26} />
          </button>
          {photos.length > 1 && (
            <>
              <button type="button" aria-label="Previous photo" onClick={(e) => { e.stopPropagation(); prevPhoto(); }}
                className="absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 w-11 h-11 bg-white/15 hover:bg-white/30 rounded-full flex items-center justify-center text-white z-10">
                <ChevronLeft size={20} />
              </button>
              <button type="button" aria-label="Next photo" onClick={(e) => { e.stopPropagation(); nextPhoto(); }}
                className="absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 w-11 h-11 bg-white/15 hover:bg-white/30 rounded-full flex items-center justify-center text-white z-10">
                <ChevronRight size={20} />
              </button>
            </>
          )}
          <img src={photos[galleryLightboxIdx]} alt="" className="max-w-full max-h-[88vh] object-contain"
            onClick={(e) => e.stopPropagation()} />
          <p className="absolute bottom-4 left-1/2 -translate-x-1/2 text-white/60 text-[13px] tabular-nums">{galleryLightboxIdx + 1} of {photos.length}</p>
        </div>
      )}

      {/* ── VIDEO LIGHTBOX ────────────────────────────────────────────── */}
      {videoLightbox && (
        <div className="fixed inset-0 z-[100] bg-gray-950/95 flex items-center justify-center p-4"
          role="dialog" aria-modal="true" aria-label="Video" onClick={() => setVideoLightbox(null)}>
          <button type="button" aria-label="Close" className="absolute top-4 right-4 text-white/70 hover:text-white z-10">
            <X size={26} />
          </button>
          <div className="w-full max-w-4xl aspect-video" onClick={(e) => e.stopPropagation()}>
            <VideoTile url={videoLightbox} title={`${school.name} video`} playing />
          </div>
        </div>
      )}

      {showAdmission && admission.isOpen && (
        <AdmissionModal school={school} admission={admission} onClose={() => setShowAdmission(false)} />
      )}
    </div>
  );
}
