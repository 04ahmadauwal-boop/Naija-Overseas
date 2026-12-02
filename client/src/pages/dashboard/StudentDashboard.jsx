import { useState, useEffect, useMemo, useRef } from 'react';
import ChangePasswordSection from '../../components/ChangePasswordSection';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import {
  LayoutDashboard, FolderOpen, CalendarCheck, FileText, School, Settings,
  GraduationCap, ChevronLeft, ChevronRight, BookOpen, Plus, ExternalLink,
  Star, ArrowRight,
} from 'lucide-react';
import { TodayScheduleBanner, ClassJoinButton, ClassCountdown } from '../../components/ClassSchedule';
import TutorApplicationBanner from '../../components/TutorApplicationBanner';
import { StudentAnalytics } from '../../components/dashboard/RoleAnalytics';
import DashboardShell from '../../components/dashboard/DashboardShell';
import useTabParam from '../../components/dashboard/useTabParam';
import {
  SectionTitle, Panel, Empty, Loading, Status, StatusText, Figures, Note, FilterTabs, Modal,
  eyebrow, input, label, btn, btnOutline, btnSm, btnSmOutline, link, linkDanger, box,
} from '../../components/dashboard/ui';

// ---------------------------------------------------------------------------
// CONSTANTS
// ---------------------------------------------------------------------------
const TABS = [
  { id: 'overview',      label: 'Overview',       icon: LayoutDashboard },
  { id: 'applications',  label: 'Applications',   icon: FolderOpen },
  { id: 'consultations', label: 'Consultations',  icon: CalendarCheck },
  { id: 'tutoring',      label: 'My sessions',    icon: GraduationCap },
  { id: 'calendar',      label: 'Calendar',       icon: CalendarCheck },
  { id: 'documents',     label: 'Documents',      icon: FileText },
  { id: 'universities',  label: 'Universities',   icon: School },
  { id: 'settings',      label: 'Settings',       icon: Settings },
];

const BOTTOM_TABS = [
  { id: 'overview',  label: 'Home',     icon: LayoutDashboard },
  { id: 'tutoring',  label: 'Sessions', icon: GraduationCap },
  { id: 'calendar',  label: 'Calendar', icon: CalendarCheck },
  { id: 'consultations', label: 'Book', icon: BookOpen },
  { id: 'settings',  label: 'Settings', icon: Settings },
];

const COUNTRY_FLAG_MAP = {
  'United Kingdom': 'gb', UK: 'gb', Canada: 'ca', 'United States': 'us', USA: 'us',
  Australia: 'au', Germany: 'de', Ireland: 'ie', Netherlands: 'nl', 'New Zealand': 'nz',
};

const DESTINATION_COUNTRIES = [
  'United Kingdom', 'Canada', 'United States', 'Australia', 'Germany', 'Ireland', 'Netherlands', 'New Zealand',
];

const INTAKE_OPTIONS = ['Sep 2025', 'Jan 2026', 'May 2026', 'Sep 2026', 'Jan 2027'];

const TIMESLOT_OPTIONS = [
  '9:00 AM', '10:00 AM', '11:00 AM', '12:00 PM',
  '1:00 PM', '2:00 PM', '3:00 PM', '4:00 PM', '5:00 PM',
];

const QUALIFICATION_OPTIONS = ['WAEC / SSCE', 'OND / NCE', 'HND', "Bachelor's Degree", "Master's Degree", 'PhD'];

const STATIC_DOCS = [
  { name: 'WAEC/NECO Certificate', required: true },
  { name: 'University Transcript', required: true },
  { name: 'IELTS Score Report', required: true },
  { name: 'Personal Statement', required: true },
  { name: 'Reference Letter 1', required: true },
  { name: 'Reference Letter 2', required: true },
  { name: 'International Passport', required: true },
  { name: 'Bank Statement', required: false },
];

const POPULAR_UNIVERSITIES = [
  { id: 1, name: 'University College London', code: 'gb', country: 'United Kingdom', rank: '8th in the world', programs: ['Computer Science', 'Data Science', 'AI and machine learning'], tuition: '£28,000 a year' },
  { id: 2, name: 'University of Toronto', code: 'ca', country: 'Canada', rank: '21st in the world', programs: ['Data Science', 'Engineering', 'Business'], tuition: 'CA$45,000 a year' },
  { id: 3, name: 'University of Michigan', code: 'us', country: 'United States', rank: '23rd in the world', programs: ['Software Engineering', 'Computer Science', 'Information Science'], tuition: '$52,000 a year' },
  { id: 4, name: 'University of Melbourne', code: 'au', country: 'Australia', rank: '33rd in the world', programs: ['Computer Science', 'Engineering', 'IT'], tuition: 'A$42,000 a year' },
  { id: 5, name: 'TU Delft', code: 'nl', country: 'Netherlands', rank: '47th in the world', programs: ['Engineering', 'Computer Science', 'Applied Physics'], tuition: '€18,000 a year' },
  { id: 6, name: 'University of Edinburgh', code: 'gb', country: 'United Kingdom', rank: '27th in the world', programs: ['Informatics', 'AI', 'Data Science'], tuition: '£24,000 a year' },
];

// ---------------------------------------------------------------------------
// HELPERS
// ---------------------------------------------------------------------------
const STATUS_LABEL = {
  submitted: 'Submitted', 'in-review': 'In review', 'documents-requested': 'Documents needed',
  admitted: 'Admitted', rejected: 'Not successful', pending: 'Waiting to be confirmed',
  upcoming: 'Confirmed', confirmed: 'Confirmed', completed: 'Done', cancelled: 'Cancelled',
};
const StatusBadge = ({ status }) => <StatusText status={status} label={STATUS_LABEL[status]} />;

function FlagImg({ code, size = 20 }) {
  return (
    <img
      src={`https://flagcdn.com/w40/${code}.png`}
      alt=""
      className="object-cover shrink-0 border border-gray-900/10"
      style={{ width: size, height: Math.round(size * 0.67) }}
      onError={(e) => { e.target.style.display = 'none'; }}
    />
  );
}

const flagCode = (destinationCountry) => COUNTRY_FLAG_MAP[destinationCountry] || 'ng';
const countrySlug = (c) => c.toLowerCase().replace(/\s+/g, '-');
const tutorOf = (s) => s.notes?.match(/Tutor: ([^|]+)/)?.[1]?.trim();
const subjectOf = (s) => s.notes?.match(/Subject: ([^|]+)/)?.[1]?.trim();

function formatDate(dateStr) {
  if (!dateStr) return '';
  try {
    return new Date(dateStr).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch {
    return dateStr;
  }
}

/** Ruled list of links, used for "what next" blocks. */
function NextLinks({ title, items }) {
  return (
    <section>
      <h2 className={eyebrow}>{title}</h2>
      <ul className="mt-3 border-t border-gray-900">
        {items.map(({ label: l, note, to, onClick }) => {
          const inner = (
            <>
              <span className="flex-1">
                <span className="block text-[14px] font-semibold text-gray-900 group-hover:text-green-700">{l}</span>
                {note && <span className="block text-[13px] text-gray-600">{note}</span>}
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
  );
}

// ---------------------------------------------------------------------------
// APPLY MODAL
// ---------------------------------------------------------------------------
function ApplyModal({ user, onClose, onSuccess }) {
  const [form, setForm] = useState({
    destinationCountry: 'United Kingdom',
    university: '',
    program: '',
    intake: 'Sep 2025',
    phone: '',
    currentQualification: "Bachelor's Degree",
  });
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.university.trim() || !form.program.trim()) {
      toast.error('Tell us the university and the course.');
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/study-abroad', {
        fullName: user?.name || '',
        email: user?.email || '',
        phone: form.phone,
        destinationCountry: form.destinationCountry,
        university: form.university,
        program: form.program,
        intake: form.intake,
        currentQualification: form.currentQualification,
      });
      toast.success('Application sent. A counsellor will be in touch within 2 working days.');
      onSuccess();
      onClose();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'We couldn’t send your application. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal title="Apply to a university" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="-mt-2 text-[14px] text-gray-700">We’ll send this as {user?.name} ({user?.email}).</p>
        <div>
          <label htmlFor="ap-country" className={label}>Country</label>
          <select id="ap-country" name="destinationCountry" value={form.destinationCountry} onChange={handleChange} className={input}>
            {DESTINATION_COUNTRIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="ap-uni" className={label}>University</label>
          <input id="ap-uni" type="text" name="university" value={form.university} onChange={handleChange} required placeholder="University of Leeds" className={input} />
        </div>
        <div>
          <label htmlFor="ap-prog" className={label}>Course</label>
          <input id="ap-prog" type="text" name="program" value={form.program} onChange={handleChange} required placeholder="MSc Computer Science" className={input} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="ap-intake" className={label}>When you want to start</label>
            <select id="ap-intake" name="intake" value={form.intake} onChange={handleChange} className={input}>
              {INTAKE_OPTIONS.map((i) => <option key={i} value={i}>{i}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="ap-qual" className={label}>Highest qualification</label>
            <select id="ap-qual" name="currentQualification" value={form.currentQualification} onChange={handleChange} className={input}>
              {QUALIFICATION_OPTIONS.map((q) => <option key={q} value={q}>{q}</option>)}
            </select>
          </div>
        </div>
        <div>
          <label htmlFor="ap-phone" className={label}>Phone number</label>
          <input id="ap-phone" type="tel" name="phone" value={form.phone} onChange={handleChange} placeholder="+234 800 000 0000" className={input} />
        </div>
        <div className="flex items-center gap-5 pt-1">
          <button type="submit" disabled={submitting} className={btn}>{submitting ? 'Sending…' : 'Send application'}</button>
          <button type="button" onClick={onClose} className={link}>Cancel</button>
        </div>
      </form>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// OVERVIEW
// ---------------------------------------------------------------------------
function OverviewTab({ user, applications, consultations, loading, setActiveTab }) {
  const goal = user?.goal;
  const isTutoringOnly = goal === 'tutoring';

  const activeApps = applications.filter((a) => !['admitted', 'rejected'].includes(a.status)).length;
  const upcomingConsults = consultations.filter((c) => ['pending', 'confirmed', 'upcoming'].includes(c.status));
  const upcoming = upcomingConsults[0] || null;
  const docsActionRequired = applications.filter((a) => a.status === 'documents-requested').length;

  const [todaySessions, setTodaySessions] = useState([]);
  useEffect(() => {
    api.get('/bookings/my?service=tutoring-session')
      .then(({ data }) => setTodaySessions((data.bookings || []).filter((b) => b.status === 'confirmed')))
      .catch(() => {});
  }, []);

  if (isTutoringOnly) {
    return (
      <div className="space-y-10">
        <TodayScheduleBanner sessions={todaySessions} role="student" />
        <StudentAnalytics applications={applications} consultations={consultations} />
        <NextLinks title="Next" items={[
          { label: 'Find a tutor', note: 'WAEC, JAMB, GCSE, A-Level, SAT and more, online or in person.', to: '/find-tutoring' },
          { label: 'See my sessions', note: 'Upcoming and past classes, and plans you’re on.', onClick: () => setActiveTab('tutoring') },
          { label: 'Open the learning hub', note: 'Notes, quizzes and messages from your tutor.', to: '/learning' },
        ]} />
      </div>
    );
  }

  return (
    <div className="space-y-10">
      {docsActionRequired > 0 && (
        <Note from="Action needed">
          Your counsellor needs documents from you for {docsActionRequired === 1 ? 'one application' : `${docsActionRequired} applications`}.{' '}
          <button type="button" onClick={() => setActiveTab('documents')} className={link}>Upload them now</button>
        </Note>
      )}

      <Figures items={[
        { label: 'Applications in progress', value: loading ? '…' : activeApps, onClick: () => setActiveTab('applications') },
        { label: 'Consultations booked', value: loading ? '…' : upcomingConsults.length, onClick: () => setActiveTab('consultations') },
        { label: 'Waiting on documents', value: loading ? '…' : docsActionRequired, onClick: () => setActiveTab('documents') },
      ]} />

      <TodayScheduleBanner sessions={todaySessions} role="student" />

      <div className="grid lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-5 items-start">
        <Panel title="Your applications" bodyClass="" action={
          <button type="button" onClick={() => setActiveTab('applications')} className={link}>See all <ArrowRight size={13} aria-hidden="true" /></button>
        }>
          {loading ? (
            <p className="px-5 py-6 text-[14px] text-gray-600">Loading…</p>
          ) : applications.length === 0 ? (
            <p className="px-5 py-6 text-[14px] text-gray-700">
              You haven’t applied anywhere yet. <button type="button" onClick={() => setActiveTab('applications')} className={link}>Start an application</button>
            </p>
          ) : (
            <ul>
              {applications.slice(0, 4).map((app) => (
                <li key={app._id} className="flex items-center gap-3 px-5 py-3 border-b border-gray-900/10 last:border-0">
                  <FlagImg code={flagCode(app.destinationCountry)} size={22} />
                  <div className="flex-1 min-w-0">
                    <p className="text-[14px] font-semibold text-gray-900 truncate">{app.university}</p>
                    <p className="text-[12.5px] text-gray-600 truncate">{[app.program, app.intake].filter(Boolean).join(' · ')}</p>
                  </div>
                  <StatusBadge status={app.status} />
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Next consultation">
          {loading ? (
            <p className="text-[14px] text-gray-600">Loading…</p>
          ) : upcoming ? (
            <>
              <p className="font-display text-[1.5rem] leading-tight text-gray-900">{formatDate(upcoming.date)}</p>
              <p className="text-[14px] text-gray-700">{upcoming.timeSlot} WAT · video call</p>
              {upcoming.notes && <p className="mt-2 text-[14px] text-gray-800">{upcoming.notes}</p>}
              <div className="mt-4">
                {upcoming.callLink
                  ? <a href={upcoming.callLink} target="_blank" rel="noreferrer" className={btnSm}>Join the call</a>
                  : <p className="text-[13px] text-gray-600">We’ll email you the call link before it starts.</p>}
              </div>
            </>
          ) : (
            <p className="text-[14px] text-gray-700">
              Nothing booked. A 30-minute call with a counsellor is the quickest way to plan your applications.{' '}
              <button type="button" onClick={() => setActiveTab('consultations')} className={link}>Book a call</button>
            </p>
          )}
        </Panel>
      </div>

      {goal === 'both' && (
        <NextLinks title="Tutoring" items={[
          { label: 'See my sessions', onClick: () => setActiveTab('tutoring') },
          { label: 'Open the learning hub', note: 'Notes, quizzes and messages from your tutor.', to: '/learning' },
        ]} />
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// APPLICATIONS
// ---------------------------------------------------------------------------
const APP_STATUS_COPY = {
  submitted: { label: 'Submitted', next: 'A counsellor will start reviewing your application within 2 working days.' },
  'in-review': { label: 'In review', next: 'Your counsellor is reviewing your application. We’ll tell you here and by email when anything changes.' },
  'documents-requested': { label: 'Documents needed', next: 'Upload the documents your counsellor asked for so we can continue.' },
  admitted: { label: 'Admitted', next: 'Congratulations. Your counsellor will contact you about acceptance, fees and your visa.' },
  rejected: { label: 'Not successful', next: 'Your counsellor can suggest other universities that may suit you.' },
};
const APP_STEPS = ['submitted', 'in-review', 'admitted'];

function ApplicationCard({ app, onOpenDocuments }) {
  const [open, setOpen] = useState(false);
  const copy = APP_STATUS_COPY[app.status] || APP_STATUS_COPY.submitted;
  const history = [...(app.statusHistory || [])].reverse();
  const reached = app.status === 'admitted' ? 2 : app.status === 'submitted' ? 0 : 1;
  const latestNote = app.studentNote || history.find((h) => h.note)?.note;

  return (
    <li className={`${box} p-5 sm:p-6 ${app.status === 'documents-requested' ? 'border-l-[3px] border-l-yellow-400' : ''}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <FlagImg code={flagCode(app.destinationCountry)} size={26} />
          <div className="min-w-0">
            <p className="font-display text-[1.4rem] leading-tight text-gray-900">{app.university || app.program || 'Your application'}</p>
            <p className="text-[13.5px] text-gray-600">
              {[app.university && app.program, app.destinationCountry, app.intake && `starting ${app.intake}`, `applied ${formatDate(app.createdAt)}`].filter(Boolean).join(' · ')}
            </p>
          </div>
        </div>
        <StatusBadge status={app.status} />
      </div>

      {app.status !== 'rejected' && (
        <ol className="mt-5 grid grid-cols-3 gap-2 max-w-md" aria-label="Application progress">
          {APP_STEPS.map((s, i) => (
            <li key={s} className={`pt-2 border-t-2 text-[12.5px] ${i <= reached ? 'border-gray-900 text-gray-900 font-semibold' : 'border-gray-900/15 text-gray-500'}`}>
              {APP_STATUS_COPY[s].label}
            </li>
          ))}
        </ol>
      )}

      <p className="mt-4 text-[14.5px] leading-relaxed text-gray-800 max-w-[65ch]">{copy.next}</p>
      {latestNote && <Note from="From your counsellor" className="mt-4 max-w-[65ch]">{latestNote}</Note>}

      <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2">
        {app.status === 'documents-requested' && (
          <button type="button" onClick={onOpenDocuments} className={btn}>Upload documents</button>
        )}
        {history.length > 0 && (
          <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className={link}>
            {open ? 'Hide history' : `Show history (${history.length})`}
          </button>
        )}
      </div>

      {open && (
        <ol className="mt-4 border-l border-gray-900/15">
          {history.map((h, i) => (
            <li key={h._id || i} className="relative pl-4 pb-3 last:pb-0">
              <span className="absolute left-[-4.5px] top-1.5 w-2 h-2 rounded-full bg-gray-900/40" aria-hidden="true" />
              <p className="text-[13.5px] font-semibold text-gray-900">{APP_STATUS_COPY[h.status]?.label || h.status} <span className="font-normal text-gray-600">· {formatDate(h.at)}</span></p>
              {h.note && <p className="text-[13.5px] text-gray-700 whitespace-pre-line">{h.note}</p>}
            </li>
          ))}
        </ol>
      )}
    </li>
  );
}

function ApplicationsTab({ user, applications, loading, onRefresh, setActiveTab }) {
  const [filter, setFilter] = useState('all');
  const [showApplyModal, setShowApplyModal] = useState(false);

  const count = (s) => applications.filter((a) => a.status === s).length;
  const options = [
    ['all', 'All', applications.length],
    ...['submitted', 'in-review', 'documents-requested', 'admitted', 'rejected']
      .filter((s) => count(s) > 0)
      .map((s) => [s, APP_STATUS_COPY[s].label, count(s)]),
  ];
  const filtered = filter === 'all' ? applications : applications.filter((a) => a.status === filter);

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        {applications.length > 1 ? <FilterTabs value={filter} onChange={setFilter} options={options} label="Filter applications" /> : <span />}
        <button type="button" onClick={() => setShowApplyModal(true)} className={btnSm}><Plus size={14} aria-hidden="true" /> New application</button>
      </div>

      {loading ? (
        <Loading>Loading your applications…</Loading>
      ) : filtered.length === 0 ? (
        <Empty title={filter === 'all' ? 'You haven’t applied anywhere yet.' : 'Nothing here right now.'}
          action={filter === 'all' && <button type="button" onClick={() => setShowApplyModal(true)} className={btn}>Start an application</button>}>
          {filter === 'all'
            ? 'Tell us the university and course you want. A counsellor checks it, helps with your documents and keeps you posted here.'
            : 'Try another filter.'}
        </Empty>
      ) : (
        <ul className="space-y-4">
          {filtered.map((app) => <ApplicationCard key={app._id} app={app} onOpenDocuments={() => setActiveTab?.('documents')} />)}
        </ul>
      )}

      {showApplyModal && <ApplyModal user={user} onClose={() => setShowApplyModal(false)} onSuccess={onRefresh} />}
    </div>
  );
}

// ---------------------------------------------------------------------------
// CONSULTATIONS
// ---------------------------------------------------------------------------
function ConsultationsTab({ user, consultations, loading, onRefresh }) {
  const [showBookForm, setShowBookForm] = useState(false);
  const [bookForm, setBookForm] = useState({ date: '', timeSlot: '10:00 AM', notes: '' });
  const [booking, setBooking] = useState(false);
  const [cancellingId, setCancellingId] = useState(null);

  const upcoming = consultations.filter((c) => ['upcoming', 'confirmed', 'pending'].includes(c.status));
  const past = consultations.filter((c) => !['upcoming', 'confirmed', 'pending'].includes(c.status));

  const handleBookChange = (e) => setBookForm({ ...bookForm, [e.target.name]: e.target.value });

  const handleBookSubmit = async (e) => {
    e.preventDefault();
    if (!bookForm.date) {
      toast.error('Please choose a date.');
      return;
    }
    setBooking(true);
    try {
      await api.post('/bookings', {
        name: user?.name || '',
        email: user?.email || '',
        phone: '',
        service: 'study-abroad-consultation',
        date: bookForm.date,
        timeSlot: bookForm.timeSlot,
        notes: bookForm.notes,
      });
      toast.success('Booked. We’ll email you to confirm.');
      setShowBookForm(false);
      setBookForm({ date: '', timeSlot: '10:00 AM', notes: '' });
      onRefresh();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'We couldn’t book that time. Please try another.');
    } finally {
      setBooking(false);
    }
  };

  const handleCancel = async (id) => {
    setCancellingId(id);
    try {
      await api.patch(`/bookings/${id}/cancel`);
      toast.success('Consultation cancelled');
      onRefresh();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'We couldn’t cancel it. Please try again.');
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <div className="grid md:grid-cols-[minmax(0,1fr)_auto] gap-4 items-start">
        <p className="text-[15px] text-gray-700 max-w-[60ch]">
          A video call with one of our counsellors. Bring your questions about countries, courses, costs or visas.
        </p>
        {!showBookForm && <button type="button" onClick={() => setShowBookForm(true)} className={btn}><Plus size={15} aria-hidden="true" /> Book a consultation</button>}
      </div>

      {showBookForm && (
        <Panel title="Book a consultation">
          <form onSubmit={handleBookSubmit} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="c-date" className={label}>Date</label>
                <input id="c-date" type="date" name="date" value={bookForm.date} onChange={handleBookChange} required
                  min={new Date().toISOString().split('T')[0]} className={input} />
              </div>
              <div>
                <label htmlFor="c-time" className={label}>Time (Lagos time)</label>
                <select id="c-time" name="timeSlot" value={bookForm.timeSlot} onChange={handleBookChange} className={input}>
                  {TIMESLOT_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label htmlFor="c-notes" className={label}>What would you like to talk about? <span className="font-normal text-gray-600">optional</span></label>
              <textarea id="c-notes" name="notes" value={bookForm.notes} onChange={handleBookChange} rows={3}
                placeholder="I’d like help choosing UK universities for an MSc." className={`${input} resize-none`} />
            </div>
            <div className="flex items-center gap-5">
              <button type="submit" disabled={booking} className={btn}>{booking ? 'Booking…' : 'Book this time'}</button>
              <button type="button" onClick={() => setShowBookForm(false)} className={link}>Cancel</button>
            </div>
          </form>
        </Panel>
      )}

      {loading ? (
        <Loading>Loading consultations…</Loading>
      ) : (
        <>
          <section>
            <SectionTitle>Coming up</SectionTitle>
            {upcoming.length === 0 ? (
              <p className="text-[14px] text-gray-700">Nothing booked yet.</p>
            ) : (
              <ul className={box}>
                {upcoming.map((c) => (
                  <li key={c._id} className="flex flex-col sm:flex-row sm:items-center gap-3 px-5 py-4 border-b border-gray-900/10 last:border-0">
                    <div className="flex-1 min-w-0">
                      <p className="text-[15px] font-semibold text-gray-900">{formatDate(c.date)}, {c.timeSlot} WAT</p>
                      <p className="text-[13px] text-gray-700">{c.notes || 'Study abroad consultation'}</p>
                      <StatusBadge status={c.status} />
                    </div>
                    <div className="flex items-center gap-4 shrink-0">
                      {c.callLink
                        ? <a href={c.callLink} target="_blank" rel="noreferrer" className={btnSm}>Join the call</a>
                        : <span className="text-[13px] text-gray-600">Link sent before the call</span>}
                      <button type="button" onClick={() => handleCancel(c._id)} disabled={cancellingId === c._id} className={linkDanger}>
                        {cancellingId === c._id ? 'Cancelling…' : 'Cancel'}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {past.length > 0 && (
            <section>
              <SectionTitle>Earlier</SectionTitle>
              <ul className={box}>
                {past.map((c) => (
                  <li key={c._id} className="flex items-center justify-between gap-3 px-5 py-3 border-b border-gray-900/10 last:border-0">
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold text-gray-800">{formatDate(c.date)}, {c.timeSlot}</p>
                      <p className="text-[13px] text-gray-600 truncate">{c.notes || 'Study abroad consultation'}</p>
                    </div>
                    <StatusBadge status={c.status} />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// DOCUMENTS + BIO DATA
// ---------------------------------------------------------------------------
const NIGERIAN_STATES = [
  'Abia','Adamawa','Akwa Ibom','Anambra','Bauchi','Bayelsa','Benue','Borno',
  'Cross River','Delta','Ebonyi','Edo','Ekiti','Enugu','FCT (Abuja)','Gombe',
  'Imo','Jigawa','Kaduna','Kano','Katsina','Kebbi','Kogi','Kwara','Lagos',
  'Nasarawa','Niger','Ogun','Ondo','Osun','Oyo','Plateau','Rivers','Sokoto',
  'Taraba','Yobe','Zamfara',
];

const RELATIONSHIPS = ['Father','Mother','Sibling','Spouse','Uncle','Aunt','Friend','Guardian','Other'];

function BioDataSection({ userProfile, onRefresh }) {
  const p = userProfile || {};
  const [form, setForm] = useState({
    name: p.name || '',
    phone: p.phone || '',
    dateOfBirth: p.dateOfBirth ? p.dateOfBirth.slice(0, 10) : '',
    gender: p.gender || '',
    stateOfOrigin: p.stateOfOrigin || '',
    lga: p.lga || '',
    address: p.address || '',
    nextOfKinName: p.nextOfKin?.name || '',
    nextOfKinRelationship: p.nextOfKin?.relationship || '',
    nextOfKinPhone: p.nextOfKin?.phone || '',
  });
  const [saving, setSaving] = useState(false);

  const f = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const complete = p.name && p.dateOfBirth && p.stateOfOrigin && p.nextOfKin?.name;

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.patch('/users/me/profile', {
        name: form.name,
        phone: form.phone,
        dateOfBirth: form.dateOfBirth || undefined,
        gender: form.gender || undefined,
        stateOfOrigin: form.stateOfOrigin,
        lga: form.lga,
        address: form.address,
        nextOfKin: { name: form.nextOfKinName, relationship: form.nextOfKinRelationship, phone: form.nextOfKinPhone },
      });
      toast.success('Details saved');
      onRefresh();
    } catch (err) {
      toast.error(err.response?.data?.message || 'We couldn’t save your details.');
    } finally {
      setSaving(false);
    }
  };

  const field = (name, text, el) => (
    <div>
      <label htmlFor={`bio-${name}`} className={label}>{text}</label>
      {el}
    </div>
  );

  return (
    <Panel title="Your personal details" action={complete ? <Status tone="success">Complete</Status> : <Status tone="warning">Not finished</Status>}>
      <form onSubmit={handleSave} className="space-y-6">
        <p className="-mt-1 text-[14px] text-gray-700">Universities ask for these on every application. Fill them in once here.</p>
        <fieldset className="grid sm:grid-cols-2 gap-4">
          <legend className={`${eyebrow} mb-3`}>About you</legend>
          {field('name', 'Full name, as on your passport', <input id="bio-name" name="name" value={form.name} onChange={f} className={input} />)}
          {field('phone', 'Phone number', <input id="bio-phone" name="phone" value={form.phone} onChange={f} className={input} placeholder="+234 800 000 0000" />)}
          {field('dateOfBirth', 'Date of birth', <input id="bio-dateOfBirth" name="dateOfBirth" type="date" value={form.dateOfBirth} onChange={f} className={input} />)}
          {field('gender', 'Gender', (
            <select id="bio-gender" name="gender" value={form.gender} onChange={f} className={input}>
              <option value="">Choose…</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="prefer-not-to-say">Prefer not to say</option>
            </select>
          ))}
          {field('stateOfOrigin', 'State of origin', (
            <select id="bio-stateOfOrigin" name="stateOfOrigin" value={form.stateOfOrigin} onChange={f} className={input}>
              <option value="">Choose…</option>
              {NIGERIAN_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          ))}
          {field('lga', 'Local government area', <input id="bio-lga" name="lga" value={form.lga} onChange={f} className={input} />)}
          <div className="sm:col-span-2">
            {field('address', 'Home address', <input id="bio-address" name="address" value={form.address} onChange={f} className={input} />)}
          </div>
        </fieldset>

        <fieldset className="grid sm:grid-cols-3 gap-4">
          <legend className={`${eyebrow} mb-3`}>Next of kin</legend>
          {field('nextOfKinName', 'Name', <input id="bio-nextOfKinName" name="nextOfKinName" value={form.nextOfKinName} onChange={f} className={input} />)}
          {field('nextOfKinRelationship', 'Relationship to you', (
            <select id="bio-nextOfKinRelationship" name="nextOfKinRelationship" value={form.nextOfKinRelationship} onChange={f} className={input}>
              <option value="">Choose…</option>
              {RELATIONSHIPS.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          ))}
          {field('nextOfKinPhone', 'Phone number', <input id="bio-nextOfKinPhone" name="nextOfKinPhone" value={form.nextOfKinPhone} onChange={f} className={input} />)}
        </fieldset>

        <button type="submit" disabled={saving} className={btn}>{saving ? 'Saving…' : 'Save details'}</button>
      </form>
    </Panel>
  );
}

function DocumentsTab({ applications, uploadedDocs, userProfile, onRefresh }) {
  const [uploading, setUploading] = useState(null);
  const inputRefs = useRef({});

  const hasDocsRequested = applications.some((a) => a.status === 'documents-requested');
  const ACTION_REQUIRED_DOCS = ['University Transcript', 'IELTS Score Report', 'Personal Statement', 'Reference Letter 1', 'Reference Letter 2', 'Bank Statement'];

  const docs = STATIC_DOCS.map((doc) => {
    const uploaded = uploadedDocs.find((u) => u.name === doc.name);
    const isActionRequired = hasDocsRequested && ACTION_REQUIRED_DOCS.includes(doc.name);
    return {
      ...doc,
      status: uploaded ? 'uploaded' : isActionRequired ? 'pending' : 'not-started',
      actionRequired: isActionRequired && !uploaded,
      fileUrl: uploaded?.fileUrl || null,
      uploadedAt: uploaded?.uploadedAt || null,
      publicId: uploaded?.publicId || null,
    };
  });

  const uploadedCount = docs.filter((d) => d.status === 'uploaded').length;
  const total = docs.length;
  const pct = Math.round((uploadedCount / total) * 100);

  const handleUpload = async (docName, file) => {
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) { toast.error('That file is over 10 MB. Please upload a smaller copy.'); return; }
    setUploading(docName);
    try {
      const form = new FormData();
      form.append('file', file);
      form.append('name', docName);
      await api.post('/users/documents/upload', form, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success(`${docName} uploaded`);
      onRefresh();
    } catch (err) {
      toast.error(err.response?.data?.message || 'That upload didn’t work. Please try again.');
    } finally {
      setUploading(null);
    }
  };

  const handleRemove = async (doc) => {
    if (!confirm(`Remove your ${doc.name}?`)) return;
    try {
      await api.delete(`/users/documents/${encodeURIComponent(doc.publicId)}`);
      toast.success('Removed');
      onRefresh();
    } catch {
      toast.error('We couldn’t remove it. Please try again.');
    }
  };

  return (
    <div className="space-y-8 max-w-4xl">
      {hasDocsRequested && (
        <Note from="Your counsellor is waiting">
          One or more applications need documents before they can go further. The ones marked “Needed now” are what to upload first.
        </Note>
      )}

      <section>
        <SectionTitle note={`${uploadedCount} of ${total} uploaded · PDF, Word, JPG or PNG, up to 10 MB each`}>Documents</SectionTitle>
        <div className="h-1.5 bg-gray-900/10 mb-4" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Documents uploaded">
          <div className="h-full bg-gray-900" style={{ width: `${pct}%` }} />
        </div>
        <ul className={box}>
          {docs.map((doc) => {
            const isUploading = uploading === doc.name;
            const pick = () => inputRefs.current[doc.name]?.click();
            return (
              <li key={doc.name} className={`flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3.5 border-b border-gray-900/10 last:border-0 ${doc.actionRequired ? 'border-l-[3px] border-l-yellow-400' : ''}`}>
                <div className="flex-1 min-w-48">
                  <p className="text-[14px] font-semibold text-gray-900">
                    {doc.name}{!doc.required && <span className="font-normal text-gray-600"> (if you have one)</span>}
                  </p>
                  <p className="text-[12.5px] text-gray-600">
                    {doc.uploadedAt ? `Uploaded ${formatDate(doc.uploadedAt)}` : doc.actionRequired ? 'Needed now' : 'Not uploaded yet'}
                  </p>
                </div>
                <div className="flex items-center gap-4 shrink-0">
                  {doc.status === 'uploaded' ? (
                    <>
                      <Status tone="success">Uploaded</Status>
                      <a href={doc.fileUrl} target="_blank" rel="noreferrer" className={link}>View</a>
                      <button type="button" onClick={pick} className={link}>Replace</button>
                      <button type="button" onClick={() => handleRemove(doc)} className={linkDanger}>Remove</button>
                    </>
                  ) : (
                    <button type="button" disabled={isUploading} onClick={pick} className={doc.actionRequired ? btnSm : btnSmOutline}>
                      {isUploading ? 'Uploading…' : 'Upload'}
                    </button>
                  )}
                  <input
                    type="file"
                    ref={(el) => { inputRefs.current[doc.name] = el; }}
                    className="hidden"
                    accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                    aria-label={`Upload ${doc.name}`}
                    onChange={(e) => { const file = e.target.files?.[0]; if (file) handleUpload(doc.name, file); e.target.value = ''; }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <BioDataSection userProfile={userProfile} onRefresh={onRefresh} />
    </div>
  );
}

// ---------------------------------------------------------------------------
// UNIVERSITIES
// ---------------------------------------------------------------------------
function UniversitiesTab({ setActiveTab }) {
  return (
    <div className="space-y-6">
      <div className="grid md:grid-cols-[minmax(0,1fr)_auto] gap-4 items-start">
        <p className="text-[15px] text-gray-700 max-w-[60ch]">
          Where our students apply most. Fees are rough yearly tuition for international students; your counsellor can give you current figures.
        </p>
        <button type="button" onClick={() => setActiveTab('consultations')} className={btnOutline}>Ask a counsellor</button>
      </div>

      <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-8">
        {POPULAR_UNIVERSITIES.map((uni) => (
          <li key={uni.id} className="pt-4 border-t border-gray-900">
            <div className="flex items-center gap-2 text-[12.5px] text-gray-600">
              <FlagImg code={uni.code} size={18} /> {uni.country} · {uni.rank}
            </div>
            <h3 className="mt-2 font-display text-[1.3rem] leading-tight text-gray-900">{uni.name}</h3>
            <p className="mt-1.5 text-[13.5px] text-gray-700">Popular for {uni.programs.join(', ')}.</p>
            <p className="mt-1 text-[14px] font-semibold text-gray-900">{uni.tuition}</p>
            <Link to={`/study-abroad/${countrySlug(uni.country)}`} className={`${link} mt-3`}>Studying in {uni.country} <ArrowRight size={13} aria-hidden="true" /></Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---------------------------------------------------------------------------
// SETTINGS
// ---------------------------------------------------------------------------
function SettingsTab({ user: userProp }) {
  const { updateUser } = useAuth();
  const user = userProp;
  const fileRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState({ name: user?.name || '', phone: user?.phone || '' });
  const [saving, setSaving] = useState(false);

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('avatar', file);
    setUploading(true);
    try {
      const { data } = await api.post('/users/me/avatar', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      updateUser({ profilePhoto: data.profilePhoto });
      toast.success('Photo updated');
    } catch {
      toast.error('That upload didn’t work. Please try another photo.');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.patch('/users/me/profile', { name: form.name, phone: form.phone });
      updateUser({ name: data.user.name, phone: data.user.phone });
      toast.success('Saved');
    } catch {
      toast.error('We couldn’t save your changes.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8 max-w-2xl">
      <Panel title="Your account">
        <div className="flex items-center gap-4 pb-5 mb-5 border-b border-gray-900/10">
          <div className="w-16 h-16 overflow-hidden bg-paper-deep flex items-center justify-center text-gray-900 font-display text-[1.6rem] shrink-0">
            {user?.profilePhoto ? <img src={user.profilePhoto} alt="" className="w-full h-full object-cover" /> : (user?.name || 'S').charAt(0).toUpperCase()}
          </div>
          <div>
            <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading} className={btnSmOutline}>
              {uploading ? 'Uploading…' : user?.profilePhoto ? 'Change photo' : 'Add a photo'}
            </button>
            <p className="mt-1 text-[12.5px] text-gray-600">Signed in as {user?.email}</p>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} />
          </div>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="s-name" className={label}>Full name</label>
              <input id="s-name" type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={input} />
            </div>
            <div>
              <label htmlFor="s-phone" className={label}>Phone number</label>
              <input id="s-phone" type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={input} placeholder="+234 800 000 0000" />
            </div>
          </div>
          <button type="submit" disabled={saving} className={btn}>{saving ? 'Saving…' : 'Save changes'}</button>
        </form>
      </Panel>

      <ChangePasswordSection />
    </div>
  );
}

// ---------------------------------------------------------------------------
// TUTORING
// ---------------------------------------------------------------------------
const RATING_WORDS = ['', 'Poor', 'Not great', 'Good', 'Very good', 'Excellent'];

function SessionReviewModal({ record, onClose, onSubmit }) {
  const [rating, setRating]   = useState(0);
  const [hovered, setHovered] = useState(0);
  const [comment, setComment] = useState('');
  const [saving, setSaving]   = useState(false);

  const handleSubmit = async () => {
    if (!rating) { toast.error('Pick a number of stars first.'); return; }
    setSaving(true);
    try {
      await api.post(`/tutors/payroll/${record._id}/review`, { rating, comment });
      toast.success('Thank you for your review');
      onSubmit();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'We couldn’t send your review.');
    } finally {
      setSaving(false);
    }
  };

  const tutorName = record.tutor?.displayName || 'your tutor';
  const sessionDate = record.booking?.date
    ? new Date(record.booking.date).toLocaleDateString('en-NG', { day: 'numeric', month: 'long', year: 'numeric' })
    : 'your last session';

  return (
    <Modal title={`How was it with ${tutorName}?`} onClose={onClose} width="max-w-md">
      <div className="space-y-5">
        <p className="-mt-2 text-[14px] text-gray-700">Your session on {sessionDate}. Your rating also lets us pay your tutor.</p>
        <div className="flex items-center gap-1" role="radiogroup" aria-label="Rating">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? 's' : ''}`}
              onMouseEnter={() => setHovered(n)} onMouseLeave={() => setHovered(0)} onClick={() => setRating(n)}
              className="w-11 h-11 flex items-center justify-center">
              <Star size={30} aria-hidden="true" className={n <= (hovered || rating) ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300 fill-gray-300'} />
            </button>
          ))}
          {(hovered || rating) > 0 && <span className="ml-2 text-[14px] font-semibold text-gray-900">{RATING_WORDS[hovered || rating]}</span>}
        </div>
        <div>
          <label htmlFor="rv-comment" className={label}>Anything to add? <span className="font-normal text-gray-600">optional</span></label>
          <textarea id="rv-comment" rows={3} value={comment} onChange={(e) => setComment(e.target.value)}
            placeholder="What went well, what could be better…" className={`${input} resize-none`} />
        </div>
        <div className="flex items-center gap-5">
          <button type="button" onClick={handleSubmit} disabled={saving || !rating} className={btn}>{saving ? 'Sending…' : 'Send review'}</button>
          <button type="button" onClick={onClose} className={link}>Later</button>
        </div>
      </div>
    </Modal>
  );
}

function TutoringTab() {
  const [sessions, setSessions] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [pendingReviews, setPendingReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [reviewRecord, setReviewRecord] = useState(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [bookRes, subRes, reviewRes] = await Promise.allSettled([
          api.get('/bookings/my?service=tutoring-session'),
          api.get('/subscriptions/my'),
          api.get('/tutors/me/pending-reviews'),
        ]);
        if (bookRes.status === 'fulfilled') setSessions(bookRes.value.data.bookings || []);
        if (subRes.status === 'fulfilled') setSubscriptions(subRes.value.data.subscriptions || []);
        if (reviewRes.status === 'fulfilled') setPendingReviews(reviewRes.value.data.records || []);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const activeSubs = subscriptions.filter((s) => s.status === 'active');
  const subscribedTutorIds = new Set(activeSubs.map((s) => s.tutor?._id?.toString() || s.tutor?.toString()));
  const trialsAwaitingSubscription = sessions.filter((s) => {
    if (!s.isTrial || s.status === 'cancelled') return false;
    const tid = s.tutorId?._id?.toString() || s.tutorId?.toString();
    return tid && !subscribedTutorIds.has(tid);
  });

  const count = (st) => sessions.filter((s) => s.status === st).length;
  const filters = [
    ['all', 'All', sessions.length],
    ['pending', 'Waiting', count('pending')],
    ['confirmed', 'Confirmed', count('confirmed')],
    ['completed', 'Done', count('completed')],
    ['cancelled', 'Cancelled', count('cancelled')],
  ];
  const filtered = filter === 'all' ? sessions : sessions.filter((s) => s.status === filter);
  const upcoming = sessions.filter((s) => ['pending', 'upcoming', 'confirmed'].includes(s.status));

  if (loading) return <Loading>Loading your sessions…</Loading>;

  return (
    <div className="space-y-10 max-w-5xl">
      {sessions.length > 0 && (
        <Figures items={[
          { label: 'Coming up', value: upcoming.length },
          { label: 'Done', value: count('completed') },
          { label: 'Plans you’re on', value: activeSubs.length },
        ]} />
      )}

      {(pendingReviews.length > 0 || trialsAwaitingSubscription.length > 0) && (
        <section>
          <SectionTitle>Waiting on you</SectionTitle>
          <ul className={box}>
            {pendingReviews.map((r) => (
              <li key={r._id} className="flex flex-col sm:flex-row sm:items-center gap-3 px-5 py-4 border-b border-gray-900/10 last:border-0 border-l-[3px] border-l-yellow-400">
                <div className="flex-1 min-w-0">
                  <p className="text-[14px] font-semibold text-gray-900">Rate your session with {r.tutor?.displayName || 'your tutor'}</p>
                  <p className="text-[13px] text-gray-600">{r.description}. It takes ten seconds and lets us pay them.</p>
                </div>
                <button type="button" onClick={() => setReviewRecord(r)} className={btnSm}>Rate it</button>
              </li>
            ))}
            {trialsAwaitingSubscription.map((s) => (
              <li key={s._id} className="flex flex-col sm:flex-row sm:items-center gap-3 px-5 py-4 border-b border-gray-900/10 last:border-0">
                <div className="flex-1 min-w-0">
                  <p className="text-[14px] font-semibold text-gray-900">Keep going with {tutorOf(s) || 'your tutor'}?</p>
                  <p className="text-[13px] text-gray-600">Choose a weekly time and pay monthly. You can stop any month.</p>
                </div>
                <Link to={`/subscribe/${s.tutorId?._id || s.tutorId}`} className={btnSmOutline}>Set up weekly sessions</Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {activeSubs.length > 0 && (
        <section>
          <SectionTitle>Your weekly plans</SectionTitle>
          <ul className={box}>
            {activeSubs.map((sub) => {
              const nextSession = sessions
                .filter((bk) => bk.status === 'confirmed' && bk.subscriptionId && bk.subscriptionId.toString() === sub._id.toString())
                .sort((a, b) => new Date(a.date) - new Date(b.date))[0];
              return (
                <li key={sub._id} className="flex flex-col sm:flex-row sm:items-center gap-3 px-5 py-4 border-b border-gray-900/10 last:border-0">
                  <div className="flex-1 min-w-0">
                    <p className="text-[15px] font-semibold text-gray-900">{sub.tutor?.displayName || 'Tutor'}</p>
                    <p className="text-[13px] text-gray-600">
                      {sub.timesPerWeek} {sub.timesPerWeek === 1 ? 'session' : 'sessions'} a week{sub.renewalDate ? ` · renews ${formatDate(sub.renewalDate)}` : ''}
                    </p>
                    {nextSession ? (
                      <p className="mt-1 text-[13px] text-gray-800">
                        Next: {new Date(nextSession.date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}, {nextSession.timeSlot} · <ClassCountdown date={nextSession.date} timeSlot={nextSession.timeSlot} />
                      </p>
                    ) : (
                      <p className="mt-1 text-[13px] text-gray-600">No session scheduled yet.</p>
                    )}
                  </div>
                  {nextSession
                    ? <ClassJoinButton callLink={nextSession.callLink} date={nextSession.date} timeSlot={nextSession.timeSlot} />
                    : <Link to="/learning" className={link}>Open the learning hub</Link>}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section>
        <SectionTitle action={<Link to="/find-tutoring" className={link}>Find a tutor <ArrowRight size={13} aria-hidden="true" /></Link>}>All sessions</SectionTitle>
        {sessions.length > 0 && <div className="mb-4"><FilterTabs value={filter} onChange={setFilter} options={filters} label="Filter sessions" /></div>}
        {filtered.length === 0 ? (
          <Empty title={filter === 'all' ? 'No sessions yet.' : 'Nothing here right now.'}
            action={filter === 'all' && <Link to="/find-tutoring" className={btn}>Find a tutor</Link>}>
            {filter === 'all'
              ? 'Most tutors offer a cheaper first session, so you can see if you get on before committing.'
              : 'Try another filter.'}
          </Empty>
        ) : (
          <ul className={box}>
            {filtered.map((s) => {
              const tid = s.tutorId?._id?.toString() || s.tutorId?.toString();
              const canSubscribe = s.isTrial && tid && !subscribedTutorIds.has(tid) && s.status !== 'cancelled';
              return (
                <li key={s._id} className="flex flex-col sm:flex-row sm:items-center gap-3 px-5 py-4 border-b border-gray-900/10 last:border-0">
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <p className="text-[15px] font-semibold text-gray-900">{tutorOf(s) || 'Tutoring session'}</p>
                      <StatusBadge status={s.status} />
                    </div>
                    <p className="text-[13px] text-gray-700">
                      {[subjectOf(s), s.date ? formatDate(s.date) : 'Date to be agreed', s.timeSlot, s.isTrial ? 'first session, discounted' : 'regular session'].filter(Boolean).join(' · ')}
                    </p>
                    {s.status === 'confirmed' && s.date && s.timeSlot && <ClassCountdown date={s.date} timeSlot={s.timeSlot} />}
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    {s.status === 'confirmed' && <ClassJoinButton callLink={s.callLink} date={s.date} timeSlot={s.timeSlot} />}
                    {canSubscribe && <Link to={`/subscribe/${tid}`} className={link}>Continue weekly</Link>}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {reviewRecord && (
        <SessionReviewModal
          record={reviewRecord}
          onClose={() => setReviewRecord(null)}
          onSubmit={() => setPendingReviews((prev) => prev.filter((r) => r._id !== reviewRecord._id))}
        />
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// CALENDAR
// ---------------------------------------------------------------------------
const CAL_MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const CAL_DAYS   = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

function StudentCalendarTab() {
  const today = new Date();
  const [current, setCurrent] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [selected, setSelected] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [bookRes, subRes] = await Promise.allSettled([
          api.get('/bookings/my?service=tutoring-session'),
          api.get('/subscriptions/my'),
        ]);
        if (bookRes.status === 'fulfilled') setSessions(bookRes.value.data.bookings || []);
        if (subRes.status === 'fulfilled') setSubscriptions(subRes.value.data.subscriptions || []);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const subscribedTutorIds = useMemo(() => new Set(
    subscriptions.filter((s) => s.status === 'active').map((s) => s.tutor?._id?.toString() || s.tutor?.toString())
  ), [subscriptions]);

  const year  = current.getFullYear();
  const month = current.getMonth();
  const daysInMonth    = new Date(year, month + 1, 0).getDate();
  const firstDayOfWeek = new Date(year, month, 1).getDay();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const dayKey   = (d) => `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

  const byDate = useMemo(() => {
    const map = {};
    sessions.forEach((s) => {
      if (!s.date) return;
      const d = new Date(s.date);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      if (!map[key]) map[key] = [];
      map[key].push(s);
    });
    return map;
  }, [sessions]);

  const days = [];
  for (let i = 0; i < firstDayOfWeek; i++) days.push(null);
  for (let d = 1; d <= daysInMonth; d++) days.push(d);

  const selectedSessions = selected
    ? [...(byDate[selected] || [])].sort((a, b) => (a.timeSlot || '').localeCompare(b.timeSlot || ''))
    : [];

  if (loading) return <Loading>Loading your calendar…</Loading>;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] gap-5 items-start">
      <section className={`${box} p-5`}>
        <div className="flex items-center justify-between mb-5">
          <button type="button" onClick={() => setCurrent(new Date(year, month - 1, 1))} aria-label="Previous month"
            className="w-10 h-10 border border-gray-900/20 flex items-center justify-center hover:border-gray-900 text-gray-800">
            <ChevronLeft size={16} aria-hidden="true" />
          </button>
          <h2 className="font-display text-[1.5rem] leading-none text-gray-900">{CAL_MONTHS[month]} {year}</h2>
          <button type="button" onClick={() => setCurrent(new Date(year, month + 1, 1))} aria-label="Next month"
            className="w-10 h-10 border border-gray-900/20 flex items-center justify-center hover:border-gray-900 text-gray-800">
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-7 border-b border-gray-900/15 mb-1">
          {CAL_DAYS.map((d) => <div key={d} className="text-center text-[12px] font-semibold text-gray-600 py-1.5">{d}</div>)}
        </div>

        <div className="grid grid-cols-7 gap-px">
          {days.map((day, i) => {
            if (!day) return <div key={`b-${i}`} />;
            const key = dayKey(day);
            const daySessions = byDate[key] || [];
            const isToday = key === todayStr;
            const isSelected = key === selected;
            const open = daySessions.filter((s) => !['cancelled', 'completed'].includes(s.status)).length;
            return (
              <button key={key} type="button" onClick={() => setSelected(isSelected ? null : key)} aria-pressed={isSelected}
                aria-label={`${day} ${CAL_MONTHS[month]}${daySessions.length ? `, ${daySessions.length} sessions` : ''}`}
                className={`min-h-14 p-1.5 text-left transition-colors ${isSelected ? 'bg-gray-900 text-white' : 'hover:bg-paper-deep text-gray-900'}`}>
                <span className={`text-[14px] tabular-nums ${isToday ? 'font-semibold underline decoration-2 decoration-yellow-400 underline-offset-4' : ''}`}>{day}</span>
                {daySessions.length > 0 && (
                  <span className={`block mt-1 text-[11px] leading-tight ${isSelected ? 'text-white/80' : 'text-gray-600'}`}>
                    {open > 0 ? `${open} on` : `${daySessions.length} done`}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <p className="mt-4 pt-3 border-t border-gray-900/10 text-[12.5px] text-gray-600">Today is underlined. Choose a day to see its sessions.</p>
      </section>

      <section className={box} aria-live="polite">
        {!selected ? (
          <div className="px-5 py-8">
            <p className="text-[14px] text-gray-700">Choose a day to see its sessions.</p>
            <Link to="/find-tutoring" className={`${link} mt-3`}>Find a tutor</Link>
          </div>
        ) : (
          <>
            <div className="px-5 py-4 border-b border-gray-900/10">
              <p className="text-[15px] font-semibold text-gray-900">
                {new Date(`${selected}T12:00:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}
              </p>
              <p className="text-[13px] text-gray-600">
                {selectedSessions.length === 0 ? 'Nothing booked' : `${selectedSessions.length} ${selectedSessions.length === 1 ? 'session' : 'sessions'}`}
              </p>
            </div>
            <ul className="max-h-[460px] overflow-y-auto">
              {selectedSessions.map((s) => {
                const tid = s.tutorId?._id?.toString() || s.tutorId?.toString();
                const canSubscribe = s.isTrial && s.status !== 'cancelled' && tid && !subscribedTutorIds.has(tid);
                return (
                  <li key={s._id} className={`px-5 py-4 border-b border-gray-900/10 last:border-0 ${s.status === 'completed' ? 'opacity-70' : ''}`}>
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[14px] font-semibold text-gray-900 truncate">{tutorOf(s) || 'Tutor'}</p>
                      <StatusBadge status={s.status} />
                    </div>
                    <p className="text-[13px] text-gray-600">{[s.timeSlot || 'Time to be agreed', subjectOf(s), s.isTrial && 'first session'].filter(Boolean).join(' · ')}</p>
                    {s.status === 'confirmed' && s.date && s.timeSlot && <ClassCountdown date={s.date} timeSlot={s.timeSlot} />}
                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
                      {s.status === 'confirmed' && <ClassJoinButton callLink={s.callLink} date={s.date} timeSlot={s.timeSlot} />}
                      {canSubscribe && <Link to={`/subscribe/${tid}`} className={link}>Continue weekly</Link>}
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </section>
    </div>
  );
}

// ---------------------------------------------------------------------------
// MAIN COMPONENT
// ---------------------------------------------------------------------------
export default function StudentDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');
  useTabParam(TABS.map((t) => t.id), setActiveTab, { sessions: 'tutoring' });

  const goal = user?.goal;
  const visibleTabs = TABS.filter(({ id }) => {
    if (goal === 'tutoring') return ['overview', 'tutoring', 'calendar', 'settings'].includes(id);
    if (goal === 'study-abroad') return ['overview', 'applications', 'consultations', 'documents', 'universities', 'settings'].includes(id);
    return true;
  });
  const visibleBottomTabs = BOTTOM_TABS.filter(({ id }) => {
    if (goal === 'tutoring') return ['overview', 'tutoring', 'calendar', 'settings'].includes(id);
    if (goal === 'study-abroad') return ['overview', 'applications', 'consultations', 'settings'].includes(id);
    return true;
  });

  const [applications, setApplications] = useState([]);
  const [consultations, setConsultations] = useState([]);
  const [uploadedDocs, setUploadedDocs] = useState([]);
  const [userProfile, setUserProfile] = useState(null);
  const [loadingApps, setLoadingApps] = useState(true);
  const [loadingConsults, setLoadingConsults] = useState(true);

  const loading = loadingApps || loadingConsults;

  const fetchApplications = async () => {
    setLoadingApps(true);
    try {
      const { data } = await api.get('/study-abroad/my');
      setApplications(data.applications || []);
    } catch {
      toast.error('We couldn’t load your applications.');
    } finally {
      setLoadingApps(false);
    }
  };

  const fetchConsultations = async () => {
    setLoadingConsults(true);
    try {
      const { data } = await api.get('/bookings/my?service=study-abroad-consultation');
      setConsultations(data.bookings || []);
    } catch {
      toast.error('We couldn’t load your consultations.');
    } finally {
      setLoadingConsults(false);
    }
  };

  const fetchDocuments = async () => {
    try {
      const { data } = await api.get('/users/me');
      setUploadedDocs(data.user?.documents || []);
      setUserProfile(data.user || null);
    } catch {
      // documents just show as not uploaded
    }
  };

  useEffect(() => {
    fetchApplications();
    fetchConsultations();
    fetchDocuments();
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/');
    toast.success('Signed out');
  };

  const renderContent = () => {
    const overview = <OverviewTab user={user} applications={applications} consultations={consultations} loading={loading} setActiveTab={setActiveTab} />;
    switch (activeTab) {
      case 'applications':
        return <ApplicationsTab user={user} applications={applications} loading={loadingApps} onRefresh={fetchApplications} setActiveTab={setActiveTab} />;
      case 'consultations':
        return <ConsultationsTab user={user} consultations={consultations} loading={loadingConsults} onRefresh={fetchConsultations} />;
      case 'tutoring':
        return <TutoringTab />;
      case 'calendar':
        return <StudentCalendarTab />;
      case 'documents':
        return <DocumentsTab applications={applications} uploadedDocs={uploadedDocs} userProfile={userProfile} onRefresh={fetchDocuments} />;
      case 'universities':
        return <UniversitiesTab setActiveTab={setActiveTab} />;
      case 'settings':
        return <SettingsTab user={user} />;
      default:
        return overview;
    }
  };

  const byId = Object.fromEntries(TABS.map((t) => [t.id, t]));
  const has = (id) => visibleTabs.some((t) => t.id === id);
  const tab = (id) => (has(id) ? [byId[id]] : []);
  const docsNeeded = applications.filter((a) => a.status === 'documents-requested').length;
  const sections = [
    { items: tab('overview') },
    { label: 'Study abroad', items: [...tab('applications'), ...tab('consultations'), ...(has('documents') ? [{ ...byId.documents, badge: docsNeeded }] : []), ...tab('universities')] },
    { label: 'Tutoring', items: goal === 'study-abroad' ? [] : [
      ...tab('tutoring'), ...tab('calendar'),
      { label: 'Learning hub', icon: GraduationCap, to: '/learning' },
      { label: 'Find a tutor', icon: ExternalLink, to: '/find-tutoring' },
    ] },
    { label: 'Account', items: [...tab('settings'), { label: 'Back to the site', icon: ExternalLink, to: '/' }] },
  ];
  const firstName = user?.name?.split(' ')[0];
  const SUBTITLES = {
    overview: goal === 'tutoring' ? 'Your classes and what’s next.' : 'Where your applications stand and what to do next.',
    applications: 'Every university you’ve applied to through us.',
    consultations: 'Calls with our study abroad counsellors.',
    tutoring: 'Your tutoring sessions and weekly plans.',
    calendar: 'Your sessions by date.',
    documents: 'What universities will ask you for.',
    universities: 'Where students like you are applying.',
    settings: 'Your account, photo and password.',
  };

  return (
    <DashboardShell
      portal="Student"
      sections={sections}
      activeId={activeTab}
      onSelect={setActiveTab}
      user={user}
      onLogout={handleLogout}
      title={activeTab === 'overview' ? `Hello, ${firstName || 'there'}` : byId[activeTab]?.label || 'Overview'}
      subtitle={SUBTITLES[activeTab]}
      bottomTabs={visibleBottomTabs}
      banner={<TutorApplicationBanner variant="inset" />}
    >
      {renderContent()}
    </DashboardShell>
  );
}
