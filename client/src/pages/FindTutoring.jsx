import PageHero from '../components/PageHero';
import { Section, SectionHead, Steps, FAQBlock, pillPrimary, pillMarigold, textLink } from '../components/Editorial';
import { useState, useEffect, useCallback } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Pagination from '../components/Pagination';
import { useAuth } from '../context/AuthContext';
import { SlidersHorizontal, Star, CheckCircle, ArrowRight, X, ChevronDown } from 'lucide-react';
import api from '../utils/api';
import toast from 'react-hot-toast';

const WORLD_COUNTRIES = [
  'Nigeria', 'Ghana', 'Kenya', 'South Africa', 'Uganda', 'Tanzania', 'Rwanda',
  'Cameroon', 'Senegal', 'Ethiopia', 'Zimbabwe', 'Zambia', 'Ivory Coast',
  'United Kingdom', 'United States', 'Canada', 'Australia', 'Germany',
  'France', 'Netherlands', 'Ireland', 'New Zealand', 'UAE', 'Qatar',
  'Saudi Arabia', 'India', 'Pakistan', 'Malaysia', 'Singapore',
];

const CURRENCY_SYMBOLS = {
  NGN: '₦', USD: '$', GBP: '£', EUR: '€', GHS: 'GH₵',
  KES: 'KSh', ZAR: 'R', CAD: 'CA$', AUD: 'A$', INR: '₹', ZMW: 'ZK',
};

const LEVELS = [
  { value: '',           label: 'All Levels' },
  { value: 'primary',    label: 'Primary School' },
  { value: 'jss',        label: 'Junior Secondary (JSS)' },
  { value: 'sss',        label: 'Senior Secondary (SSS)' },
  { value: 'waec',       label: 'WAEC Preparation' },
  { value: 'jamb',       label: 'JAMB / UTME' },
  { value: 'neco',       label: 'NECO Preparation' },
  { value: 'gcse',       label: 'GCSE / IGCSE' },
  { value: 'a-level',    label: 'A-Level' },
  { value: 'ib',         label: 'IB Programme' },
  { value: 'sat',        label: 'SAT / ACT' },
  { value: 'university', label: 'University Level' },
  { value: 'adult',      label: 'Adult Learning' },
];

const POPULAR_SUBJECTS = [
  'Mathematics', 'English Language', 'Physics', 'Chemistry', 'Biology',
  'Economics', 'JAMB Prep', 'WAEC Prep', 'IELTS', 'Further Mathematics',
  'Computer Science', 'French', 'Spanish', 'SAT Prep', 'A-Level Maths',
];

const PRICE_RANGES = [
  { label: 'Budget',  min: '',      max: '3000',  hint: 'Under ₦3,000' },
  { label: 'Mid',     min: '3000',  max: '6000',  hint: '₦3,000–6,000' },
  { label: 'Premium', min: '6000',  max: '10000', hint: '₦6,000–10,000' },
  { label: 'Expert',  min: '10000', max: '',      hint: '₦10,000 and up' },
];

const BROWSE_SUBJECTS = [
  'Mathematics', 'English Language', 'Physics', 'Chemistry', 'Biology', 'Economics',
  'JAMB Prep', 'WAEC Prep', 'IELTS', 'Computer Science', 'Further Mathematics', 'SAT Prep',
];

const SORT_OPTIONS = [
  { value: 'featured',   label: 'Featured' },
  { value: 'rating',     label: 'Highest Rated' },
  { value: 'price_asc',  label: 'Price: Low → High' },
  { value: 'price_desc', label: 'Price: High → Low' },
  { value: 'newest',     label: 'Newest' },
];

const EMPTY = { search: '', subject: '', level: '', mode: '', country: '', minRate: '', maxRate: '' };

function formatRate(tutor) {
  if (!tutor.hourlyRateNaira) return null;
  const sym = CURRENCY_SYMBOLS[tutor.currency] || '₦';
  return `${sym}${tutor.hourlyRateNaira.toLocaleString()}`;
}

const eyebrow = 'block text-[12px] font-semibold uppercase tracking-[0.16em] text-gray-600';
const field = 'h-12 w-full border border-gray-900/30 bg-white px-3 text-[15px] text-gray-900';
const chip = (on) => `inline-flex items-center justify-center min-h-10 px-3.5 rounded-full border text-[14px] transition-colors ${
  on ? 'bg-gray-900 border-gray-900 text-white' : 'border-gray-900/25 text-gray-800 hover:border-gray-900'
}`;

const WHY_US = [
  'Every tutor is reviewed before going live',
  'WAEC, JAMB, IGCSE and international exams',
  'Pay in your tutor’s local currency',
  'Online or in-person sessions',
  'A discounted first session',
];

function initialsOf(name) {
  return name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
}

function TutorRow({ tutor }) {
  const [expanded, setExpanded] = useState(false);
  const name = tutor.displayName || tutor.user?.name || 'Tutor';
  const subjects = tutor.subjects || [];
  const bio = tutor.bio || '';
  const shortBio = bio.length > 180 ? bio.slice(0, 180) + '…' : bio;
  const rateStr = formatRate(tutor);
  const href = `/tutors/${tutor._id}`;
  const facts = [
    tutor.yearsExperience > 0 && `${tutor.yearsExperience} yrs experience`,
    tutor.totalSessions > 0 && `${tutor.totalSessions} lessons taught`,
    tutor.teachingMode?.includes('online') && 'Online',
    tutor.teachingMode?.includes('in-person') && 'In person',
    [tutor.city, tutor.country].filter(Boolean).join(', '),
  ].filter(Boolean);

  return (
    <li className="grid grid-cols-[3.5rem_1fr] sm:grid-cols-[5.5rem_1fr_11rem] gap-x-4 sm:gap-x-7 gap-y-4 py-7 border-b border-gray-900/15 max-md:gap-x-3 max-md:gap-y-2 max-md:py-3">
      <Link to={href} tabIndex={-1} aria-hidden="true" className="block">
        {tutor.profilePhoto ? (
          <img src={tutor.profilePhoto} alt="" loading="lazy"
            className="w-14 h-14 sm:w-[5.5rem] sm:h-[5.5rem] object-cover" />
        ) : (
          <span className="w-14 h-14 sm:w-[5.5rem] sm:h-[5.5rem] bg-green-800 text-white font-display text-[1.25rem] sm:text-[1.75rem] flex items-center justify-center">
            {initialsOf(name)}
          </span>
        )}
      </Link>

      <div className="min-w-0">
        <h3 className="font-display text-[1.4rem] sm:text-[1.6rem] leading-tight text-gray-900">
          <Link to={href} className="hover:underline underline-offset-4 decoration-1">{name}</Link>
        </h3>
        <p className="mt-1.5 max-md:mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[14px] text-gray-700">
          {tutor.isVerified && (
            <span className="inline-flex items-center gap-1 font-semibold text-green-700">
              <CheckCircle size={14} aria-hidden="true" /> Verified
            </span>
          )}
          {tutor.reviewCount > 0 && (
            <span className="inline-flex items-center gap-1">
              <Star size={14} className="text-yellow-500 fill-yellow-500" aria-hidden="true" />
              <span className="font-semibold text-gray-900">{tutor.rating.toFixed(1)}</span>
              <span className="text-gray-600">({tutor.reviewCount} review{tutor.reviewCount === 1 ? '' : 's'})</span>
            </span>
          )}
        </p>
        {facts.length > 0 && <p className="mt-1 text-[14px] text-gray-600 max-md:mt-0.5 max-md:line-clamp-1">{facts.join(' · ')}</p>}
        {subjects.length > 0 && (
          <p className="mt-3 text-[15px] text-gray-900 max-md:mt-1 max-md:line-clamp-1">
            {subjects.slice(0, 5).join(', ')}
            {subjects.length > 5 && <span className="text-gray-600"> +{subjects.length - 5} more</span>}
          </p>
        )}
        {bio && (
          <p className="hidden sm:block mt-2 text-[15px] leading-relaxed text-gray-700 max-w-[62ch]">
            {expanded ? bio : shortBio}
            {bio.length > 180 && (
              <button type="button" onClick={() => setExpanded(!expanded)}
                className="ml-1.5 font-semibold text-gray-900 underline underline-offset-4 decoration-1">
                {expanded ? 'Show less' : 'Read more'}
              </button>
            )}
          </p>
        )}
      </div>

      <div className="col-span-2 sm:col-span-1 flex sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-4 sm:gap-5 pt-4 sm:pt-0 max-md:pt-2 border-t sm:border-t-0 border-gray-900/10 sm:text-right">
        <div>
          {rateStr ? (
            <p className="font-display text-[1.6rem] leading-none tabular-nums text-gray-900">
              {rateStr}<span className="font-sans text-[13px] text-gray-600"> / class</span>
            </p>
          ) : (
            <p className="text-[14px] text-gray-600">Rate on request</p>
          )}
          {tutor.trialAvailable && (
            <p className="mt-1.5 text-[13px] font-semibold text-green-700">
              {tutor.trialDiscountPercent ?? 50}% off the first session
            </p>
          )}
        </div>
        <Link to={href}
          className="inline-flex items-center gap-2 h-11 px-5 max-md:px-4 rounded-full bg-gray-900 text-white text-[14px] font-semibold hover:bg-green-700 transition-colors whitespace-nowrap">
          Book session <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>
    </li>
  );
}

function MatchRow({ tutor }) {
  const name = tutor.displayName || tutor.user?.name || 'Tutor';
  const rateStr = tutor.hourlyRateNaira ? `₦${tutor.hourlyRateNaira.toLocaleString()} / class` : null;
  const reasons = (tutor.matchReasons || []).slice(0, 3);
  return (
    <li className="border-b border-white/20">
      <Link to={`/tutors/${tutor._id}`} className="group grid grid-cols-[3rem_1fr_auto] gap-4 py-5 items-center">
        {tutor.profilePhoto ? (
          <img src={tutor.profilePhoto} alt="" className="w-12 h-12 rounded-full object-cover" />
        ) : (
          <span className="w-12 h-12 rounded-full bg-white/15 text-white font-display text-[1.1rem] flex items-center justify-center">{initialsOf(name)}</span>
        )}
        <span className="min-w-0">
          <span className="block font-display text-[1.3rem] leading-tight text-white group-hover:underline underline-offset-4 decoration-1">
            {name}{tutor.isVerified && <CheckCircle size={14} className="inline ml-1.5 -mt-1 text-yellow-400" aria-label="Verified" />}
          </span>
          {reasons.length > 0 && <span className="block mt-1 text-[14px] text-white/80">{reasons.join(' · ')}</span>}
          <span className="block text-[13px] text-white/60">
            {[tutor.subjects?.slice(0, 2).join(', '), rateStr].filter(Boolean).join(' · ')}
          </span>
        </span>
        <span className="text-right">
          <span className="block font-display font-light text-[2rem] leading-none tabular-nums text-yellow-400">{tutor.percentage}%</span>
          <span className="block text-[12px] text-white/60">match</span>
        </span>
      </Link>
    </li>
  );
}

function SmartMatchWidget({ onMatch }) {
  const [q, setQ] = useState({ subject: '', level: '', mode: '' });
  const handleMatch = (e) => {
    e.preventDefault();
    if (!q.subject && !q.level) { toast.error('Please select at least a subject or level'); return; }
    onMatch(q);
  };
  return (
    <form onSubmit={handleMatch} className="pt-4 border-t border-gray-900">
      <p className={eyebrow}>Quick match</p>
      <p className="mt-2 font-display text-[1.5rem] leading-tight text-gray-900">Find the right tutor in a minute.</p>
      <div className="mt-5 space-y-3">
        <label className="block">
          <span className="sr-only">Subject</span>
          <select value={q.subject} onChange={e => setQ(p => ({ ...p, subject: e.target.value }))} className={field}>
            <option value="">Choose a subject</option>
            {POPULAR_SUBJECTS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="sr-only">Level</span>
          <select value={q.level} onChange={e => setQ(p => ({ ...p, level: e.target.value }))} className={field}>
            {LEVELS.map(l => <option key={l.value} value={l.value}>{l.label}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="sr-only">Mode</span>
          <select value={q.mode} onChange={e => setQ(p => ({ ...p, mode: e.target.value }))} className={field}>
            <option value="">Online or in person?</option>
            <option value="online">Online</option>
            <option value="in-person">In person</option>
          </select>
        </label>
        <button type="submit" className={`${pillPrimary} w-full justify-center`}>
          Show my matches <ArrowRight size={15} aria-hidden="true" />
        </button>
      </div>
    </form>
  );
}

function TutorAside({ onMatch }) {
  return (
    <aside className="space-y-12 lg:sticky lg:top-28">
      <div className="hidden lg:block"><SmartMatchWidget onMatch={onMatch} /></div>
      <div className="pt-4 border-t border-gray-900">
        <p className={eyebrow}>Why families choose us</p>
        <ul className="mt-3">
          {WHY_US.map((t) => (
            <li key={t} className="py-2.5 border-b border-gray-900/10 text-[15px] text-gray-800">{t}</li>
          ))}
        </ul>
      </div>
      <div className="bg-green-800 text-white p-6">
        <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-white/65">For tutors</p>
        <p className="mt-2 font-display text-[1.5rem] leading-tight text-white">Teach on your own terms.</p>
        <p className="mt-2 text-[14px] leading-relaxed text-white/80">Set your own rate and teach students in Nigeria and abroad.</p>
        <Link to="/become-a-tutor" className={`mt-5 ${pillMarigold} h-11 text-[14px]`}>
          Become a tutor <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>
    </aside>
  );
}

export default function FindTutoring() {
  const location = useLocation();
  const { user } = useAuth();

  const [tutors, setTutors] = useState([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState(EMPTY);
  const [sort, setSort] = useState('featured');
  const [showFilters, setShowFilters] = useState(false);
  const [matches, setMatches] = useState([]);

  const fetchMatches = useCallback(async () => {
    if (!user || user.role !== 'student') return;
    try {
      const { data } = await api.get('/tutors/match');
      setMatches(data.matches || []);
    } catch { /* non-critical */ }
  }, [user]);

  useEffect(() => { fetchMatches(); }, [fetchMatches]);

  const doFetch = async (page, f, s) => {
    setLoading(true);
    try {
      const params = { page, limit: 10, sort: s };
      if (f.search)  params.search  = f.search;
      if (f.subject) params.subject = f.subject;
      if (f.level)   params.level   = f.level;
      if (f.mode)    params.mode    = f.mode;
      if (f.country) params.country = f.country;
      if (f.minRate) params.minRate = f.minRate;
      if (f.maxRate) params.maxRate = f.maxRate;
      const { data } = await api.get('/tutors', { params });
      setTutors(data.tutors || []);
      setTotal(data.total || 0);
      setPages(data.pages || 1);
      setCurrentPage(page);
    } catch {
      toast.error('Failed to load tutors');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const sp = new URLSearchParams(location.search);
    const init = {
      search:  sp.get('search')  || '',
      subject: sp.get('subject') || '',
      level:   sp.get('level')   || '',
      mode:    sp.get('mode')    || '',
      country: sp.get('country') || '',
      minRate: sp.get('minRate') || '',
      maxRate: sp.get('maxRate') || '',
    };
    setFilters(init);
    doFetch(1, init, 'featured');
  }, [location.search]); // eslint-disable-line react-hooks/exhaustive-deps

  const update = (key, val) => {
    const next = { ...filters, [key]: val };
    setFilters(next);
    doFetch(1, next, sort);
  };

  const setPriceRange = (min, max) => {
    const already = filters.minRate === min && filters.maxRate === max;
    const next = { ...filters, minRate: already ? '' : min, maxRate: already ? '' : max };
    setFilters(next);
    doFetch(1, next, sort);
  };

  const clearAll = () => { setFilters(EMPTY); doFetch(1, EMPTY, sort); };
  const handleSearch = e => {
    e.preventDefault();
    document.getElementById('tutor-list')?.scrollIntoView({ behavior: 'smooth' });
  };
  const handleSort = s => { setSort(s); doFetch(1, filters, s); };
  const handleMatch = q => {
    const next = { ...EMPTY, subject: q.subject, level: q.level, mode: q.mode };
    setFilters(next);
    doFetch(1, next, sort);
    document.getElementById('tutor-list')?.scrollIntoView({ behavior: 'smooth' });
  };
  const browse = (key, val) => {
    update(key, val);
    document.getElementById('tutors')?.scrollIntoView({ behavior: 'smooth' });
  };

  const activeCount = [
    filters.subject, filters.level, filters.mode, filters.country,
    filters.minRate || filters.maxRate,
  ].filter(Boolean).length;

  return (
    <div className="min-h-screen bg-paper">

      <PageHero
        label="Tutoring"
        title="One-to-one tutors for WAEC, JAMB, IGCSE and beyond."
        intro="Verified tutors for WAEC, JAMB, GCSE, A-Level, SAT and IELTS — online or in person, with a discounted first session."
        image="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1100&q=75"
        imageAlt="Students working together around a laptop"
      >
        <form onSubmit={handleSearch} className="mt-9 grid sm:grid-cols-[1.4fr_1fr_1fr_auto] gap-3 items-end max-w-3xl max-md:grid-cols-2 max-md:gap-2">
          <label className="block max-md:col-span-2">
            <span className="block text-[12px] font-semibold uppercase tracking-[0.16em] text-gray-600 mb-2 max-md:mb-1">Subject</span>
            <select value={filters.subject} onChange={e => update("subject", e.target.value)} className="h-12 max-md:h-11 w-full border border-gray-900/30 bg-white px-3 text-[15px] text-gray-900">
              <option value="">Any subject</option>
              {POPULAR_SUBJECTS.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="block text-[12px] font-semibold uppercase tracking-[0.16em] text-gray-600 mb-2 max-md:mb-1">Level</span>
            <select value={filters.level} onChange={e => update("level", e.target.value)} className="h-12 max-md:h-11 w-full border border-gray-900/30 bg-white px-3 text-[15px] text-gray-900">
              {LEVELS.map(l => <option key={l.value} value={l.value}>{l.label}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="block text-[12px] font-semibold uppercase tracking-[0.16em] text-gray-600 mb-2 max-md:mb-1">Mode</span>
            <select value={filters.mode} onChange={e => update("mode", e.target.value)} className="h-12 max-md:h-11 w-full border border-gray-900/30 bg-white px-3 text-[15px] text-gray-900">
              <option value="">Any mode</option>
              <option value="online">Online</option>
              <option value="in-person">In person</option>
            </select>
          </label>
          <button type="submit" className="h-12 max-md:h-11 max-md:col-span-2 px-6 rounded-full bg-gray-900 text-white text-[15px] font-semibold hover:bg-green-700 transition-colors whitespace-nowrap">
            Find tutors
          </button>
        </form>
      </PageHero>

      {/* ── MATCHED FOR YOU (logged-in students only) ─────────────── */}
      {user?.role === 'student' && matches.length > 0 && (
        <Section tone="forest">
          <div className="grid lg:grid-cols-12 gap-x-12 gap-y-8">
            <div className="lg:col-span-4">
              <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-white/65">Matched for you</p>
              <h2 className="mt-3 font-display font-light text-[2.4rem] sm:text-[3rem] leading-[0.98] tracking-[-0.035em] text-white">
                Your best fits <span className="text-white/35" aria-hidden="true">/</span>
              </h2>
              <p className="mt-4 text-[15px] leading-relaxed text-white/80 max-w-[40ch]">Ranked by subject, level, schedule and teaching style from your learning profile.</p>
              <Link to="/student-onboarding" className={`mt-4 ${textLink} text-white`}>Refine my profile</Link>
            </div>
            <div className="lg:col-span-8">
              <ul className="border-t border-white/40">
                {matches.slice(0, 4).map(tutor => <MatchRow key={tutor._id} tutor={tutor} />)}
              </ul>
              {matches.length > 4 && (
                <p className="mt-4 text-[14px] text-white/70">
                  {matches.length - 4} more matched tutor{matches.length - 4 > 1 ? 's' : ''} in the list below.
                </p>
              )}
            </div>
          </div>
        </Section>
      )}

      {/* ── DIRECTORY ─────────────────────────────────────────────── */}
      <span id="tutors" className="block scroll-mt-24" aria-hidden="true" />
      <Section tone="paper" className="!pt-14 sm:!pt-16">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <div>
            <h2 className="font-display font-light text-[2.4rem] sm:text-[3.1rem] leading-[0.98] tracking-[-0.035em] text-gray-900">
              Tutors <span className="text-gray-400" aria-hidden="true">/</span>
            </h2>
            <p className="mt-3 text-[15px] text-gray-700" aria-live="polite">
              {loading ? 'Searching…' : (
                <><span className="font-semibold text-gray-900 tabular-nums">{total}</span> tutor{total !== 1 ? 's' : ''}
                  {filters.subject ? ` for ${filters.subject}` : ''}
                  {filters.level ? ` · ${LEVELS.find(l => l.value === filters.level)?.label}` : ''}
                  {filters.country ? ` in ${filters.country}` : ''}
                </>
              )}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <label className="relative">
              <span className="sr-only">Sort tutors</span>
              <select value={sort} onChange={e => handleSort(e.target.value)}
                className="h-11 border border-gray-900/30 bg-white pl-3 pr-9 text-[14px] text-gray-900 appearance-none cursor-pointer">
                {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
              <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-600 pointer-events-none" aria-hidden="true" />
            </label>
            <button type="button" onClick={() => setShowFilters(!showFilters)} aria-expanded={showFilters} aria-controls="tutor-filters"
              className={`inline-flex items-center gap-2 h-11 px-4 rounded-full border text-[14px] font-semibold transition-colors ${
                showFilters ? 'bg-gray-900 border-gray-900 text-white' : 'border-gray-900 text-gray-900 hover:bg-gray-900 hover:text-white'
              }`}>
              <SlidersHorizontal size={15} aria-hidden="true" /> Filters
              {activeCount > 0 && <span className="tabular-nums">({activeCount})</span>}
            </button>
          </div>
        </div>

        {/* Subject shortcuts */}
        <div className="mt-8 -mx-5 px-5 sm:mx-0 sm:px-0 overflow-x-auto scrollbar-none">
          <div className="flex gap-2 w-max sm:w-auto sm:flex-wrap">
            {POPULAR_SUBJECTS.map(s => (
              <button key={s} type="button" aria-pressed={filters.subject === s}
                onClick={() => update('subject', filters.subject === s ? '' : s)}
                className={`${chip(filters.subject === s)} whitespace-nowrap`}>
                {s}
              </button>
            ))}
          </div>
        </div>

        {/* Filter panel */}
        {showFilters && (
          <div id="tutor-filters" className="mt-8 grid sm:grid-cols-3 gap-x-10 gap-y-8 pt-5 border-t border-gray-900">
            <label className="block">
              <span className={`${eyebrow} mb-3`}>Tutor’s country</span>
              <select value={filters.country} onChange={e => update('country', e.target.value)} className={field}>
                <option value="">All countries</option>
                {WORLD_COUNTRIES.map(c => <option key={c}>{c}</option>)}
              </select>
            </label>
            <fieldset>
              <legend className={`${eyebrow} mb-3`}>Rate per class</legend>
              <div className="grid grid-cols-2 gap-2">
                {PRICE_RANGES.map(({ label, min, max, hint }) => {
                  const on = filters.minRate === min && filters.maxRate === max;
                  return (
                    <button key={label} type="button" aria-pressed={on} onClick={() => setPriceRange(min, max)}
                      className={`min-h-12 px-3 py-1.5 border text-left transition-colors ${on ? 'bg-gray-900 border-gray-900 text-white' : 'bg-white border-gray-900/25 text-gray-900 hover:border-gray-900'}`}>
                      <span className="block text-[14px] font-semibold">{label}</span>
                      <span className={`block text-[12px] ${on ? 'text-white/75' : 'text-gray-600'}`}>{hint}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>
            <fieldset>
              <legend className={`${eyebrow} mb-3`}>Teaching mode</legend>
              <div className="grid gap-2">
                {[
                  { label: 'Online', val: 'online', desc: 'Zoom, Meet or WhatsApp' },
                  { label: 'In person', val: 'in-person', desc: 'At home or an agreed place' },
                ].map(({ label, val, desc }) => {
                  const on = filters.mode === val;
                  return (
                    <button key={val} type="button" aria-pressed={on} onClick={() => update('mode', on ? '' : val)}
                      className={`min-h-12 px-3 py-1.5 border text-left flex items-center justify-between gap-3 transition-colors ${on ? 'bg-gray-900 border-gray-900 text-white' : 'bg-white border-gray-900/25 text-gray-900 hover:border-gray-900'}`}>
                      <span className="text-[14px] font-semibold">{label}</span>
                      <span className={`text-[12px] ${on ? 'text-white/75' : 'text-gray-600'}`}>{desc}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>
          </div>
        )}

        {/* Active filters */}
        {activeCount > 0 && (
          <div className="mt-6 flex flex-wrap items-center gap-2">
            <span className="text-[13px] text-gray-600 mr-1">Filtered by</span>
            {[
              filters.subject && { k: 'subject', label: filters.subject, clear: () => update('subject', '') },
              filters.level && { k: 'level', label: LEVELS.find(l => l.value === filters.level)?.label, clear: () => update('level', '') },
              filters.country && { k: 'country', label: filters.country, clear: () => update('country', '') },
              filters.mode && { k: 'mode', label: filters.mode === 'online' ? 'Online' : 'In person', clear: () => update('mode', '') },
              (filters.minRate || filters.maxRate) && { k: 'rate', label: PRICE_RANGES.find(p => p.min === filters.minRate && p.max === filters.maxRate)?.hint || 'Custom rate', clear: () => setPriceRange('', '') },
            ].filter(Boolean).map(({ k, label, clear }) => (
              <button key={k} type="button" onClick={clear} aria-label={`Remove filter: ${label}`}
                className="inline-flex items-center gap-1.5 min-h-9 px-3 rounded-full bg-gray-900 text-white text-[13px] hover:bg-green-700 transition-colors">
                {label} <X size={13} aria-hidden="true" />
              </button>
            ))}
            <button type="button" onClick={clearAll} className="ml-1 text-[13px] font-semibold text-gray-900 underline underline-offset-4 decoration-1 min-h-9">
              Clear all
            </button>
          </div>
        )}

        <div className="mt-10 grid lg:grid-cols-[1fr_19rem] gap-x-14 gap-y-14 items-start">
          {/* Tutor list */}
          <div id="tutor-list" className="min-w-0 scroll-mt-24">
            {loading ? (
              <ul className="border-t border-gray-900" aria-busy="true">
                {Array.from({ length: 5 }).map((_, i) => (
                  <li key={i} className="py-7 border-b border-gray-900/15 grid grid-cols-[3.5rem_1fr] sm:grid-cols-[5.5rem_1fr] gap-x-4 sm:gap-x-7">
                    <div className="w-14 h-14 sm:w-[5.5rem] sm:h-[5.5rem] skeleton-shimmer" />
                    <div className="space-y-3 pt-1">
                      <div className="h-6 w-1/2 skeleton-shimmer" />
                      <div className="h-4 w-3/4 skeleton-shimmer" />
                      <div className="h-4 w-2/3 skeleton-shimmer" />
                    </div>
                  </li>
                ))}
              </ul>
            ) : tutors.length === 0 ? (
              <div className="border-t border-gray-900 pt-10">
                <p className="font-display font-light text-[2rem] leading-tight text-gray-900">No tutors match yet.</p>
                <p className="mt-3 text-[16px] text-gray-700 max-w-[48ch]">
                  {activeCount > 0 ? 'Try removing a filter or two. New tutors join every week.' : 'We are onboarding tutors right now. Check back soon, or join as one.'}
                </p>
                <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
                  {activeCount > 0 && <button type="button" onClick={clearAll} className={pillPrimary}>Clear filters</button>}
                  <Link to="/become-a-tutor" className={`${textLink} text-gray-900`}>Register as a tutor</Link>
                </div>
              </div>
            ) : (
              <ul className="border-t border-gray-900">
                {tutors.map(t => <TutorRow key={t._id} tutor={t} />)}
              </ul>
            )}

            {!loading && <Pagination page={currentPage} pages={pages} onPage={(p) => doFetch(p, filters, sort)} />}
          </div>

          <TutorAside onMatch={handleMatch} />
        </div>
      </Section>

      {/* ── BROWSE BY SUBJECT / LEVEL ──────────────────────────────── */}
      <Section tone="deep">
        <div className="grid lg:grid-cols-12 gap-x-12 gap-y-12">
          <div className="lg:col-span-6">
            <h2 className="font-display font-light text-[2.2rem] sm:text-[2.8rem] leading-[1] tracking-[-0.03em] text-gray-900">
              By subject <span className="text-gray-400" aria-hidden="true">/</span>
            </h2>
            <ul className="mt-6 grid grid-cols-2 gap-x-8 max-md:gap-x-3 border-t border-gray-900">
              {BROWSE_SUBJECTS.map(s => (
                <li key={s} className="border-b border-gray-900/15">
                  <button type="button" onClick={() => browse('subject', s)}
                    className="w-full min-h-12 py-2 flex items-center justify-between gap-3 text-left text-[15px] text-gray-900 hover:text-green-700 group">
                    {s} <ArrowRight size={14} className="shrink-0 opacity-40 group-hover:opacity-100" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div className="lg:col-span-5 lg:col-start-8">
            <h2 className="font-display font-light text-[2.2rem] sm:text-[2.8rem] leading-[1] tracking-[-0.03em] text-gray-900">
              By level <span className="text-gray-400" aria-hidden="true">/</span>
            </h2>
            <ul className="ph-grid2 mt-6 border-t border-gray-900 max-md:gap-x-3! max-md:gap-y-0!">
              {LEVELS.filter(l => l.value).map(l => (
                <li key={l.value} className="border-b border-gray-900/15">
                  <button type="button" onClick={() => browse('level', l.value)}
                    className="w-full min-h-12 py-2 flex items-center justify-between gap-3 text-left text-[15px] text-gray-900 hover:text-green-700 group">
                    {l.label} <ArrowRight size={14} className="shrink-0 opacity-40 group-hover:opacity-100" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Section>

      {/* ── HOW 1:1 TUTORING WORKS ─────────────────────────────── */}
      <Section tone="white">
        <SectionHead title="How it works" label="First session to exam day"
          intro="Try a tutor at a discounted rate first. If the fit is right, subscribe to a weekly plan paid monthly in naira." />
        <Steps items={[
          { title: 'Search and match', desc: 'Filter by subject, exam, level, country, mode and budget. Compare ratings and reviews.' },
          { title: 'Book a first session', desc: 'Pick a date and time and pay the discounted first-session rate. The tutor confirms quickly.' },
          { title: 'Meet your tutor', desc: 'A live 30-minute session on Zoom or Meet with a shared whiteboard, so you can judge the fit.' },
          { title: 'Subscribe and learn', desc: 'Choose 1–5 sessions a week and your time slots. Sessions book automatically, with reminders.' },
        ]} />
      </Section>

      <Section tone="forest">
        <div className="flex flex-wrap items-end justify-between gap-8">
          <h2 className="font-display font-light text-[2.2rem] sm:text-[3rem] leading-[1] tracking-[-0.035em] text-white max-w-[20ch]">
            Try a tutor before you commit.
          </h2>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <a href="#tutors" className={pillMarigold}>Browse tutors</a>
            <Link to="/become-a-tutor" className={`${textLink} text-white`}>Become a tutor</Link>
          </div>
        </div>
      </Section>

      {/* ── FAQ ───────────────────────────────────────────────────── */}
      <Section tone="paper">
        <FAQBlock
          idPrefix="tutor-faq"
          intro="Everything families ask about tutors, sessions and payments."
          action={<Link to="/contact" className={`${textLink} text-gray-900`}>Ask a question</Link>}
          items={[
            { q: 'How can I book a first discounted session?', a: 'Choose “Book session” on any tutor. Log in or create a free account, pick your date and time, and pay the small discounted fee. The tutor confirms within their stated response time.' },
            { q: 'Which currencies are supported?', a: 'Tutors set their rates in their local currency — naira, US dollars, pounds, euros, cedis, shillings and more. You see each tutor\x27s rate in their currency.' },
            { q: 'Can I find tutors outside Nigeria?', a: 'Yes. Tutors are based in the UK, US, Canada, Ghana, Kenya, India and more. Use the country filter to narrow your search.' },
            { q: 'Who are the tutors on this platform?', a: 'Every tutor is reviewed before going live. We check qualifications, teaching experience and subject knowledge. Verified tutors carry a badge on their profile.' },
            { q: 'Can I get a tutor for WAEC and JAMB?', a: 'Yes. Choose “WAEC Prep” or “JAMB Prep” in the subject filter to find specialists for Nigerian exams.' },
            { q: 'How does online tutoring work?', a: 'Online sessions run on Zoom, Google Meet or WhatsApp Video, agreed with your tutor. In-person tutors visit your home or meet at an agreed place.' },
          ]}
        />
      </Section>
    </div>
  );
}
