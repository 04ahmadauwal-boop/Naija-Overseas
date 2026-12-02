import { useState, useEffect, useMemo, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import ChangePasswordSection from '../../components/ChangePasswordSection';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import {
  LayoutDashboard, BookOpen, Star, Settings, ExternalLink, Video,
  ChevronLeft, ChevronRight, Users, GraduationCap, Edit2, CalendarCheck,
  HelpCircle, Plus, DollarSign, ArrowRight,
} from 'lucide-react';
import { TodayScheduleBanner, ClassStartButton } from '../../components/ClassSchedule';
import OtherOption from '../../components/OtherOption';
import TutorApplicationBanner from '../../components/TutorApplicationBanner';
import { TutorAnalytics, TutorEarningsChart } from '../../components/dashboard/RoleAnalytics';
import DashboardShell from '../../components/dashboard/DashboardShell';
import useTabParam from '../../components/dashboard/useTabParam';
import TutorReviewStatus from '../../components/dashboard/TutorReviewStatus';
import {
  SectionTitle, Panel, Empty, Loading, Status, StatusText, Figures, Facts, Note, FilterTabs, Chip, Toggle, Modal,
  eyebrow, input, label, btn, btnOutline, btnSm, btnSmOutline, link, linkDanger, box,
} from '../../components/dashboard/ui';

const CURRENCY_SYMBOLS = {
  NGN: '₦', USD: '$', GBP: '£', EUR: '€', GHS: 'GH₵',
  KES: 'KSh', ZAR: 'R', CAD: 'CA$', AUD: 'A$', INR: '₹', ZMW: 'ZK',
};

const CURRENCIES = [
  { value: 'NGN', label: 'Nigerian Naira (₦)' },
  { value: 'USD', label: 'US Dollar ($)' },
  { value: 'GBP', label: 'British Pound (£)' },
  { value: 'EUR', label: 'Euro (€)' },
  { value: 'GHS', label: 'Ghanaian Cedi (GH₵)' },
  { value: 'KES', label: 'Kenyan Shilling (KSh)' },
  { value: 'ZAR', label: 'South African Rand (R)' },
  { value: 'CAD', label: 'Canadian Dollar (CA$)' },
  { value: 'AUD', label: 'Australian Dollar (A$)' },
  { value: 'INR', label: 'Indian Rupee (₹)' },
];

const WORLD_COUNTRIES = [
  'Nigeria', 'Ghana', 'Kenya', 'South Africa', 'Uganda', 'Tanzania', 'Rwanda',
  'Cameroon', 'Senegal', 'Ethiopia', 'Zimbabwe', 'Zambia', 'Ivory Coast',
  'United Kingdom', 'United States', 'Canada', 'Australia', 'Germany',
  'France', 'Netherlands', 'Ireland', 'New Zealand', 'UAE', 'Qatar',
  'Saudi Arabia', 'India', 'Pakistan', 'Malaysia', 'Singapore', 'Other',
];

const ALL_SUBJECTS = [
  'Mathematics', 'Further Mathematics', 'English Language', 'Literature in English',
  'Physics', 'Chemistry', 'Biology', 'Agricultural Science', 'Economics', 'Government',
  'Geography', 'History', 'Commerce', 'Financial Accounting', 'JAMB Prep', 'WAEC Prep',
  'NECO Prep', 'IELTS', 'TOEFL', 'SAT', 'ACT', 'GCSE Mathematics', 'GCSE English',
  'A-Level Mathematics', 'A-Level Physics', 'A-Level Chemistry', 'A-Level Biology',
  'Computer Science', 'Web Development', 'Python', 'Data Science',
  'French', 'Spanish', 'Arabic', 'Yoruba', 'Igbo', 'Hausa',
  'Music', 'Fine Arts',
];

const ALL_LEVELS = [
  { value: 'primary', label: 'Primary school' },
  { value: 'jss', label: 'Junior secondary (JSS)' },
  { value: 'sss', label: 'Senior secondary (SSS)' },
  { value: 'waec', label: 'WAEC preparation' },
  { value: 'jamb', label: 'JAMB / UTME' },
  { value: 'neco', label: 'NECO preparation' },
  { value: 'gcse', label: 'GCSE / IGCSE' },
  { value: 'a-level', label: 'A-Level' },
  { value: 'sat', label: 'SAT / ACT' },
  { value: 'ib', label: 'IB Programme' },
  { value: 'university', label: 'University level' },
  { value: 'adult', label: 'Adult learners' },
];

const TABS = [
  { id: 'overview',     label: 'Overview',        icon: LayoutDashboard },
  { id: 'bookings',     label: 'Bookings',        icon: BookOpen },
  { id: 'subscribers',  label: 'Subscribers',     icon: Users },
  { id: 'calendar',     label: 'Calendar',        icon: CalendarCheck },
  { id: 'quiz',         label: 'Quiz questions',  icon: HelpCircle },
  { id: 'profile',      label: 'My profile',      icon: Edit2 },
  { id: 'reviews',      label: 'Reviews',         icon: Star },
  { id: 'earnings',     label: 'Earnings',        icon: DollarSign },
  { id: 'settings',     label: 'Settings',        icon: Settings },
];

const BOTTOM_TABS = [
  { id: 'overview',     label: 'Home',        icon: LayoutDashboard },
  { id: 'bookings',     label: 'Bookings',    icon: BookOpen },
  { id: 'quiz',         label: 'Quiz',        icon: HelpCircle },
  { id: 'profile',      label: 'Profile',     icon: Edit2 },
  { id: 'earnings',     label: 'Earnings',    icon: DollarSign },
];

function formatDate(d) {
  if (!d) return '';
  try { return new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); }
  catch { return d; }
}

function StarRow({ rating, size = 13 }) {
  return (
    <span className="inline-flex items-center gap-px" role="img" aria-label={`${Math.round(rating)} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} size={size} aria-hidden="true" className={n <= Math.round(rating) ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300 fill-gray-300'} />
      ))}
    </span>
  );
}

const BOOKING_LABEL = { pending: 'Needs your reply', confirmed: 'Confirmed', upcoming: 'Confirmed', completed: 'Done', cancelled: 'Cancelled' };
const BookingStatus = ({ status }) => <StatusText status={status} label={BOOKING_LABEL[status]} />;

/** "First session, discounted" or "Weekly plan, ₦20,000 a month" */
const bookingKind = (b) => [
  b.isTrial && 'First session, discounted',
  b.subscriptionId && `Weekly plan, ₦${(b.subscriptionId.monthlyRate || 0).toLocaleString()} a month`,
].filter(Boolean).join(' · ');

/** Opens an ad-hoc live classroom in a new tab. */
function startClass() {
  const roomId = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  window.open(`/learning?session=${roomId}`, '_blank');
}

// ─── OVERVIEW TAB ────────────────────────────────────────────────────────────
// Tabs that need a submitted tutor profile
const LOCKED_WITHOUT_PROFILE = {
  profile:  'Editing your public profile',
  quiz:     'Quiz questions for students',
  reviews:  'Student reviews',
  earnings: 'Earnings and payouts',
};

function LockedUntilSubmitted({ what }) {
  return (
    <div className={`${box} p-8 sm:p-10 max-w-2xl`}>
      <p className={eyebrow}>Available after you submit</p>
      <h2 className="mt-3 font-display text-[1.75rem] leading-tight text-gray-900">{what} opens once your application is in.</h2>
      <p className="mt-3 text-[15px] text-gray-700">
        Finish your tutor profile whenever you are ready. Your progress is saved as you go, and this section opens after our team approves you.
      </p>
      <Link to="/become-a-tutor" className={`${btn} mt-6`}>Continue my application</Link>
    </div>
  );
}

function OverviewTab({ profile, noProfile, bookings, setActiveTab, onProfileUpdated }) {
  const upcomingBookings = bookings.filter((b) => !['completed', 'cancelled'].includes(b.status));
  const fields = [profile?.headline, profile?.bio, profile?.subjects?.length, profile?.levels?.length, profile?.hourlyRateNaira];
  const missing = [
    !profile?.headline && 'a headline',
    !profile?.bio && 'a short bio',
    !profile?.subjects?.length && 'your subjects',
    !profile?.levels?.length && 'the levels you teach',
    !profile?.hourlyRateNaira && 'your hourly rate',
  ].filter(Boolean);
  const pct = Math.round((fields.filter(Boolean).length / fields.length) * 100);

  return (
    <div className="space-y-10">
      {!noProfile && profile && (
        <TutorReviewStatus profile={profile} onUpdated={onProfileUpdated} onEditProfile={() => setActiveTab('profile')} />
      )}

      <TodayScheduleBanner sessions={upcomingBookings} role="tutor" />

      {!noProfile && <TutorAnalytics bookings={bookings} profile={profile} />}

      {pct < 100 && !noProfile && (
        <Panel title={`Your profile is ${pct}% complete`}>
          <div className="h-1.5 bg-gray-900/10" aria-hidden="true">
            <div className="h-full bg-gray-900" style={{ width: `${pct}%` }} />
          </div>
          <p className="mt-3 text-[14px] text-gray-700">
            Students book tutors whose profiles are complete. Still to add: {missing.join(', ')}.{' '}
            <button type="button" onClick={() => setActiveTab('profile')} className={link}>Finish my profile</button>
          </p>
        </Panel>
      )}

      <div className="grid lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-5 items-start">
        <Panel title="Latest bookings" bodyClass="" action={
          <button type="button" onClick={() => setActiveTab('bookings')} className={link}>See all <ArrowRight size={13} aria-hidden="true" /></button>
        }>
          {bookings.length === 0 ? (
            <p className="px-5 py-6 text-[14px] text-gray-700">No bookings yet. Students find you through your public profile, so share the link with people you already teach.</p>
          ) : (
            <ul>
              {bookings.slice(0, 5).map((b) => (
                <li key={b._id} className="flex items-center gap-3 px-5 py-3 border-b border-gray-900/10 last:border-0">
                  <div className="flex-1 min-w-0">
                    <p className="text-[14px] font-semibold text-gray-900 truncate">{b.user?.name || b.name || 'Student'}</p>
                    <p className="text-[12.5px] text-gray-600">{[formatDate(b.date), b.timeSlot].filter(Boolean).join(' · ')}</p>
                  </div>
                  <BookingStatus status={b.status} />
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <section aria-labelledby="teach-h">
          <h2 id="teach-h" className={eyebrow}>Teach</h2>
          <ul className="mt-3 border-t border-gray-900">
            {[
              { label: 'Start a class now', note: 'Whiteboard, files and homework. No booking needed.', onClick: startClass, icon: Video },
              { label: 'Open the learning hub', note: 'Notes, quizzes, progress and chat with students.', to: '/learning', icon: GraduationCap },
              { label: 'See your calendar', note: 'Sessions by date.', onClick: () => setActiveTab('calendar'), icon: CalendarCheck },
            ].map(({ label: l, note, onClick, to, icon: Icon }) => {
              const inner = (
                <>
                  <Icon size={16} className="mt-0.5 text-gray-500 group-hover:text-green-700 shrink-0" aria-hidden="true" />
                  <span className="flex-1">
                    <span className="block text-[14px] font-semibold text-gray-900 group-hover:text-green-700">{l}</span>
                    <span className="block text-[13px] text-gray-600">{note}</span>
                  </span>
                  <ArrowRight size={14} className="mt-1 opacity-40 group-hover:opacity-100" aria-hidden="true" />
                </>
              );
              const cls = 'group flex items-start gap-3 w-full py-3 text-left';
              return (
                <li key={l} className="border-b border-gray-900/15">
                  {to ? <Link to={to} className={cls}>{inner}</Link> : <button type="button" onClick={onClick} className={cls}>{inner}</button>}
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
}

// ─── BOOKINGS TAB ────────────────────────────────────────────────────────────
function BookingsTab({ bookings: initialBookings, loading }) {
  const [filter, setFilter]           = useState('all');
  const [bookings, setBookings]       = useState(initialBookings);
  const [acting, setActing]           = useState(null);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [linkInputs, setLinkInputs]   = useState({});   // bookingId → typed URL
  const [settingLink, setSettingLink] = useState(null);  // bookingId being saved

  useEffect(() => { setBookings(initialBookings); }, [initialBookings]);

  const handleSetLink = async (bookingId) => {
    const url = (linkInputs[bookingId] || '').trim();
    if (!url) return toast.error('Paste the meeting link first.');
    setSettingLink(bookingId);
    try {
      const { data } = await api.patch(`/bookings/${bookingId}/set-link`, { callLink: url });
      setBookings((prev) => prev.map((b) => b._id === bookingId ? data.booking : b));
      setLinkInputs((prev) => ({ ...prev, [bookingId]: '' }));
      toast.success('Link saved. We’ve emailed it to the student.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'We couldn’t save that link.');
    } finally {
      setSettingLink(null);
    }
  };

  const count = (s) => bookings.filter((b) => b.status === s).length;
  const filters = [
    ['all', 'All', bookings.length],
    ['pending', 'Needs your reply', count('pending')],
    ['confirmed', 'Confirmed', count('confirmed')],
    ['completed', 'Done', count('completed')],
    ['cancelled', 'Declined', count('cancelled')],
  ];
  const filtered = filter === 'all' ? bookings : bookings.filter((b) => b.status === filter);

  const handleAction = async (bookingId, action) => {
    setActing(bookingId);
    try {
      const { data } = await api.patch(`/bookings/${bookingId}/tutor-action`, { action });
      setBookings((prev) => prev.map((b) => b._id === bookingId ? data.booking : b));
      toast.success(action === 'confirm' ? 'Confirmed. The student has been told.' : action === 'complete' ? 'Marked as done' : 'Declined');
    } catch (err) {
      toast.error(err.response?.data?.message || 'That didn’t work. Please try again.');
    } finally {
      setActing(null);
    }
  };

  return (
    <div className="space-y-6">
      <FilterTabs value={filter} onChange={setFilter} options={filters} label="Filter bookings" />

      {loading ? (
        <Loading>Loading bookings…</Loading>
      ) : filtered.length === 0 ? (
        <Empty title={filter === 'all' ? 'No bookings yet.' : 'Nothing here right now.'}>
          {filter === 'all' ? 'When a student books a session with you, it shows up here for you to confirm.' : 'Try another filter.'}
        </Empty>
      ) : (
        <ul className={box}>
          {filtered.map((b) => {
            const busy = acting === b._id;
            const editingLink = linkInputs[b._id] !== undefined && linkInputs[b._id] !== '';
            return (
              <li key={b._id} className={`px-5 py-5 border-b border-gray-900/10 last:border-0 ${b.status === 'pending' ? 'border-l-[3px] border-l-yellow-400' : ''}`}>
                <div className="grid sm:grid-cols-[minmax(0,1fr)_auto] gap-x-6 gap-y-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <p className="text-[15px] font-semibold text-gray-900">{b.user?.name || b.name || 'Student'}</p>
                      <BookingStatus status={b.status} />
                    </div>
                    <p className="mt-0.5 text-[13px] text-gray-700">{[formatDate(b.date), b.timeSlot].filter(Boolean).join(' · ')}</p>
                    {bookingKind(b) && <p className="text-[13px] text-gray-600">{bookingKind(b)}</p>}
                    <p className="text-[13px] text-gray-600 truncate">{[b.user?.email || b.email, b.phone].filter(Boolean).join(' · ')}</p>
                    {b.notes && <p className="mt-1 text-[13px] text-gray-700 line-clamp-2 max-w-prose">{b.notes}</p>}
                  </div>

                  <div className="flex flex-col gap-2 sm:items-end sm:min-w-56">
                    {b.status === 'pending' && (
                      <div className="flex items-center gap-4">
                        <button type="button" onClick={() => handleAction(b._id, 'decline')} disabled={busy} className={linkDanger}>Decline</button>
                        <button type="button" onClick={() => handleAction(b._id, 'confirm')} disabled={busy} className={btnSm}>
                          {busy ? 'Confirming…' : 'Confirm session'}
                        </button>
                      </div>
                    )}

                    {b.status === 'confirmed' && (b.callLink && !editingLink ? (
                      <div className="flex flex-col gap-1.5 sm:items-end">
                        <ClassStartButton callLink={b.callLink} date={b.date} timeSlot={b.timeSlot} />
                        <button type="button" onClick={() => setLinkInputs((prev) => ({ ...prev, [b._id]: b.callLink }))} className="text-[13px] text-gray-700 underline underline-offset-4">
                          Change meeting link
                        </button>
                      </div>
                    ) : (
                      <form onSubmit={(e) => { e.preventDefault(); handleSetLink(b._id); }} className="w-full sm:w-72">
                        <label htmlFor={`link-${b._id}`} className="block text-[13px] font-semibold text-gray-900 mb-1">
                          {b.callLink ? 'New meeting link' : 'Add the meeting link'}
                        </label>
                        <div className="flex gap-2">
                          <input id={`link-${b._id}`} value={linkInputs[b._id] || ''}
                            onChange={(e) => setLinkInputs((prev) => ({ ...prev, [b._id]: e.target.value }))}
                            placeholder="Google Meet or Zoom link" className={`${input} py-2 min-w-0`} />
                          <button type="submit" disabled={settingLink === b._id} className={btnSm}>{settingLink === b._id ? 'Saving…' : 'Save'}</button>
                        </div>
                        <p className="mt-1 text-[12.5px] text-gray-600">We email it to the student as soon as you save.</p>
                      </form>
                    ))}

                    <div className="flex items-center gap-4">
                      <button type="button" onClick={() => setSelectedBooking(b)} className={link}>About this student</button>
                      {b.status === 'confirmed' && (
                        <button type="button" onClick={() => handleAction(b._id, 'complete')} disabled={busy} className={link}>Mark as done</button>
                      )}
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {selectedBooking && (
        <StudentDetailModal booking={selectedBooking} allBookings={bookings} onClose={() => setSelectedBooking(null)} />
      )}
    </div>
  );
}

// ─── SUBSCRIBERS TAB ─────────────────────────────────────────────────────────
function SubscribersTab() {
  const [subs, setSubs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/subscriptions/tutor')
      .then(({ data }) => setSubs(data.subscriptions || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const active = subs.filter((s) => s.status === 'active');
  const monthly = active.reduce((sum, s) => sum + (s.monthlyRate || 0), 0);

  if (loading) return <Loading>Loading subscribers…</Loading>;

  return (
    <div className="space-y-8 max-w-4xl">
      {active.length > 0 && (
        <Figures items={[
          { label: 'Earned each month from plans', value: `₦${monthly.toLocaleString()}` },
          { label: active.length === 1 ? 'Active subscriber' : 'Active subscribers', value: active.length },
        ]} />
      )}

      {subs.length === 0 ? (
        <Empty title="No subscribers yet.">When a student moves onto a weekly plan with you after their first session, they appear here.</Empty>
      ) : (
        <ul className={box}>
          {subs.map((sub) => (
            <li key={sub._id} className="px-5 py-4 border-b border-gray-900/10 last:border-0">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div className="min-w-0">
                  <p className="text-[15px] font-semibold text-gray-900">{sub.student?.name || 'Student'}</p>
                  <p className="text-[13px] text-gray-600">{sub.student?.email}</p>
                </div>
                <StatusText status={sub.status} />
              </div>
              <p className="mt-1.5 text-[13px] text-gray-700">
                {[
                  `₦${(sub.monthlyRate || 0).toLocaleString()} a month`,
                  `${sub.timesPerWeek} ${sub.timesPerWeek === 1 ? 'session' : 'sessions'} a week`,
                  `${sub.sessionDuration} minutes each`,
                  sub.renewalDate && `renews ${formatDate(sub.renewalDate)}`,
                ].filter(Boolean).join(' · ')}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ─── PROFILE TAB ─────────────────────────────────────────────────────────────
function ProfileTab({ profile, onRefresh }) {
  const [form, setForm] = useState({
    headline: profile?.headline || '',
    bio: profile?.bio || '',
    yearsExperience: profile?.yearsExperience || '',
    subjects: profile?.subjects || [],
    levels: profile?.levels || [],
    teachingMode: profile?.teachingMode || [],
    country: profile?.country || 'Nigeria',
    state: profile?.state || '',
    city: profile?.city || '',
    currency: profile?.currency || 'NGN',
    hourlyRateNaira: profile?.hourlyRateNaira || '',
    groupRateNaira: profile?.groupRateNaira || '',
    trialAvailable: profile?.trialAvailable !== false,
    trialDurationMins: profile?.trialDurationMins || 30,
    trialDiscountPercent: profile?.trialDiscountPercent ?? 50,
    responseTime: profile?.responseTime || 'Within 24 hours',
  });
  const [saving, setSaving] = useState(false);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const toggle = (k, v) => {
    const arr = form[k];
    set(k, arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  };

  const handleSave = async (e) => {
    e?.preventDefault();
    setSaving(true);
    try {
      await api.patch('/tutors/me', {
        ...form,
        hourlyRateNaira: form.hourlyRateNaira ? Number(form.hourlyRateNaira) : undefined,
        groupRateNaira: form.groupRateNaira ? Number(form.groupRateNaira) : undefined,
        yearsExperience: form.yearsExperience ? Number(form.yearsExperience) : 0,
      });
      toast.success('Profile saved');
      onRefresh();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'We couldn’t save your profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const sym = CURRENCY_SYMBOLS[form.currency] || '₦';
  const firstSessionPrice = Math.round(Number(form.hourlyRateNaira) * (1 - form.trialDiscountPercent / 100) * (form.trialDurationMins / 60));

  return (
    <form onSubmit={handleSave} className="space-y-6 max-w-3xl">
      <Panel title="About you">
        <div className="space-y-4">
          <div>
            <label htmlFor="p-headline" className={label}>Headline</label>
            <input id="p-headline" value={form.headline} onChange={(e) => set('headline', e.target.value)} maxLength={120}
              placeholder="WAEC maths tutor, 8 years in Lagos classrooms" className={input} />
            <p className="mt-1 text-[12.5px] text-gray-600">One line students see under your name. {120 - form.headline.length} characters left.</p>
          </div>
          <div>
            <label htmlFor="p-bio" className={label}>Bio</label>
            <textarea id="p-bio" value={form.bio} onChange={(e) => set('bio', e.target.value)} rows={5}
              placeholder="How you teach, who you teach best, and results you’re proud of."
              className={`${input} resize-none`} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="p-years" className={label}>Years teaching</label>
              <input id="p-years" type="number" min="0" value={form.yearsExperience} onChange={(e) => set('yearsExperience', e.target.value)} className={input} />
            </div>
            <div>
              <label htmlFor="p-resp" className={label}>You usually reply</label>
              <select id="p-resp" value={form.responseTime} onChange={(e) => set('responseTime', e.target.value)} className={input}>
                <option>Within 1 hour</option>
                <option>Within 3 hours</option>
                <option>Within 24 hours</option>
                <option>Within 48 hours</option>
              </select>
            </div>
          </div>
        </div>
      </Panel>

      <Panel title="Subjects" action={<span className="text-[13px] text-gray-600">{form.subjects.length} chosen</span>}>
        <div className="flex flex-wrap gap-2 max-h-56 overflow-y-auto">
          {ALL_SUBJECTS.map((s) => <Chip key={s} on={form.subjects.includes(s)} onClick={() => toggle('subjects', s)}>{s}</Chip>)}
          <OtherOption
            noun="subject"
            presets={ALL_SUBJECTS.map((s) => ({ value: s, label: s }))}
            selected={form.subjects}
            onAdd={(v) => set('subjects', [...form.subjects, v])}
            onRemove={(v) => set('subjects', form.subjects.filter((x) => x !== v))}
            placeholder="e.g. Robotics, Sign Language, Portuguese"
          />
        </div>
      </Panel>

      <Panel title="Who you teach">
        <div className="flex flex-wrap gap-2">
          {ALL_LEVELS.map(({ value, label: l }) => <Chip key={value} on={form.levels.includes(value)} onClick={() => toggle('levels', value)}>{l}</Chip>)}
          <OtherOption
            noun="level"
            presets={ALL_LEVELS}
            selected={form.levels}
            onAdd={(v) => set('levels', [...form.levels, v])}
            onRemove={(v) => set('levels', form.levels.filter((x) => x !== v))}
            placeholder="e.g. Nursery, Special needs learners"
          />
        </div>
      </Panel>

      <Panel title="Where you teach">
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {[{ value: 'online', label: 'Online' }, { value: 'in-person', label: 'In person' }].map(({ value, label: l }) => (
              <Chip key={value} on={form.teachingMode.includes(value)} onClick={() => toggle('teachingMode', value)}>{l}</Chip>
            ))}
          </div>
          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="p-country" className={label}>Country</label>
              <select id="p-country" value={form.country} onChange={(e) => set('country', e.target.value)} className={input}>
                {WORLD_COUNTRIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="p-state" className={label}>State or region</label>
              <input id="p-state" value={form.state} onChange={(e) => set('state', e.target.value)} placeholder="Lagos" className={input} />
            </div>
            <div>
              <label htmlFor="p-city" className={label}>City</label>
              <input id="p-city" value={form.city} onChange={(e) => set('city', e.target.value)} placeholder="Lekki" className={input} />
            </div>
          </div>
        </div>
      </Panel>

      <Panel title="Your rates">
        <div className="space-y-5">
          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="p-cur" className={label}>Currency</label>
              <select id="p-cur" value={form.currency} onChange={(e) => set('currency', e.target.value)} className={input}>
                {CURRENCIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="p-rate" className={label}>One-to-one, per hour ({sym})</label>
              <input id="p-rate" type="number" min="0" value={form.hourlyRateNaira} onChange={(e) => set('hourlyRateNaira', e.target.value)} className={input} placeholder="4000" />
            </div>
            <div>
              <label htmlFor="p-group" className={label}>Group, per hour ({sym}) <span className="font-normal text-gray-600">optional</span></label>
              <input id="p-group" type="number" min="0" value={form.groupRateNaira} onChange={(e) => set('groupRateNaira', e.target.value)} className={input} placeholder="2000" />
            </div>
          </div>

          <div className="pt-4 border-t border-gray-900/10 space-y-4">
            <Toggle on={form.trialAvailable} onChange={(v) => set('trialAvailable', v)} hint="A cheaper first class helps new students try you out.">
              Offer a discounted first session
            </Toggle>
            {form.trialAvailable && (
              <>
                <fieldset>
                  <legend className={label}>How long is it?</legend>
                  <div className="flex gap-2">
                    {[30, 45, 60].map((m) => <Chip key={m} on={form.trialDurationMins === m} onClick={() => set('trialDurationMins', m)}>{m} minutes</Chip>)}
                  </div>
                </fieldset>
                <fieldset>
                  <legend className={label}>Discount</legend>
                  <div className="flex gap-2 flex-wrap">
                    {[10, 20, 30, 50, 70].map((p) => <Chip key={p} on={form.trialDiscountPercent === p} onClick={() => set('trialDiscountPercent', p)}>{p}% off</Chip>)}
                  </div>
                  {form.hourlyRateNaira > 0 && (
                    <p className="mt-2 text-[13px] text-gray-700">
                      A new student pays about <strong className="text-gray-900">₦{firstSessionPrice.toLocaleString()}</strong> for their first session.
                    </p>
                  )}
                </fieldset>
              </>
            )}
          </div>
        </div>
      </Panel>

      <div className="sticky bottom-20 lg:bottom-4 z-20">
        <button type="submit" disabled={saving} className={`${btn} shadow-lg`}>{saving ? 'Saving…' : 'Save profile'}</button>
      </div>
    </form>
  );
}

// ─── REVIEWS TAB ─────────────────────────────────────────────────────────────
function ReviewsTab({ profile, reviews, loadingReviews }) {
  if (loadingReviews) return <Loading>Loading reviews…</Loading>;
  return (
    <div className="space-y-8 max-w-3xl">
      {profile?.reviewCount > 0 && (
        <div className="flex items-end gap-4 pt-3 border-t border-gray-900">
          <span className="font-display text-[3rem] leading-none tracking-[-0.03em] text-gray-900">{profile.rating.toFixed(1)}</span>
          <span className="pb-1">
            <StarRow rating={profile.rating} size={15} />
            <span className="block text-[13px] text-gray-600">from {profile.reviewCount} {profile.reviewCount === 1 ? 'review' : 'reviews'}</span>
          </span>
        </div>
      )}

      {reviews.length === 0 ? (
        <Empty title="No reviews yet.">After a session, ask your student to leave a few words. Reviews are the main thing new students read.</Empty>
      ) : (
        <ul className="space-y-0">
          {reviews.map((r) => (
            <li key={r._id} className="py-5 border-b border-gray-900/15">
              <div className="flex items-center justify-between gap-3">
                <StarRow rating={r.rating} size={13} />
                <span className="text-[12.5px] text-gray-600">{formatDate(r.createdAt)}</span>
              </div>
              {r.comment && <p className="mt-2 text-[15px] leading-relaxed text-gray-900">“{r.comment}”</p>}
              <p className="mt-2 text-[13px] text-gray-600">{[r.student?.name || 'A student', r.subject].filter(Boolean).join(', ')}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ─── SETTINGS TAB ─────────────────────────────────────────────────────────────
function SettingsTab({ user: userProp, profile }) {
  const { updateUser } = useAuth();
  const user = userProp;
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef(null);

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('avatar', file);
    setUploading(true);
    try {
      const { data } = await api.post('/users/me/avatar', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      updateUser({ profilePhoto: data.profilePhoto });
      toast.success('Photo updated');
    } catch {
      toast.error('That upload didn’t work. Please try another photo.');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const statusLine = !profile
    ? <Status tone="neutral">Not submitted yet</Status>
    : profile.isActive ? <Status tone="success">Live, students can book you</Status> : <Status tone="warning">Waiting for review</Status>;

  return (
    <div className="space-y-8 max-w-2xl">
      <Panel title="Your account">
        <div className="flex items-center gap-4 pb-5 mb-2 border-b border-gray-900/10">
          <div className="w-16 h-16 overflow-hidden bg-paper-deep flex items-center justify-center text-gray-900 font-display text-[1.6rem] shrink-0">
            {user?.profilePhoto
              ? <img src={user.profilePhoto} alt="" className="w-full h-full object-cover" />
              : (user?.name || 'T').charAt(0).toUpperCase()}
          </div>
          <div>
            <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading} className={btnSmOutline}>
              {uploading ? 'Uploading…' : user?.profilePhoto ? 'Change photo' : 'Add a photo'}
            </button>
            <p className="mt-1 text-[12.5px] text-gray-600">A clear, friendly face photo gets more bookings.</p>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} />
          </div>
        </div>
        <Facts rows={[
          ['Name', user?.name || '—'],
          ['Email', user?.email || '—'],
          ['Tutor profile', statusLine],
          profile?.isVerified && ['Identity', <Status key="v" tone="success">Verified</Status>],
        ]} />
        <div className="mt-4">
          {!profile ? (
            <Link to="/become-a-tutor" className={link}>Continue your application</Link>
          ) : profile.isActive ? (
            <Link to={`/tutors/${profile._id}`} target="_blank" className={link}>View your public profile <ExternalLink size={13} aria-hidden="true" /></Link>
          ) : (
            <p className="text-[13px] text-gray-600">Our team reviews new profiles within 24 to 48 hours.</p>
          )}
        </div>
      </Panel>

      <ChangePasswordSection />
    </div>
  );
}

// ─── STUDENT DETAIL MODAL ────────────────────────────────────────────────────
function StudentDetailModal({ booking, allBookings, onClose }) {
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const studentId = booking.user?._id || booking.user;

  useEffect(() => {
    if (!studentId) { setLoading(false); return; }
    api.get(`/users/${studentId}/student-profile`)
      .then(({ data }) => setStudent(data.student))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [studentId]);

  const studentBookings = allBookings.filter((b) =>
    (b.user?._id || b.user)?.toString() === studentId?.toString()
  ).sort((a, b) => new Date(b.date) - new Date(a.date));

  // Parse notes: "Tutor: X | Subject: Y | Type: Z | Message: W"
  const subject = booking.notes?.match(/Subject: ([^|]+)/)?.[1]?.trim() || null;
  const message = booking.notes?.match(/Message: (.+)/)?.[1]?.trim() || null;

  const name = booking.user?.name || booking.name || 'Student';
  const email = booking.user?.email || booking.email || '';

  return (
    <Modal title={name} onClose={onClose}>
      <div className="space-y-7">
        <p className="-mt-2 text-[14px] text-gray-700">
          {[email, booking.phone || student?.phone, student?.country].filter(Boolean).join(' · ')}
        </p>

        {loading ? <Loading>Loading their profile…</Loading> : (
          <section>
            <h3 className={eyebrow}>What they need</h3>
            <div className="mt-2">
              <Facts rows={[
                (subject || student?.subjects?.length > 0) && ['Subject', subject || student?.subjects?.slice(0, 2).join(', ')],
                student?.classLevel && ['Level', student.classLevel],
                student?.preferredLanguage && ['Language', student.preferredLanguage],
                student?.learningStyle && ['Learns best by', student.learningStyle],
                student?.preferredSchedule?.length > 0 && ['Prefers', student.preferredSchedule.join(', ')],
              ]} />
            </div>
            {student?.tutoringGoal && <p className="mt-3 text-[14px] text-gray-800"><span className="font-semibold">Goal:</span> {student.tutoringGoal}</p>}
            {message && <Note from="Their message" className="mt-3">{message}</Note>}
          </section>
        )}

        {booking.isTrial && booking.quizResults?.answers?.length > 0 && (() => {
          const qr = booking.quizResults;
          const pct = Math.round((qr.score / qr.total) * 100);
          const weakTopics = [...new Set(qr.answers.filter((a) => !a.isCorrect).map((a) => a.topic).filter(Boolean))];
          const LABELS = ['A', 'B', 'C', 'D', 'E'];
          return (
            <section>
              <h3 className={eyebrow}>Their answers to your quiz</h3>
              <div className="mt-3 flex items-end gap-4 pt-3 border-t border-gray-900">
                <span className="font-display text-[2.6rem] leading-none tracking-[-0.03em] text-gray-900">{pct}%</span>
                <span className="pb-1 text-[13px] text-gray-700">{qr.score} of {qr.total} right in {qr.subject}</span>
              </div>
              {weakTopics.length > 0 && (
                <p className="mt-3 text-[14px] text-gray-800"><span className="font-semibold">Worth starting with:</span> {weakTopics.join(', ')}</p>
              )}
              <ol className="mt-4 border-t border-gray-900/10">
                {qr.answers.map((a, i) => (
                  <li key={i} className="py-3 border-b border-gray-900/10">
                    <p className="text-[13px] text-gray-600">
                      Question {i + 1}{a.topic ? ` · ${a.topic}` : ''} · <span className={a.isCorrect ? 'text-green-700 font-semibold' : 'text-red-700 font-semibold'}>{a.isCorrect ? 'Right' : 'Wrong'}</span>
                    </p>
                    <p className="mt-0.5 text-[14px] font-semibold text-gray-900">{a.question}</p>
                    <p className="mt-1 text-[13px] text-gray-700">They chose {LABELS[a.chosen] || '?'}: {a.options?.[a.chosen] || '—'}</p>
                    {!a.isCorrect && <p className="text-[13px] text-gray-700">Answer: {LABELS[a.correct]}: {a.options?.[a.correct] || '—'}</p>}
                  </li>
                ))}
              </ol>
            </section>
          );
        })()}

        <section>
          <h3 className={eyebrow}>Sessions with you ({studentBookings.length})</h3>
          {studentBookings.length === 0 ? (
            <p className="mt-2 text-[14px] text-gray-700">None yet.</p>
          ) : (
            <ul className="mt-2 border-t border-gray-900/10">
              {studentBookings.map((b) => (
                <li key={b._id} className="flex items-center justify-between gap-3 py-2.5 border-b border-gray-900/10">
                  <span className="text-[13px] text-gray-800">
                    {[b.date ? formatDate(b.date) : 'Date to be agreed', b.timeSlot, b.isTrial && 'first session', b.subscriptionId && 'weekly plan'].filter(Boolean).join(' · ')}
                  </span>
                  <BookingStatus status={b.status} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </Modal>
  );
}

// ─── CALENDAR TAB ────────────────────────────────────────────────────────────
const MONTH_NAMES = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const DAY_NAMES = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

function CalendarTab({ bookings: initialBookings, loading }) {
  const today = new Date();
  const [current, setCurrent] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [selected, setSelected] = useState(null);
  const [localBookings, setLocalBookings] = useState(initialBookings);
  const [acting, setActing] = useState(null);
  const [modalBooking, setModalBooking] = useState(null);

  useEffect(() => { setLocalBookings(initialBookings); }, [initialBookings]);

  const year = current.getFullYear();
  const month = current.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfWeek = new Date(year, month, 1).getDay();

  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const dayKey = (d) => `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

  const byDate = useMemo(() => {
    const map = {};
    localBookings.forEach((b) => {
      if (!b.date) return;
      const d = new Date(b.date);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      if (!map[key]) map[key] = [];
      map[key].push(b);
    });
    return map;
  }, [localBookings]);

  const days = [];
  for (let i = 0; i < firstDayOfWeek; i++) days.push(null);
  for (let d = 1; d <= daysInMonth; d++) days.push(d);

  const selectedBookings = selected ? [...(byDate[selected] || [])].sort((a, b) => (a.timeSlot || '').localeCompare(b.timeSlot || '')) : [];

  const handleAction = async (bookingId, action) => {
    setActing(bookingId);
    try {
      const { data } = await api.patch(`/bookings/${bookingId}/tutor-action`, { action });
      setLocalBookings((prev) => prev.map((b) => b._id === bookingId ? data.booking : b));
      toast.success(action === 'confirm' ? 'Confirmed. The student has been told.' : action === 'complete' ? 'Marked as done' : 'Declined');
    } catch (err) {
      toast.error(err.response?.data?.message || 'That didn’t work. Please try again.');
    } finally {
      setActing(null);
    }
  };

  if (loading) return <Loading>Loading your calendar…</Loading>;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] gap-5 items-start">
      <section className={`${box} p-5`}>
        <div className="flex items-center justify-between mb-5">
          <button type="button" onClick={() => setCurrent(new Date(year, month - 1, 1))} aria-label="Previous month"
            className="w-10 h-10 border border-gray-900/20 flex items-center justify-center hover:border-gray-900 text-gray-800">
            <ChevronLeft size={16} aria-hidden="true" />
          </button>
          <h2 className="font-display text-[1.5rem] leading-none text-gray-900">{MONTH_NAMES[month]} {year}</h2>
          <button type="button" onClick={() => setCurrent(new Date(year, month + 1, 1))} aria-label="Next month"
            className="w-10 h-10 border border-gray-900/20 flex items-center justify-center hover:border-gray-900 text-gray-800">
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-7 border-b border-gray-900/15 mb-1">
          {DAY_NAMES.map((d) => <div key={d} className="text-center text-[12px] font-semibold text-gray-600 py-1.5">{d}</div>)}
        </div>

        <div className="grid grid-cols-7 gap-px">
          {days.map((day, i) => {
            if (!day) return <div key={`blank-${i}`} />;
            const key = dayKey(day);
            const dayBookings = byDate[key] || [];
            const isToday = key === todayStr;
            const isSelected = key === selected;
            const open = dayBookings.filter((b) => b.status !== 'completed' && b.status !== 'cancelled').length;
            const pending = dayBookings.filter((b) => b.status === 'pending').length;
            return (
              <button key={key} type="button" onClick={() => setSelected(isSelected ? null : key)} aria-pressed={isSelected}
                aria-label={`${day} ${MONTH_NAMES[month]}${dayBookings.length ? `, ${dayBookings.length} sessions` : ''}`}
                className={`relative min-h-14 p-1.5 text-left transition-colors ${isSelected ? 'bg-gray-900 text-white' : 'hover:bg-paper-deep text-gray-900'}`}>
                <span className={`text-[14px] tabular-nums ${isToday ? 'font-semibold underline decoration-2 decoration-yellow-400 underline-offset-4' : ''}`}>{day}</span>
                {dayBookings.length > 0 && (
                  <span className={`block mt-1 text-[11px] leading-tight ${isSelected ? 'text-white/80' : 'text-gray-600'}`}>
                    {open > 0 ? `${open} on` : `${dayBookings.length} done`}
                    {pending > 0 && <span className={`ml-1 inline-block w-1.5 h-1.5 rounded-full align-middle ${isSelected ? 'bg-yellow-400' : 'bg-yellow-500'}`} aria-label={`${pending} need a reply`} />}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <p className="mt-4 pt-3 border-t border-gray-900/10 text-[12.5px] text-gray-600">
          Today is underlined. A yellow dot means a booking is waiting for your reply.
        </p>
      </section>

      <section className={box} aria-live="polite">
        {!selected ? (
          <p className="px-5 py-8 text-[14px] text-gray-700">Choose a day to see its sessions.</p>
        ) : (
          <>
            <div className="px-5 py-4 border-b border-gray-900/10">
              <p className="text-[15px] font-semibold text-gray-900">
                {new Date(`${selected}T12:00:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}
              </p>
              <p className="text-[13px] text-gray-600">
                {selectedBookings.length === 0 ? 'Nothing booked' : `${selectedBookings.length} ${selectedBookings.length === 1 ? 'session' : 'sessions'}`}
              </p>
            </div>
            <ul className="max-h-[460px] overflow-y-auto">
              {selectedBookings.map((b) => (
                <li key={b._id} className={`px-5 py-4 border-b border-gray-900/10 last:border-0 ${b.status === 'completed' ? 'opacity-70' : ''}`}>
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[14px] font-semibold text-gray-900 truncate">{b.user?.name || b.name || 'Student'}</p>
                    <BookingStatus status={b.status} />
                  </div>
                  <p className="text-[13px] text-gray-600">{[b.timeSlot || 'Time to be agreed', b.isTrial && 'first session', b.subscriptionId && 'weekly plan'].filter(Boolean).join(' · ')}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
                    {b.status === 'pending' && (
                      <>
                        <button type="button" onClick={() => handleAction(b._id, 'confirm')} disabled={acting === b._id} className={btnSm}>{acting === b._id ? 'Confirming…' : 'Confirm'}</button>
                        <button type="button" onClick={() => handleAction(b._id, 'decline')} disabled={acting === b._id} className={linkDanger}>Decline</button>
                      </>
                    )}
                    {b.status === 'confirmed' && b.callLink && <ClassStartButton callLink={b.callLink} date={b.date} timeSlot={b.timeSlot} />}
                    {b.status === 'confirmed' && (
                      <button type="button" onClick={() => handleAction(b._id, 'complete')} disabled={acting === b._id} className={link}>Mark as done</button>
                    )}
                    <button type="button" onClick={() => setModalBooking(b)} className={link}>About this student</button>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      {modalBooking && (
        <StudentDetailModal booking={modalBooking} allBookings={localBookings} onClose={() => setModalBooking(null)} />
      )}
    </div>
  );
}

// ─── QUIZ QUESTIONS TAB ──────────────────────────────────────────────────────
function QuizTab({ profile }) {
  const [questions,    setQuestions]    = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [showForm,     setShowForm]     = useState(false);
  const [editId,       setEditId]       = useState(null);
  const [saving,       setSaving]       = useState(false);
  const [deleting,     setDeleting]     = useState(null);
  const [subjectFilter, setSubjectFilter] = useState('all');

  const emptyForm = {
    subject: profile?.subjects?.[0] || '',
    topic: '',
    question: '',
    options: ['', '', '', '', ''],
    correctIndex: 0,
  };
  const [form, setForm] = useState(emptyForm);

  const fetchQuestions = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/tutor-quiz/my/questions');
      setQuestions(data.questions || []);
    } catch {
      toast.error('We couldn’t load your questions.');
    } finally {
      setLoading(false);
    }
  };

   
  useEffect(() => { fetchQuestions(); }, []);

  const subjects  = ['all', ...new Set(questions.map((q) => q.subject))];
  const filtered  = subjectFilter === 'all' ? questions : questions.filter((q) => q.subject === subjectFilter);

  const closeForm = () => { setShowForm(false); setEditId(null); setForm(emptyForm); };

  const handleSave = async (e) => {
    e?.preventDefault();
    const { subject, topic, question, options, correctIndex } = form;
    if (!subject || !question.trim()) return toast.error('Add a subject and the question.');
    const filledOpts = options.filter((o) => o.trim());
    if (filledOpts.length < 2) return toast.error('Give at least two answer options.');
    if (correctIndex >= filledOpts.length) return toast.error('Pick which option is right.');

    setSaving(true);
    try {
      const body = {
        subject,
        topic:        topic.trim(),
        question:     question.trim(),
        options:      filledOpts,
        correctIndex: Number(correctIndex),
      };
      if (editId) {
        const { data } = await api.patch(`/tutor-quiz/my/questions/${editId}`, body);
        setQuestions((prev) => prev.map((q) => q._id === editId ? data.question : q));
        toast.success('Question updated');
      } else {
        const { data } = await api.post('/tutor-quiz/my/questions', body);
        setQuestions((prev) => [data.question, ...prev]);
        toast.success('Question added');
      }
      closeForm();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'We couldn’t save that question.');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (q) => {
    const opts = [...q.options, '', '', '', '', ''].slice(0, 5);
    setForm({ subject: q.subject, topic: q.topic || '', question: q.question, options: opts, correctIndex: q.correctIndex });
    setEditId(q._id);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this question?')) return;
    setDeleting(id);
    try {
      await api.delete(`/tutor-quiz/my/questions/${id}`);
      setQuestions((prev) => prev.filter((q) => q._id !== id));
      toast.success('Question deleted');
    } catch {
      toast.error('We couldn’t delete that question.');
    } finally {
      setDeleting(null);
    }
  };

  const LABELS = ['A', 'B', 'C', 'D', 'E'];

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="grid md:grid-cols-[minmax(0,1fr)_auto] gap-4 items-start">
        <p className="text-[15px] text-gray-700 max-w-[62ch]">
          Before a discounted first session, the student answers up to 30 of these, one at a time. Only you see their answers and score, by email, so you know where to start when you meet.
        </p>
        {!showForm && (
          <button type="button" onClick={() => { setForm(emptyForm); setEditId(null); setShowForm(true); }} className={btn}>
            <Plus size={15} aria-hidden="true" /> Add a question
          </button>
        )}
      </div>
      <p className="text-[13px] text-gray-600">{questions.length} of 30 written</p>

      {showForm && (
        <Panel title={editId ? 'Edit question' : 'New question'}>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="q-subject" className={label}>Subject</label>
                <select id="q-subject" value={form.subject} onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))} className={input}>
                  {(profile?.subjects?.length > 0 ? profile.subjects : [form.subject]).map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="q-topic" className={label}>Topic <span className="font-normal text-gray-600">optional</span></label>
                <input id="q-topic" value={form.topic} onChange={(e) => setForm((f) => ({ ...f, topic: e.target.value }))}
                  placeholder="Algebra, photosynthesis, past tense…" className={input} />
              </div>
            </div>

            <div>
              <label htmlFor="q-text" className={label}>Question</label>
              <textarea id="q-text" value={form.question} onChange={(e) => setForm((f) => ({ ...f, question: e.target.value }))} rows={2} className={`${input} resize-none`} />
            </div>

            <fieldset>
              <legend className={label}>Answers <span className="font-normal text-gray-600">— select the right one</span></legend>
              <div className="space-y-2">
                {LABELS.map((l, i) => (
                  <div key={i} className={`flex items-center gap-3 px-3 py-1.5 border ${form.correctIndex === i ? 'border-gray-900 bg-paper' : 'border-gray-900/15'}`}>
                    <input type="radio" name="correctIndex" checked={form.correctIndex === i}
                      onChange={() => setForm((f) => ({ ...f, correctIndex: i }))}
                      aria-label={`${l} is the right answer`} className="w-4 h-4 shrink-0 accent-gray-900" />
                    <span className="w-4 text-[13px] font-semibold text-gray-700">{l}</span>
                    <input
                      value={form.options[i]}
                      onChange={(e) => setForm((f) => { const opts = [...f.options]; opts[i] = e.target.value; return { ...f, options: opts }; })}
                      placeholder={i < 2 ? 'Required' : 'Optional'}
                      aria-label={`Option ${l}`}
                      className="flex-1 min-h-9 bg-transparent text-[14px] text-gray-900 placeholder:text-gray-500 focus:outline-none"
                    />
                  </div>
                ))}
              </div>
            </fieldset>

            <div className="flex items-center gap-5">
              <button type="submit" disabled={saving} className={btn}>{saving ? 'Saving…' : editId ? 'Save changes' : 'Add question'}</button>
              <button type="button" onClick={closeForm} className={link}>Cancel</button>
            </div>
          </form>
        </Panel>
      )}

      {!loading && questions.length > 0 && (
        <FilterTabs value={subjectFilter} onChange={setSubjectFilter} label="Filter by subject"
          options={subjects.map((s) => [s, s === 'all' ? 'All' : s, s === 'all' ? questions.length : questions.filter((q) => q.subject === s).length])} />
      )}

      {loading ? (
        <Loading>Loading your questions…</Loading>
      ) : filtered.length === 0 ? (
        <Empty title={questions.length === 0 ? 'You haven’t written any questions yet.' : 'No questions for this subject.'}
          action={questions.length === 0 && !showForm && <button type="button" onClick={() => setShowForm(true)} className={btnOutline}>Write your first question</button>}>
          {questions.length === 0 ? 'Five or six good questions are enough to tell where a new student is.' : 'Choose another subject above.'}
        </Empty>
      ) : (
        <ol className={box}>
          {filtered.map((q, i) => (
            <li key={q._id} className="px-5 py-4 border-b border-gray-900/10 last:border-0">
              <div className="flex items-start justify-between gap-3">
                <p className="text-[12.5px] text-gray-600">{i + 1}. {[q.subject, q.topic].filter(Boolean).join(' · ')}</p>
                <div className="flex items-center gap-4 shrink-0">
                  <button type="button" onClick={() => handleEdit(q)} className={link}>Edit</button>
                  <button type="button" onClick={() => handleDelete(q._id)} disabled={deleting === q._id} className={linkDanger}>
                    {deleting === q._id ? 'Deleting…' : 'Delete'}
                  </button>
                </div>
              </div>
              <p className="mt-1 text-[15px] font-semibold text-gray-900 leading-relaxed">{q.question}</p>
              <ul className="mt-2 grid sm:grid-cols-2 gap-x-6 gap-y-1">
                {q.options.map((opt, oi) => (
                  <li key={oi} className={`text-[13.5px] ${oi === q.correctIndex ? 'text-gray-900 font-semibold' : 'text-gray-700'}`}>
                    {LABELS[oi]}. {opt}{oi === q.correctIndex && <span className="ml-1.5 text-green-700">(right answer)</span>}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

// ─── EARNINGS TAB ─────────────────────────────────────────────────────────────
const NIGERIAN_BANKS = [
  'Access Bank', 'Citibank Nigeria', 'Ecobank Nigeria', 'Fidelity Bank', 'First Bank of Nigeria',
  'First City Monument Bank (FCMB)', 'Globus Bank', 'Guaranty Trust Bank (GTBank)', 'Heritage Bank',
  'Jaiz Bank', 'Keystone Bank', 'Kuda Bank', 'Moniepoint MFB', 'Opay', 'Palmpay',
  'Parallex Bank', 'Polaris Bank', 'Premium Trust Bank', 'Providus Bank', 'Signature Bank',
  'Stanbic IBTC Bank', 'Standard Chartered Bank', 'Sterling Bank', 'SunTrust Bank', 'Titan Trust Bank',
  'Union Bank of Nigeria', 'United Bank for Africa (UBA)', 'Unity Bank', 'Wema Bank', 'Zenith Bank',
  'Other',
];

const PAYROLL_STATUS = {
  pending_review:   { tone: 'warning', label: 'Waiting for your review' },
  review_submitted: { tone: 'info',    label: 'With our team' },
  approved:         { tone: 'info',    label: 'Approved, paying soon' },
  disbursed:        { tone: 'success', label: 'Paid' },
  on_hold:          { tone: 'critical', label: 'On hold' },
};

function EarningsTab({ profile }) {
  const [records, setRecords]         = useState([]);
  const [totals, setTotals]           = useState([]);
  const [loading, setLoading]         = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');

  const [bankForm, setBankForm] = useState({
    accountName:   profile?.bankDetails?.accountName  || '',
    accountNumber: profile?.bankDetails?.accountNumber || '',
    bankName:      profile?.bankDetails?.bankName     || '',
    accountType:   profile?.bankDetails?.accountType  || 'savings',
  });
  const [savingBank, setSavingBank] = useState(false);
  const bankDetails = profile?.bankDetails;

  useEffect(() => {
    api.get('/tutors/me/earnings')
      .then(({ data }) => {
        setRecords(data.records || []);
        setTotals(Array.isArray(data.totals) ? data.totals : []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleSaveBank = async (e) => {
    e?.preventDefault();
    if (!bankForm.accountName || !bankForm.accountNumber || !bankForm.bankName) {
      toast.error('Fill in the account name, number and bank.'); return;
    }
    setSavingBank(true);
    try {
      await api.patch('/tutors/me/bank-details', bankForm);
      toast.success('Bank details saved. We’ll check them before your next payout.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'We couldn’t save your bank details.');
    } finally {
      setSavingBank(false);
    }
  };

  const sym = CURRENCY_SYMBOLS[profile?.currency || 'NGN'] || '₦';
  const getTotal = (status) => totals.find((t) => t._id === status)?.total || 0;
  const disbursed = getTotal('disbursed');
  const pending   = getTotal('pending_review') + getTotal('review_submitted') + getTotal('approved');
  const filtered = statusFilter === 'all' ? records : records.filter((r) => r.status === statusFilter);

  return (
    <div className="space-y-10 max-w-5xl">
      <Figures items={[
        { label: 'Paid to you', value: `${sym}${disbursed.toLocaleString()}` },
        { label: 'On its way', value: `${sym}${pending.toLocaleString()}` },
        { label: 'Sessions counted', value: totals.reduce((a, t) => a + t.count, 0) },
        { label: 'Bank account', value: bankDetails?.isVerified ? 'Checked' : bankDetails?.accountNumber ? 'Checking' : 'Missing' },
      ]} />

      <TutorEarningsChart sym={sym} />

      <div className="grid lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] gap-6 items-start">
        <section>
          <SectionTitle>History</SectionTitle>
          <FilterTabs value={statusFilter} onChange={setStatusFilter} label="Filter payouts"
            options={['all', 'pending_review', 'review_submitted', 'approved', 'disbursed'].map((s) => [s, s === 'all' ? 'All' : PAYROLL_STATUS[s].label])} />
          {loading ? (
            <Loading />
          ) : filtered.length === 0 ? (
            <p className="py-6 text-[14px] text-gray-700">Nothing here yet. Each completed session appears here with what you earned.</p>
          ) : (
            <ul>
              {filtered.map((r) => {
                const st = PAYROLL_STATUS[r.status] || { tone: 'neutral', label: r.status };
                return (
                  <li key={r._id} className="py-4 border-b border-gray-900/10">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-[14px] font-semibold text-gray-900">{r.description || 'Session'}</p>
                        <p className="text-[13px] text-gray-600">
                          {[r.student?.name, r.booking?.date && formatDate(r.booking.date)].filter(Boolean).join(' · ')}
                        </p>
                        {r.studentReview?.rating && (
                          <p className="mt-1 flex items-center gap-2 text-[12.5px] text-gray-700">
                            <StarRow rating={r.studentReview.rating} size={11} />
                            {r.studentReview.comment && <span className="truncate">“{r.studentReview.comment.slice(0, 60)}{r.studentReview.comment.length > 60 ? '…' : ''}”</span>}
                          </p>
                        )}
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-[16px] font-semibold text-gray-900 tabular-nums">{r.currency || sym}{r.netAmount?.toLocaleString()}</p>
                        <p className="text-[12px] text-gray-600">after {r.platformFeePercent}% fee</p>
                        <Status tone={st.tone} className="mt-1">{st.label}</Status>
                      </div>
                    </div>
                    {r.adminNote && <Note from="From our team" className="mt-2">{r.adminNote}</Note>}
                    {r.disbursementRef && <p className="mt-1 text-[12.5px] text-gray-700">Payment reference: <span className="font-semibold">{r.disbursementRef}</span></p>}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <Panel title="Where we pay you" action={bankDetails?.isVerified
          ? <Status tone="success">Checked</Status>
          : bankDetails?.accountNumber ? <Status tone="warning">Being checked</Status> : null}>
          {bankDetails?.isVerified && (
            <p className="mb-4 text-[14px] text-gray-800">
              {bankDetails.bankName}, {bankDetails.accountName}, {bankDetails.accountNumber} ({bankDetails.accountType})
            </p>
          )}
          <form onSubmit={handleSaveBank} className="space-y-4">
            <div>
              <label htmlFor="b-name" className={label}>Account name</label>
              <input id="b-name" value={bankForm.accountName} onChange={(e) => setBankForm((f) => ({ ...f, accountName: e.target.value }))}
                placeholder="Exactly as your bank has it" className={input} />
            </div>
            <div>
              <label htmlFor="b-num" className={label}>Account number</label>
              <input id="b-num" inputMode="numeric" value={bankForm.accountNumber} onChange={(e) => setBankForm((f) => ({ ...f, accountNumber: e.target.value }))}
                placeholder="10 digits" maxLength={10} className={`${input} tabular-nums tracking-wider`} />
            </div>
            <div>
              <label htmlFor="b-bank" className={label}>Bank</label>
              <select id="b-bank" value={bankForm.bankName} onChange={(e) => setBankForm((f) => ({ ...f, bankName: e.target.value }))} className={input}>
                <option value="">Choose your bank…</option>
                {NIGERIAN_BANKS.map((b) => <option key={b}>{b}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="b-type" className={label}>Account type</label>
              <select id="b-type" value={bankForm.accountType} onChange={(e) => setBankForm((f) => ({ ...f, accountType: e.target.value }))} className={input}>
                <option value="savings">Savings</option>
                <option value="current">Current</option>
                <option value="domiciliary">Domiciliary (foreign currency)</option>
              </select>
            </div>
            <button type="submit" disabled={savingBank} className={btn}>{savingBank ? 'Saving…' : 'Save bank details'}</button>
            <p className="text-[12.5px] text-gray-600">We only use this to pay you, and we check it before the first payout.</p>
          </form>
        </Panel>
      </div>
    </div>
  );
}

// ─── MAIN COMPONENT ───────────────────────────────────────────────────────────
export default function TutorDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');
  useTabParam(TABS.map((t) => t.id), setActiveTab);

  const [profile, setProfile] = useState(null);
  const [noProfile, setNoProfile] = useState(false); // has not submitted a tutor application yet
  const [bookings, setBookings] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [loadingBookings, setLoadingBookings] = useState(true);
  const [loadingReviews, setLoadingReviews] = useState(false);

  const fetchProfile = async () => {
    setLoadingProfile(true);
    try {
      const { data } = await api.get('/tutors/me');
      setProfile(data.profile || null);
      setNoProfile(!data.profile);
    } catch (err) {
      // No profile yet: keep them on their dashboard and show their progress instead
      if (err?.response?.status === 404) { setProfile(null); setNoProfile(true); }
    } finally {
      setLoadingProfile(false);
    }
  };

  const fetchBookings = async () => {
    setLoadingBookings(true);
    try {
      const { data } = await api.get('/tutors/me/bookings');
      setBookings(data.bookings || []);
    } catch {
      // silently ignore
    } finally {
      setLoadingBookings(false);
    }
  };

  const fetchReviews = async (profileId) => {
    if (!profileId) return;
    setLoadingReviews(true);
    try {
      const { data } = await api.get(`/tutors/${profileId}`);
      setReviews(data.reviews || []);
    } catch {
      // silently ignore
    } finally {
      setLoadingReviews(false);
    }
  };

  useEffect(() => {
    fetchProfile();
    fetchBookings();
   
  }, []);

  useEffect(() => {
    if (profile?._id) fetchReviews(profile._id);
  }, [profile?._id]);

  const handleLogout = () => { logout(); navigate('/'); toast.success('Signed out'); };

  const handleTabChange = (id) => setActiveTab(id);

  const renderContent = () => {
    if (loadingProfile) return <Loading />;

    if (noProfile && LOCKED_WITHOUT_PROFILE[activeTab]) {
      return <LockedUntilSubmitted what={LOCKED_WITHOUT_PROFILE[activeTab]} />;
    }

    const overview = <OverviewTab profile={profile} noProfile={noProfile} bookings={bookings} setActiveTab={setActiveTab} onProfileUpdated={(p) => setProfile((prev) => ({ ...prev, ...p }))} />;
    switch (activeTab) {
      case 'overview':     return overview;
      case 'bookings':     return <BookingsTab bookings={bookings} loading={loadingBookings} />;
      case 'subscribers':  return <SubscribersTab />;
      case 'calendar':     return <CalendarTab bookings={bookings} loading={loadingBookings} />;
      case 'quiz':         return <QuizTab profile={profile} />;
      case 'profile':      return <ProfileTab profile={profile} onRefresh={fetchProfile} />;
      case 'reviews':      return <ReviewsTab profile={profile} reviews={reviews} loadingReviews={loadingReviews} />;
      case 'earnings':     return <EarningsTab profile={profile} />;
      case 'settings':     return <SettingsTab user={user} profile={profile} />;
      default:             return overview;
    }
  };

  const byId = Object.fromEntries(TABS.map((t) => [t.id, t]));
  const tab = (id, extra = {}) => ({ ...byId[id], ...extra });
  const pendingCount = bookings.filter((b) => b.status === 'pending').length;
  const sections = [
    { label: 'Workspace', items: [tab('overview'), tab('bookings', { badge: pendingCount }), tab('calendar'), tab('subscribers')] },
    { label: 'Teaching', items: [
      tab('quiz'),
      { label: 'Start a class', icon: Video, onClick: startClass },
      { label: 'Learning hub', icon: GraduationCap, to: '/learning' },
      { label: 'Schedule', icon: CalendarCheck, to: '/schedule' },
    ] },
    { label: 'Profile', items: [tab('profile'), tab('reviews'), tab('earnings'), tab('settings')] },
    { label: 'Website', items: [
      ...(profile?.isActive ? [{ label: 'My public profile', icon: ExternalLink, to: `/tutors/${profile._id}`, external: true }] : []),
      { label: 'Back to the site', icon: ExternalLink, to: '/' },
    ] },
  ];
  const firstName = user?.name?.split(' ')[0];
  const SUBTITLES = {
    overview: pendingCount > 0
      ? `${pendingCount} ${pendingCount === 1 ? 'booking is' : 'bookings are'} waiting for your reply.`
      : 'Here’s what’s happening with your students.',
    bookings: 'Confirm new sessions and add the meeting link.',
    subscribers: 'Students on a weekly plan with you.',
    calendar: 'Your sessions by date.',
    quiz: 'Questions new students answer before their first session.',
    profile: 'What students see when they find you.',
    reviews: 'What your students say about you.',
    earnings: 'What you’ve earned and where we pay it.',
    settings: 'Your account, photo and password.',
  };

  return (
    <DashboardShell
      portal="Tutor"
      sections={sections}
      activeId={activeTab}
      onSelect={handleTabChange}
      user={user}
      onLogout={handleLogout}
      title={activeTab === 'overview' ? `Hello, ${firstName || 'there'}` : byId[activeTab]?.label || 'Overview'}
      subtitle={SUBTITLES[activeTab]}
      actions={profile?.isActive && (
        <Link to={`/tutors/${profile._id}`} target="_blank" className="hidden sm:inline-flex items-center gap-1.5 min-h-10 text-[14px] font-semibold text-gray-900 underline underline-offset-4 decoration-1">
          View public profile <ExternalLink size={14} aria-hidden="true" />
        </Link>
      )}
      bottomTabs={BOTTOM_TABS}
      banner={<TutorApplicationBanner variant="inset" alwaysShow={noProfile} />}
    >
      {renderContent()}
    </DashboardShell>
  );
}
