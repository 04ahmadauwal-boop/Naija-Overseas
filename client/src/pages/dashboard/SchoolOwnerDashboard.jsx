import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, School, Edit3, Trophy, Image, BarChart2, Star, Plus,
  ExternalLink, ChevronLeft, ChevronRight, BookOpen, CalendarCheck, Video,
  Settings, ClipboardList, ArrowRight,
} from 'lucide-react';
import ChangePasswordSection from '../../components/ChangePasswordSection';
import toast from 'react-hot-toast';
import api from '../../utils/api';
import { useAuth } from '../../context/AuthContext';
import LGA_DATA from '../../utils/lgaData';
import TutorApplicationBanner from '../../components/TutorApplicationBanner';
import { SchoolAnalytics } from '../../components/dashboard/RoleAnalytics';
import DashboardShell from '../../components/dashboard/DashboardShell';
import useTabParam from '../../components/dashboard/useTabParam';
import {
  SectionTitle, Panel, Empty, Loading, Status, StatusText, Figures, Facts, Note, FilterTabs, Chip, Toggle, Modal,
  eyebrow, input, label, btn, btnOutline, btnSm, btnSmOutline, link, linkDanger, box,
} from '../../components/dashboard/ui';

// ─── Constants ───────────────────────────────────────────────────────────────

const NIGERIAN_STATES = [
  'Abia','Adamawa','Akwa Ibom','Anambra','Bauchi','Bayelsa','Benue','Borno',
  'Cross River','Delta','Ebonyi','Edo','Ekiti','Enugu','FCT','Gombe','Imo',
  'Jigawa','Kaduna','Kano','Katsina','Kebbi','Kogi','Kwara','Lagos',
  'Nasarawa','Niger','Ogun','Ondo','Osun','Oyo','Plateau','Rivers',
  'Sokoto','Taraba','Yobe','Zamfara',
];

const CURRICULUM_OPTIONS = ['WAEC', 'NECO', 'IGCSE', 'IB', 'Cambridge'];

const FACILITIES_OPTIONS = [
  'Library', 'Science Lab', 'Sports Field', 'ICT Lab', 'Swimming Pool',
  'Boarding House', 'Music Room', 'Art Studio', 'Medical Center', 'Bus Service',
];

const ACHIEVEMENT_CATEGORIES = ['Academic Excellence', 'Sports', 'Arts', 'Industry Recognition', 'Rankings'];

const TABS = [
  { id: 'overview',     label: 'Overview',        icon: LayoutDashboard },
  { id: 'school',       label: 'My school',       icon: School          },
  { id: 'edit',         label: 'Edit listing',    icon: Edit3           },
  { id: 'achievements', label: 'Achievements',    icon: Trophy          },
  { id: 'reports',      label: 'Exam results',    icon: BookOpen        },
  { id: 'gallery',      label: 'Gallery',         icon: Image           },
  { id: 'videos',       label: 'Videos',          icon: Video           },
  { id: 'analytics',    label: 'Analytics',       icon: BarChart2       },
  { id: 'visits',       label: 'Visit requests',  icon: CalendarCheck   },
  { id: 'admission',    label: 'Admission',       icon: ClipboardList   },
  { id: 'reviews',      label: 'Reviews',         icon: Star            },
  { id: 'settings',     label: 'Settings',        icon: Settings        },
];

const JAMB_SUBJECTS = ['Use of English', 'Mathematics', 'Physics', 'Chemistry', 'Biology',
  'Economics', 'Government', 'Literature', 'History', 'Geography',
  'Commerce', 'Accounting', 'Agricultural Science', 'CRS / IRS', 'Further Maths'];

const WAEC_GRADES = ['A1', 'B2', 'B3', 'C4', 'C5', 'C6', 'D7', 'E8', 'F9'];

const WAEC_SUBJECTS = ['English Language', 'Mathematics', 'Physics', 'Chemistry', 'Biology',
  'Economics', 'Government', 'Literature in English', 'History', 'Geography',
  'Commerce', 'Financial Accounting', 'Agricultural Science', 'CRS', 'IRS',
  'Further Mathematics', 'Technical Drawing', 'Food & Nutrition', 'Visual Art'];

const LISTING_STATUS = {
  approved: { tone: 'success', label: 'Live' },
  pending: { tone: 'warning', label: 'Being reviewed' },
  rejected: { tone: 'critical', label: 'Not approved' },
};
const ListingStatus = ({ status }) => {
  const s = LISTING_STATUS[status] || { tone: 'neutral', label: status };
  return <Status tone={s.tone}>{s.label}</Status>;
};

const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '');
const fmtDate = (d, opts = { day: 'numeric', month: 'short', year: 'numeric' }) => (d ? new Date(d).toLocaleDateString('en-GB', opts) : '');

function Field({ id, text, hint, children }) {
  return (
    <div>
      <label htmlFor={id} className={label}>{text}</label>
      {children}
      {hint && <p className="mt-1 text-[12.5px] text-gray-600">{hint}</p>}
    </div>
  );
}

function NoSchoolYet() {
  return (
    <Empty title="You haven’t listed a school yet."
      action={<Link to="/list-your-school" className={btn}><Plus size={15} aria-hidden="true" /> List your school</Link>}>
      Parents across Nigeria use this site to compare schools. Add yours and this dashboard fills up with your views, visit requests and admissions.
    </Empty>
  );
}

const Thumb = ({ r }) => r.photo
  ? <img src={r.photo} alt="" className="w-12 h-14 object-cover border border-gray-900/10 shrink-0" />
  : <div className="w-12 h-14 bg-paper-deep shrink-0" aria-hidden="true" />;

const Stars = ({ n, size = 13 }) => (
  <span className="inline-flex gap-px" role="img" aria-label={`${Math.round(n)} out of 5 stars`}>
    {[1, 2, 3, 4, 5].map((s) => <Star key={s} size={size} aria-hidden="true" className={s <= Math.round(n || 0) ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300 fill-gray-300'} />)}
  </span>
);

// ─── Overview Tab ─────────────────────────────────────────────────────────────

function OverviewTab({ school, setActiveTab }) {
  const achievements = school?.achievements || [];
  if (!school) return <NoSchoolYet />;

  const todo = [
    !school.description && { label: 'Write a short description', note: 'Parents read this first.', tab: 'edit' },
    !(school.images?.length) && { label: 'Add photos of your campus', note: 'Listings with photos get far more enquiries.', tab: 'gallery' },
    !school.fees?.tuition && { label: 'Add your fees', note: 'Parents filter by budget.', tab: 'edit' },
    !achievements.length && { label: 'Add an achievement', note: 'Awards, rankings, results.', tab: 'achievements' },
  ].filter(Boolean);

  return (
    <div className="space-y-10">
      {school.status === 'pending' && (
        <Note from="Being reviewed">Our team is checking {school.name}. It usually goes live within 24 to 48 hours, and we’ll email you when it does.</Note>
      )}
      {school.status === 'rejected' && (
        <Note from="Not approved yet">Please check your listing details, update anything that’s missing or wrong, and save. Our team will look again.</Note>
      )}

      <Figures items={[
        { label: 'Times your page was viewed', value: (school.profileViews || 0).toLocaleString() },
        { label: 'Parent enquiries', value: (school.enquiryCount || 0).toLocaleString() },
        { label: 'Achievements listed', value: achievements.length, onClick: () => setActiveTab('achievements') },
      ]} />
      <button type="button" onClick={() => setActiveTab('analytics')} className={link}>See how these change over time <ArrowRight size={13} aria-hidden="true" /></button>

      <div className="grid lg:grid-cols-2 gap-8 items-start">
        {todo.length > 0 && (
          <section>
            <h2 className={eyebrow}>Make your listing stronger</h2>
            <ul className="mt-3 border-t border-gray-900">
              {todo.map(({ label: l, note, tab }) => (
                <li key={l} className="border-b border-gray-900/15">
                  <button type="button" onClick={() => setActiveTab(tab)} className="group flex items-start gap-3 w-full py-3 text-left">
                    <span className="flex-1">
                      <span className="block text-[14px] font-semibold text-gray-900 group-hover:text-green-700">{l}</span>
                      <span className="block text-[13px] text-gray-600">{note}</span>
                    </span>
                    <ArrowRight size={14} className="mt-1 opacity-40 group-hover:opacity-100" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
        <section>
          <h2 className={eyebrow}>Shortcuts</h2>
          <ul className="mt-3 border-t border-gray-900">
            {[
              ['Visit requests from parents', 'visits'],
              ['Admission forms and settings', 'admission'],
              ['Edit your listing', 'edit'],
              ['Upload photos', 'gallery'],
            ].map(([l, tab]) => (
              <li key={tab} className="border-b border-gray-900/15">
                <button type="button" onClick={() => setActiveTab(tab)} className="group w-full flex items-center gap-3 min-h-12 py-2 text-left text-[14px] text-gray-900 hover:text-green-700">
                  <span className="flex-1">{l}</span>
                  <ArrowRight size={14} className="opacity-40 group-hover:opacity-100" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

// ─── My School Tab ────────────────────────────────────────────────────────────

function MySchoolTab({ school, setActiveTab }) {
  if (!school) return <NoSchoolYet />;
  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <p className="text-[13px] text-gray-600">{[cap(school.type), cap(school.level)].filter(Boolean).join(' · ')}</p>
        <h2 className="mt-1 font-display text-[2rem] leading-tight text-gray-900">{school.name}</h2>
        <div className="mt-2"><ListingStatus status={school.status} /></div>
      </div>
      <Panel title="What parents see">
        <Facts rows={[
          ['Location', [school.city, school.state].filter(Boolean).join(', ') || 'Not set'],
          school.contact?.phone && ['Phone', school.contact.phone],
          school.contact?.email && ['Email', school.contact.email],
          school.fees?.tuition && ['Tuition', `₦${Number(school.fees.tuition).toLocaleString()} a year`],
          school.curriculum?.length > 0 && ['Curriculum', school.curriculum.join(', ')],
        ]} />
        {school.description && <p className="mt-4 text-[14px] leading-relaxed text-gray-800 line-clamp-4">{school.description}</p>}
      </Panel>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <button type="button" onClick={() => setActiveTab('edit')} className={btn}>Edit listing</button>
        {school.status === 'approved' && school.slug && (
          <Link to={`/schools/${school.slug}`} target="_blank" className={link}>Open your public page <ExternalLink size={13} aria-hidden="true" /></Link>
        )}
      </div>
    </div>
  );
}

// ─── Edit Listing Tab ─────────────────────────────────────────────────────────

function EditListingTab({ school, onSaved }) {
  const [form, setForm] = useState({
    name: school?.name || '',
    type: school?.type || 'private',
    level: school?.level || 'secondary',
    state: school?.state || '',
    lga: school?.lga || '',
    city: school?.city || '',
    address: school?.address || '',
    curriculum: school?.curriculum || [],
    fees: { tuition: school?.fees?.tuition || '', boarding: school?.fees?.boarding || '' },
    description: school?.description || '',
    contact: { phone: school?.contact?.phone || '', email: school?.contact?.email || '', website: school?.contact?.website || '' },
    facilities: school?.facilities || [],
  });
  const [saving, setSaving] = useState(false);

  const toggle = (key, val) =>
    setForm((f) => ({ ...f, [key]: f[key].includes(val) ? f[key].filter((x) => x !== val) : [...f[key], val] }));

  const handleSave = async (e) => {
    e?.preventDefault();
    if (!school?._id) { toast.error('We couldn’t find your school.'); return; }
    setSaving(true);
    try {
      await api.put(`/schools/${school._id}`, form);
      toast.success('Listing saved');
      if (onSaved) onSaved(form);
    } catch (err) {
      toast.error(err.response?.data?.message || 'We couldn’t save your changes.');
    } finally {
      setSaving(false);
    }
  };

  if (!school) return <NoSchoolYet />;

  return (
    <form onSubmit={handleSave} className="space-y-6 max-w-3xl">
      <Panel title="The basics">
        <div className="space-y-4">
          <Field id="e-name" text="School name"><input id="e-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={input} /></Field>
          <div className="grid grid-cols-2 gap-4">
            <Field id="e-type" text="Type">
              <select id="e-type" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className={input}>
                <option value="private">Private</option>
                <option value="public">Public</option>
                <option value="federal">Federal</option>
              </select>
            </Field>
            <Field id="e-level" text="Level">
              <select id="e-level" value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })} className={input}>
                <option value="secondary">Secondary</option>
                <option value="primary">Primary</option>
                <option value="both">Primary and secondary</option>
              </select>
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Field id="e-state" text="State">
              <select id="e-state" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value, lga: '' })} className={input}>
                <option value="">Choose…</option>
                {NIGERIAN_STATES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </Field>
            <Field id="e-lga" text="Local government area">
              <select id="e-lga" value={form.lga} onChange={(e) => setForm({ ...form, lga: e.target.value })} className={input} disabled={!form.state}>
                <option value="">{form.state ? 'Choose…' : 'Choose a state first'}</option>
                {(LGA_DATA[form.state] || []).map((lga) => <option key={lga}>{lga}</option>)}
              </select>
            </Field>
          </div>
          <Field id="e-city" text="Town or area"><input id="e-city" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className={input} placeholder="Lagos Island" /></Field>
          <Field id="e-address" text="Street address"><input id="e-address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className={input} /></Field>
        </div>
      </Panel>

      <Panel title="Curriculum">
        <div className="flex flex-wrap gap-2">
          {CURRICULUM_OPTIONS.map((c) => <Chip key={c} on={form.curriculum.includes(c)} onClick={() => toggle('curriculum', c)}>{c}</Chip>)}
        </div>
      </Panel>

      <Panel title="Fees">
        <div className="grid sm:grid-cols-2 gap-4">
          <Field id="e-tuition" text="Tuition per year (₦)">
            <input id="e-tuition" type="number" value={form.fees.tuition} onChange={(e) => setForm({ ...form, fees: { ...form.fees, tuition: e.target.value } })} className={input} placeholder="500000" />
          </Field>
          <Field id="e-boarding" text="Boarding per year (₦)" hint="Leave empty for a day school.">
            <input id="e-boarding" type="number" value={form.fees.boarding} onChange={(e) => setForm({ ...form, fees: { ...form.fees, boarding: e.target.value } })} className={input} />
          </Field>
        </div>
      </Panel>

      <Panel title="About the school and how to reach you">
        <div className="space-y-4">
          <Field id="e-desc" text="Description" hint={`${form.description.length} of 500 characters. History, ethos, what your students go on to do.`}>
            <textarea id="e-desc" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={`${input} resize-none`} rows={5} />
          </Field>
          <div className="grid sm:grid-cols-2 gap-4">
            <Field id="e-phone" text="Phone"><input id="e-phone" value={form.contact.phone} onChange={(e) => setForm({ ...form, contact: { ...form.contact, phone: e.target.value } })} className={input} placeholder="+234 800 000 0000" /></Field>
            <Field id="e-email" text="Email"><input id="e-email" type="email" value={form.contact.email} onChange={(e) => setForm({ ...form, contact: { ...form.contact, email: e.target.value } })} className={input} placeholder="info@school.edu.ng" /></Field>
          </div>
          <Field id="e-web" text="Website"><input id="e-web" value={form.contact.website} onChange={(e) => setForm({ ...form, contact: { ...form.contact, website: e.target.value } })} className={input} placeholder="https://yourschool.edu.ng" /></Field>
        </div>
      </Panel>

      <Panel title="Facilities">
        <div className="flex flex-wrap gap-2">
          {FACILITIES_OPTIONS.map((fac) => <Chip key={fac} on={form.facilities.includes(fac)} onClick={() => toggle('facilities', fac)}>{fac}</Chip>)}
        </div>
      </Panel>

      <div className="sticky bottom-20 lg:bottom-4 z-20">
        <button type="submit" disabled={saving} className={`${btn} shadow-lg`}>{saving ? 'Saving…' : 'Save listing'}</button>
      </div>
    </form>
  );
}

// ─── Achievements Tab ─────────────────────────────────────────────────────────

function AchievementsTab({ school }) {
  const [achievements, setAchievements] = useState(school?.achievements || []);
  const [form, setForm] = useState({ title: '', category: 'Academic Excellence', year: '', description: '' });
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const persistAchievements = async (updated) => {
    if (!school?._id) { toast.error('We couldn’t find your school.'); return; }
    setSaving(true);
    try {
      await api.put(`/schools/${school._id}`, { achievements: updated });
      toast.success('Saved');
    } catch (err) {
      toast.error(err.response?.data?.message || 'We couldn’t save that.');
    } finally {
      setSaving(false);
    }
  };

  const handleAdd = async (e) => {
    e?.preventDefault();
    if (!form.title.trim() || !form.year.trim()) {
      toast.error('Add a title and the year.');
      return;
    }
    const updated = [{ ...form, id: Date.now().toString() }, ...achievements];
    setAchievements(updated);
    setForm({ title: '', category: 'Academic Excellence', year: '', description: '' });
    setShowForm(false);
    await persistAchievements(updated);
  };

  const handleDelete = async (id) => {
    const updated = achievements.filter((a) => a.id !== id);
    setAchievements(updated);
    await persistAchievements(updated);
  };

  if (!school) return <NoSchoolYet />;

  return (
    <div className="space-y-6 max-w-3xl">
      <SectionTitle note="Awards, rankings and recognition. These show on your public page."
        action={!showForm && <button type="button" onClick={() => setShowForm(true)} className={btnSm}><Plus size={14} aria-hidden="true" /> Add one</button>}>
        {achievements.length} listed
      </SectionTitle>

      {showForm && (
        <Panel title="New achievement">
          <form onSubmit={handleAdd} className="space-y-4">
            <Field id="a-title" text="What was it?"><input id="a-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={input} placeholder="Best WAEC results in Lagos State" /></Field>
            <div className="grid grid-cols-2 gap-4">
              <Field id="a-cat" text="Kind">
                <select id="a-cat" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={input}>
                  {ACHIEVEMENT_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                </select>
              </Field>
              <Field id="a-year" text="Year"><input id="a-year" value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} className={input} placeholder="2024" maxLength={4} inputMode="numeric" /></Field>
            </div>
            <Field id="a-desc" text="A line about it (optional)"><textarea id="a-desc" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={`${input} resize-none`} rows={2} /></Field>
            <div className="flex items-center gap-5">
              <button type="submit" disabled={saving} className={btn}>{saving ? 'Saving…' : 'Add achievement'}</button>
              <button type="button" onClick={() => setShowForm(false)} className={link}>Cancel</button>
            </div>
          </form>
        </Panel>
      )}

      {achievements.length === 0 ? (
        !showForm && <Empty title="No achievements yet.">Prizes, competition wins, rankings and strong exam years all count.</Empty>
      ) : (
        <ul className={box}>
          {achievements.map((ach) => (
            <li key={ach.id} className="flex items-start gap-4 px-5 py-4 border-b border-gray-900/10 last:border-0">
              <span className="font-display text-[1.4rem] leading-none text-gray-500 w-14 shrink-0 tabular-nums pt-0.5">{ach.year}</span>
              <div className="flex-1 min-w-0">
                <p className="text-[15px] font-semibold text-gray-900">{ach.title}</p>
                <p className="text-[13px] text-gray-600">{ach.category}</p>
                {ach.description && <p className="mt-1 text-[13.5px] text-gray-700">{ach.description}</p>}
              </div>
              <button type="button" onClick={() => handleDelete(ach.id)} disabled={saving} className={linkDanger}>Remove</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ─── Exam Results Tab ─────────────────────────────────────────────────────────

const BLANK_JAMB = {
  studentName: '', photo: '', year: new Date().getFullYear().toString(),
  subjects: [
    { subject: 'Use of English',  score: '' },
    { subject: 'Mathematics',     score: '' },
    { subject: '',                score: '' },
    { subject: '',                score: '' },
  ],
};

const BLANK_WAEC = {
  studentName: '', photo: '', year: new Date().getFullYear().toString(),
  grades: [
    { subject: 'English Language', grade: 'A1' },
    { subject: 'Mathematics',      grade: 'A1' },
    { subject: '',                 grade: 'A1' },
  ],
};

function PhotoPicker({ id, photo, onUrl, onFile, uploading }) {
  const ref = useRef(null);
  return (
    <div className="flex items-start gap-3">
      <div className="w-16 h-20 border border-dashed border-gray-900/25 bg-paper overflow-hidden shrink-0" aria-hidden="true">
        {photo && <img src={photo} alt="" className="w-full h-full object-cover" />}
      </div>
      <div className="flex-1 space-y-2">
        <input ref={ref} type="file" accept="image/*" className="hidden" onChange={(e) => onFile(e.target.files[0])} aria-label="Upload a photo" />
        <button type="button" onClick={() => ref.current?.click()} disabled={uploading} className={btnSmOutline}>
          {uploading ? 'Uploading…' : 'Upload a photo'}
        </button>
        <input id={id} value={photo} onChange={(e) => onUrl(e.target.value)} className={input} placeholder="or paste a link to one" aria-label="Photo link" />
      </div>
    </div>
  );
}

function ExamResultsTab({ school }) {
  const [subTab, setSubTab] = useState('jamb');
  const [jambReports, setJambReports] = useState(school?.jambReports || []);
  const [jambForm, setJambForm] = useState(BLANK_JAMB);
  const [showJambForm, setShowJambForm] = useState(false);
  const [savingJamb, setSavingJamb] = useState(false);
  const [uploadingJamb, setUploadingJamb] = useState(false);
  const [waecReports, setWaecReports] = useState(school?.waecReports || []);
  const [waecForm, setWaecForm] = useState(BLANK_WAEC);
  const [showWaecForm, setShowWaecForm] = useState(false);
  const [savingWaec, setSavingWaec] = useState(false);
  const [uploadingWaec, setUploadingWaec] = useState(false);

  const uploadPhoto = async (file, onSuccess, setUploading) => {
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) { toast.error('That photo is over 10 MB.'); return; }
    setUploading(true);
    try {
      const form = new FormData();
      form.append('image', file);
      const { data } = await api.post('/schools/upload-image', form, { headers: { 'Content-Type': 'multipart/form-data' } });
      onSuccess(data.imageUrl);
      toast.success('Photo uploaded');
    } catch (err) {
      toast.error(err.response?.data?.message || 'That upload didn’t work.');
    } finally {
      setUploading(false);
    }
  };

  const persistJamb = async (updated) => {
    if (!school?._id) return;
    setSavingJamb(true);
    try {
      await api.put(`/schools/${school._id}`, { jambReports: updated });
      toast.success('JAMB results saved');
    } catch { toast.error('We couldn’t save that.'); }
    finally { setSavingJamb(false); }
  };

  const persistWaec = async (updated) => {
    if (!school?._id) return;
    setSavingWaec(true);
    try {
      await api.put(`/schools/${school._id}`, { waecReports: updated });
      toast.success('WAEC results saved');
    } catch { toast.error('We couldn’t save that.'); }
    finally { setSavingWaec(false); }
  };

  const addJambReport = async (e) => {
    e?.preventDefault();
    if (!jambForm.studentName.trim()) { toast.error('Add the student’s name.'); return; }
    const total = jambForm.subjects.reduce((s, x) => s + (Number(x.score) || 0), 0);
    const entry = { ...jambForm, id: Date.now().toString(), total,
      subjects: jambForm.subjects.filter((s) => s.subject.trim()).map((s) => ({ subject: s.subject, score: Number(s.score) || 0 })) };
    const updated = [...jambReports, entry];
    setJambReports(updated);
    setJambForm(BLANK_JAMB);
    setShowJambForm(false);
    await persistJamb(updated);
  };

  const deleteJamb = async (id) => {
    const updated = jambReports.filter((r) => r.id !== id);
    setJambReports(updated);
    await persistJamb(updated);
  };

  const addWaecReport = async (e) => {
    e?.preventDefault();
    if (!waecForm.studentName.trim()) { toast.error('Add the student’s name.'); return; }
    const entry = { ...waecForm, id: Date.now().toString(), grades: waecForm.grades.filter((g) => g.subject.trim()) };
    const updated = [...waecReports, entry];
    setWaecReports(updated);
    setWaecForm(BLANK_WAEC);
    setShowWaecForm(false);
    await persistWaec(updated);
  };

  const deleteWaec = async (id) => {
    const updated = waecReports.filter((r) => r.id !== id);
    setWaecReports(updated);
    await persistWaec(updated);
  };

  const jambTotal = (form) => form.subjects.reduce((s, x) => s + (Number(x.score) || 0), 0);

  if (!school) return <NoSchoolYet />;

  return (
    <div className="space-y-6 max-w-3xl">
      <p className="text-[15px] text-gray-700 max-w-[60ch]">Show off up to five top students for each exam. They appear as cards on your school page.</p>
      <FilterTabs value={subTab} onChange={setSubTab} label="Exam" options={[['jamb', 'JAMB', jambReports.length], ['waec', 'WAEC', waecReports.length]]} />

      {subTab === 'jamb' && (
        <div className="space-y-5">
          {showJambForm ? (
            <Panel title="Add a JAMB result">
              <form onSubmit={addJambReport} className="space-y-5">
                <div className="grid sm:grid-cols-2 gap-4">
                  <Field id="j-name" text="Student’s name"><input id="j-name" value={jambForm.studentName} onChange={(e) => setJambForm({ ...jambForm, studentName: e.target.value })} className={input} /></Field>
                  <Field id="j-year" text="Year"><input id="j-year" value={jambForm.year} onChange={(e) => setJambForm({ ...jambForm, year: e.target.value })} className={input} maxLength={4} inputMode="numeric" /></Field>
                </div>
                <div>
                  <p className={label}>Photo</p>
                  <PhotoPicker id="j-photo" photo={jambForm.photo} uploading={uploadingJamb}
                    onUrl={(v) => setJambForm({ ...jambForm, photo: v })}
                    onFile={(f) => uploadPhoto(f, (url) => setJambForm((p) => ({ ...p, photo: url })), setUploadingJamb)} />
                </div>
                <fieldset>
                  <legend className={`${label} flex w-full justify-between`}>
                    <span>Four subjects and scores</span>
                    <span className="tabular-nums">Total {jambTotal(jambForm)} / 400</span>
                  </legend>
                  <div className="space-y-2">
                    {jambForm.subjects.map((s, i) => (
                      <div key={i} className="flex gap-2">
                        <select value={s.subject} aria-label={`Subject ${i + 1}`}
                          onChange={(e) => { const ss = [...jambForm.subjects]; ss[i] = { ...ss[i], subject: e.target.value }; setJambForm({ ...jambForm, subjects: ss }); }}
                          className={`${input} flex-1`}>
                          <option value="">Choose a subject…</option>
                          {JAMB_SUBJECTS.map((sub) => <option key={sub}>{sub}</option>)}
                        </select>
                        <input type="number" min="0" max="100" value={s.score} aria-label={`Score for subject ${i + 1}`}
                          onChange={(e) => { const ss = [...jambForm.subjects]; ss[i] = { ...ss[i], score: e.target.value }; setJambForm({ ...jambForm, subjects: ss }); }}
                          className={`${input} w-24 text-center`} placeholder="/100" />
                      </div>
                    ))}
                  </div>
                </fieldset>
                <div className="flex items-center gap-5">
                  <button type="submit" disabled={savingJamb} className={btn}>{savingJamb ? 'Saving…' : 'Save result'}</button>
                  <button type="button" onClick={() => { setShowJambForm(false); setJambForm(BLANK_JAMB); }} className={link}>Cancel</button>
                </div>
              </form>
            </Panel>
          ) : jambReports.length < 5 && (
            <button type="button" onClick={() => setShowJambForm(true)} className={btnSm}><Plus size={14} aria-hidden="true" /> Add a JAMB result</button>
          )}

          {jambReports.length === 0 ? (
            !showJambForm && <Empty title="No JAMB results yet.">Add your highest scorers from recent years.</Empty>
          ) : (
            <ul className={box}>
              {jambReports.map((r) => (
                <li key={r.id} className="flex items-center gap-4 px-5 py-4 border-b border-gray-900/10 last:border-0">
                  <Thumb r={r} />
                  <div className="flex-1 min-w-0">
                    <p className="text-[15px] font-semibold text-gray-900">{r.studentName}</p>
                    <p className="text-[13px] text-gray-600">{r.year} · {r.subjects?.map((s) => `${s.subject} ${s.score}`).join(', ')}</p>
                  </div>
                  <span className="font-display text-[1.8rem] leading-none text-gray-900 tabular-nums">{r.total}</span>
                  <button type="button" onClick={() => deleteJamb(r.id)} className={linkDanger}>Remove</button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {subTab === 'waec' && (
        <div className="space-y-5">
          {showWaecForm ? (
            <Panel title="Add a WAEC result">
              <form onSubmit={addWaecReport} className="space-y-5">
                <div className="grid sm:grid-cols-2 gap-4">
                  <Field id="w-name" text="Student’s name"><input id="w-name" value={waecForm.studentName} onChange={(e) => setWaecForm({ ...waecForm, studentName: e.target.value })} className={input} /></Field>
                  <Field id="w-year" text="Year"><input id="w-year" value={waecForm.year} onChange={(e) => setWaecForm({ ...waecForm, year: e.target.value })} className={input} maxLength={4} inputMode="numeric" /></Field>
                </div>
                <div>
                  <p className={label}>Photo</p>
                  <PhotoPicker id="w-photo" photo={waecForm.photo} uploading={uploadingWaec}
                    onUrl={(v) => setWaecForm({ ...waecForm, photo: v })}
                    onFile={(f) => uploadPhoto(f, (url) => setWaecForm((p) => ({ ...p, photo: url })), setUploadingWaec)} />
                </div>
                <fieldset>
                  <legend className={label}>Subjects and grades</legend>
                  <div className="space-y-2">
                    {waecForm.grades.map((g, i) => (
                      <div key={i} className="flex gap-2 items-center">
                        <select value={g.subject} aria-label={`Subject ${i + 1}`}
                          onChange={(e) => { const gs = [...waecForm.grades]; gs[i] = { ...gs[i], subject: e.target.value }; setWaecForm({ ...waecForm, grades: gs }); }}
                          className={`${input} flex-1`}>
                          <option value="">Choose a subject…</option>
                          {WAEC_SUBJECTS.map((sub) => <option key={sub}>{sub}</option>)}
                        </select>
                        <select value={g.grade} aria-label={`Grade for subject ${i + 1}`}
                          onChange={(e) => { const gs = [...waecForm.grades]; gs[i] = { ...gs[i], grade: e.target.value }; setWaecForm({ ...waecForm, grades: gs }); }}
                          className={`${input} w-24`}>
                          {WAEC_GRADES.map((gr) => <option key={gr}>{gr}</option>)}
                        </select>
                        {waecForm.grades.length > 1 && (
                          <button type="button" aria-label="Remove this subject"
                            onClick={() => setWaecForm({ ...waecForm, grades: waecForm.grades.filter((_, j) => j !== i) })}
                            className="w-10 h-10 flex items-center justify-center text-gray-500 hover:text-red-700 shrink-0 text-[20px]">×</button>
                        )}
                      </div>
                    ))}
                  </div>
                  <button type="button" onClick={() => setWaecForm({ ...waecForm, grades: [...waecForm.grades, { subject: '', grade: 'A1' }] })} className={`${link} mt-2`}>
                    <Plus size={13} aria-hidden="true" /> Another subject
                  </button>
                </fieldset>
                <div className="flex items-center gap-5">
                  <button type="submit" disabled={savingWaec} className={btn}>{savingWaec ? 'Saving…' : 'Save result'}</button>
                  <button type="button" onClick={() => { setShowWaecForm(false); setWaecForm(BLANK_WAEC); }} className={link}>Cancel</button>
                </div>
              </form>
            </Panel>
          ) : waecReports.length < 5 && (
            <button type="button" onClick={() => setShowWaecForm(true)} className={btnSm}><Plus size={14} aria-hidden="true" /> Add a WAEC result</button>
          )}

          {waecReports.length === 0 ? (
            !showWaecForm && <Empty title="No WAEC results yet.">Add students with standout grades.</Empty>
          ) : (
            <ul className={box}>
              {waecReports.map((r) => (
                <li key={r.id} className="flex items-start gap-4 px-5 py-4 border-b border-gray-900/10 last:border-0">
                  <Thumb r={r} />
                  <div className="flex-1 min-w-0">
                    <p className="text-[15px] font-semibold text-gray-900">{r.studentName}</p>
                    <p className="text-[13px] text-gray-600">{r.year} · {r.grades?.length} subjects</p>
                    <p className="mt-1 text-[13px] text-gray-800">{r.grades?.map((g) => `${g.subject} ${g.grade}`).join(', ')}</p>
                  </div>
                  <button type="button" onClick={() => deleteWaec(r.id)} className={linkDanger}>Remove</button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Gallery Tab ──────────────────────────────────────────────────────────────

function GalleryTab({ school }) {
  const [images, setImages] = useState(school?.images || []);
  const [urlInput, setUrlInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);

  const persistImages = async (updated) => {
    if (!school?._id) { toast.error('We couldn’t find your school.'); return; }
    setSaving(true);
    try {
      await api.put(`/schools/${school._id}`, { images: updated });
    } catch (err) {
      toast.error(err.response?.data?.message || 'We couldn’t save your gallery.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddUrl = async (e) => {
    e?.preventDefault();
    const trimmed = urlInput.trim();
    if (!trimmed) { toast.error('Paste a link to the photo first.'); return; }
    if (images.includes(trimmed)) { toast.error('That photo is already in your gallery.'); return; }
    const updated = [...images, trimmed];
    setImages(updated);
    setUrlInput('');
    await persistImages(updated);
    toast.success('Photo added');
  };

  const handleFileUpload = async (file) => {
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) { toast.error('That photo is over 10 MB.'); return; }
    setUploading(true);
    try {
      const form = new FormData();
      form.append('image', file);
      const { data } = await api.post(`/schools/${school._id}/gallery/upload`, form, { headers: { 'Content-Type': 'multipart/form-data' } });
      setImages(data.images);
      toast.success('Photo uploaded');
    } catch (err) {
      toast.error(err.response?.data?.message || 'That upload didn’t work.');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (url) => {
    const updated = images.filter((img) => img !== url);
    setImages(updated);
    try {
      await api.delete(`/schools/${school._id}/gallery`, { data: { imageUrl: url } });
    } catch {
      await persistImages(updated);
    }
  };

  if (!school) return <NoSchoolYet />;

  return (
    <div className="space-y-8">
      <div className="grid md:grid-cols-[auto_minmax(0,1fr)] gap-x-8 gap-y-4 items-end max-w-4xl">
        <div>
          <button type="button" onClick={() => fileInputRef.current?.click()} disabled={uploading || !school?._id} className={btn}>
            {uploading ? 'Uploading…' : 'Upload a photo'}
          </button>
          <input ref={fileInputRef} type="file" className="hidden" accept="image/*" aria-label="Upload a photo"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFileUpload(f); e.target.value = ''; }} />
          <p className="mt-1.5 text-[12.5px] text-gray-600">JPG, PNG or WEBP, up to 10 MB.</p>
        </div>
        <form onSubmit={handleAddUrl}>
          <label htmlFor="g-url" className={label}>Or add one from a link</label>
          <div className="flex gap-2">
            <input id="g-url" value={urlInput} onChange={(e) => setUrlInput(e.target.value)} className={`${input} flex-1`} placeholder="https://…" />
            <button type="submit" disabled={saving} className={btnOutline}>Add</button>
          </div>
        </form>
      </div>

      <section>
        <SectionTitle note={saving ? 'Saving…' : undefined}>{images.length} {images.length === 1 ? 'photo' : 'photos'}</SectionTitle>
        {images.length === 0 ? (
          <Empty title="No photos yet.">Classrooms, labs, sports and assembly. Real photos of real days help parents picture their child there.</Empty>
        ) : (
          <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {images.map((url, i) => (
              <li key={url}>
                <div className="bg-paper-deep aspect-[4/3] overflow-hidden">
                  <img src={url} alt={`School photo ${i + 1}`} className="w-full h-full object-cover" onError={(e) => { e.target.style.display = 'none'; }} />
                </div>
                <button type="button" onClick={() => handleDelete(url)} disabled={saving} className={`${linkDanger} mt-1.5`}>Remove</button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

// ─── Video Tab ────────────────────────────────────────────────────────────────

const getYoutubeId = (url) => url.match(/(?:youtube\.com\/(?:[^/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?/\s]{11})/)?.[1];
const getThumb = (url) => { const id = getYoutubeId(url); return id ? `https://img.youtube.com/vi/${id}/mqdefault.jpg` : null; };

function VideoThumb({ url }) {
  const thumb = getThumb(url);
  return (
    <div className="relative bg-gray-950 aspect-video overflow-hidden">
      {thumb && <img src={thumb} alt="" className="w-full h-full object-cover" />}
      <span className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
        <span className="w-11 h-11 rounded-full bg-yellow-400 flex items-center justify-center">
          <span className="ml-0.5 w-0 h-0 border-y-[7px] border-y-transparent border-l-[11px] border-l-gray-900" />
        </span>
      </span>
    </div>
  );
}

function VideoTab({ school }) {
  const [campusStory, setCampusStory] = useState(school?.campusStory || '');
  const [campusStoryInput, setCampusStoryInput] = useState(school?.campusStory || '');
  const [savingStory, setSavingStory] = useState(false);
  const [videos, setVideos] = useState(school?.videos || []);
  const [urlInput, setUrlInput] = useState('');
  const [saving, setSaving] = useState(false);

  const saveCampusStory = async (e) => {
    e?.preventDefault();
    if (!school?._id) return;
    setSavingStory(true);
    try {
      await api.put(`/schools/${school._id}`, { campusStory: campusStoryInput.trim() });
      setCampusStory(campusStoryInput.trim());
      toast.success('Campus story saved');
    } catch (err) {
      toast.error(err.response?.data?.message || 'We couldn’t save it.');
    } finally {
      setSavingStory(false);
    }
  };

  const removeCampusStory = async () => {
    if (!school?._id) return;
    setSavingStory(true);
    try {
      await api.put(`/schools/${school._id}`, { campusStory: '' });
      setCampusStory('');
      setCampusStoryInput('');
      toast.success('Campus story removed');
    } catch {
      toast.error('We couldn’t remove it.');
    } finally {
      setSavingStory(false);
    }
  };

  const persistVideos = async (updated) => {
    if (!school?._id) { toast.error('We couldn’t find your school.'); return; }
    setSaving(true);
    try {
      await api.put(`/schools/${school._id}`, { videos: updated });
    } catch (err) {
      toast.error(err.response?.data?.message || 'We couldn’t save your videos.');
    } finally {
      setSaving(false);
    }
  };

  const handleAdd = async (e) => {
    e?.preventDefault();
    const trimmed = urlInput.trim();
    if (!trimmed) { toast.error('Paste a YouTube link first.'); return; }
    if (videos.includes(trimmed)) { toast.error('That video is already added.'); return; }
    const updated = [...videos, trimmed];
    setVideos(updated);
    setUrlInput('');
    await persistVideos(updated);
    toast.success('Video added');
  };

  const handleDelete = async (url) => {
    const updated = videos.filter((v) => v !== url);
    setVideos(updated);
    await persistVideos(updated);
    toast.success('Video removed');
  };

  if (!school) return <NoSchoolYet />;

  return (
    <div className="space-y-12 max-w-4xl">
      <section>
        <SectionTitle note="One featured video behind the “Campus story” button at the top of your page. A short tour or a welcome from the principal works well.">Campus story</SectionTitle>
        <div className="grid sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] gap-6 items-start">
          {campusStory ? (
            <div>
              <VideoThumb url={campusStory} />
              <button type="button" onClick={removeCampusStory} disabled={savingStory} className={`${linkDanger} mt-2`}>Remove</button>
            </div>
          ) : (
            <div className="aspect-video bg-paper-deep flex items-center justify-center text-[13px] text-gray-600">No video yet</div>
          )}
          <form onSubmit={saveCampusStory}>
            <label htmlFor="v-story" className={label}>YouTube link</label>
            <div className="flex gap-2">
              <input id="v-story" value={campusStoryInput} onChange={(e) => setCampusStoryInput(e.target.value)} className={`${input} flex-1`} placeholder="https://www.youtube.com/watch?v=…" />
              <button type="submit" disabled={savingStory || !campusStoryInput.trim()} className={btn}>{savingStory ? 'Saving…' : 'Save'}</button>
            </div>
          </form>
        </div>
      </section>

      <section>
        <SectionTitle note={`${videos.length} ${videos.length === 1 ? 'video' : 'videos'} in the Videos section of your page${saving ? ' · saving…' : ''}`}>More videos</SectionTitle>
        <form onSubmit={handleAdd} className="max-w-xl">
          <label htmlFor="v-url" className={label}>Add a YouTube link</label>
          <div className="flex gap-2">
            <input id="v-url" value={urlInput} onChange={(e) => setUrlInput(e.target.value)} className={`${input} flex-1`} placeholder="https://www.youtube.com/watch?v=…" />
            <button type="submit" disabled={saving} className={btnOutline}>Add</button>
          </div>
        </form>
        {videos.length > 0 && (
          <ul className="mt-6 grid sm:grid-cols-2 gap-6">
            {videos.map((url) => (
              <li key={url}>
                <VideoThumb url={url} />
                <div className="mt-1.5 flex items-center justify-between gap-3">
                  <a href={url} target="_blank" rel="noreferrer" className="text-[12.5px] text-gray-600 truncate hover:underline">{url}</a>
                  <button type="button" onClick={() => handleDelete(url)} disabled={saving} className={linkDanger}>Remove</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

// ─── Analytics Tab ────────────────────────────────────────────────────────────

function AnalyticsTab({ school }) {
  if (!school) return <NoSchoolYet />;
  return <SchoolAnalytics school={school} />;
}

// ─── Visit Requests Tab ───────────────────────────────────────────────────────

const VISIT_LABEL = { pending: 'Needs your reply', confirmed: 'Confirmed', cancelled: 'Declined' };

function VisitRequestsTab() {
  const [visits, setVisits] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/bookings/school')
      .then(({ data }) => setVisits(data.bookings || []))
      .catch(() => setVisits([]))
      .finally(() => setLoading(false));
  }, []);

  const handleAction = async (id, action) => {
    try {
      const { data } = await api.patch(`/bookings/${id}/school-action`, { action });
      setVisits((prev) => prev.map((v) => v._id === id ? { ...v, ...data.booking } : v));
      toast.success(action === 'confirm' ? 'Confirmed. We’ve told the parent.' : 'Declined');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'That didn’t work. Please try again.');
    }
  };

  if (loading) return <Loading>Loading visit requests…</Loading>;

  return (
    <div className="space-y-6 max-w-3xl">
      {visits.length === 0 ? (
        <Empty title="No visit requests yet.">When a parent asks to visit your school, you’ll see it here and can confirm or decline.</Empty>
      ) : (
        <ul className={box}>
          {visits.map((visit) => (
            <li key={visit._id} className={`px-5 py-4 border-b border-gray-900/10 last:border-0 ${visit.status === 'pending' ? 'border-l-[3px] border-l-yellow-400' : ''} ${visit.status === 'cancelled' ? 'opacity-60' : ''}`}>
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <p className="text-[15px] font-semibold text-gray-900">{visit.name || visit.user?.name || 'A parent'}</p>
                <StatusText status={visit.status} label={VISIT_LABEL[visit.status]} />
              </div>
              <p className="text-[13px] text-gray-800">{fmtDate(visit.date, { weekday: 'long', day: 'numeric', month: 'long' })}{visit.timeSlot ? `, ${visit.timeSlot.toLowerCase()}` : ''}</p>
              <p className="text-[13px] text-gray-600">{[visit.email || visit.user?.email, visit.phone].filter(Boolean).join(' · ')}</p>
              {visit.notes && <p className="mt-1.5 text-[13.5px] text-gray-800">“{visit.notes}”</p>}
              {visit.status === 'pending' && (
                <div className="mt-3 flex items-center gap-5">
                  <button type="button" onClick={() => handleAction(visit._id, 'confirm')} className={btnSm}>Confirm visit</button>
                  <button type="button" onClick={() => handleAction(visit._id, 'decline')} className={linkDanger}>Decline</button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ─── Admission Tab ────────────────────────────────────────────────────────────

const CLASS_PRESETS = [
  'Nursery 1','Nursery 2','Nursery 3',
  'Primary 1','Primary 2','Primary 3','Primary 4','Primary 5','Primary 6',
  'JSS 1','JSS 2','JSS 3','SSS 1','SSS 2','SSS 3',
];

const ADMISSION_STATUSES = ['pending', 'under_review', 'admitted', 'rejected'];
const ADMISSION_LABEL = { pending: 'New', under_review: 'Reviewing', admitted: 'Admitted', rejected: 'Not offered a place' };

function AdmissionTab({ school }) {
  const defaultAdmission = school?.admission || {};
  const [settings, setSettings] = useState({
    isOpen:       defaultAdmission.isOpen ?? false,
    type:         defaultAdmission.type || 'general',
    session:      defaultAdmission.session || '',
    generalPrice: defaultAdmission.generalPrice || 0,
    classes:      defaultAdmission.classes?.length
      ? defaultAdmission.classes
      : CLASS_PRESETS.map((name) => ({ name, price: 0, isAvailable: false })),
    description:  defaultAdmission.description || '',
    deadline:     defaultAdmission.deadline ? new Date(defaultAdmission.deadline).toISOString().split('T')[0] : '',
  });
  const [saving, setSaving]           = useState(false);
  const [applications, setApplications] = useState([]);
  const [appsLoading, setAppsLoading] = useState(true);
  const [activeView, setActiveView]   = useState('applications');
  const [updatingId, setUpdatingId]   = useState(null);
  const [selectedApp, setSelectedApp] = useState(null);

  useEffect(() => {
    if (!school?._id) return;
    api.get(`/admission/school/${school._id}`)
      .then(({ data }) => setApplications(data.applications || []))
      .catch(() => {})
      .finally(() => setAppsLoading(false));
  }, [school?._id]);

  const saveSettings = async (e) => {
    e?.preventDefault();
    setSaving(true);
    try {
      await api.patch(`/admission/${school._id}/settings`, { ...settings, deadline: settings.deadline || null });
      toast.success('Admission settings saved');
    } catch (err) {
      toast.error(err.response?.data?.message || 'We couldn’t save your settings.');
    } finally {
      setSaving(false);
    }
  };

  const updateClass = (idx, field, value) => {
    setSettings((prev) => {
      const classes = [...prev.classes];
      classes[idx] = { ...classes[idx], [field]: value };
      return { ...prev, classes };
    });
  };

  const updateStatus = async (appId, status, note) => {
    setUpdatingId(appId);
    try {
      const payload = { status };
      if (note !== undefined) payload.schoolNote = note;
      const { data } = await api.patch(`/admission/${appId}/status`, payload);
      const updated = data.application;
      setApplications((prev) => prev.map((a) => a._id === appId ? { ...a, ...updated } : a));
      setSelectedApp((prev) => prev?._id === appId ? { ...prev, ...updated } : prev);
      toast.success('Updated. The parent has been told.');
    } catch {
      toast.error('We couldn’t update that application.');
    } finally {
      setUpdatingId(null);
    }
  };

  if (!school) return <NoSchoolYet />;

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <FilterTabs value={activeView} onChange={setActiveView} label="Admission"
          options={[['applications', 'Applications', applications.length], ['settings', 'Settings']]} />
        <Status tone={settings.isOpen ? 'success' : 'neutral'}>{settings.isOpen ? 'Taking applications' : 'Closed'}</Status>
      </div>

      {activeView === 'settings' && (
        <Panel>
          <form onSubmit={saveSettings} className="space-y-6">
            <Toggle on={settings.isOpen} onChange={(v) => setSettings((p) => ({ ...p, isOpen: v }))} hint="Parents can fill in and pay for an admission form on your page.">
              Take applications online
            </Toggle>
            <div className="grid sm:grid-cols-2 gap-4">
              <Field id="ad-session" text="Session"><input id="ad-session" className={input} placeholder="2025/2026" value={settings.session} onChange={(e) => setSettings((p) => ({ ...p, session: e.target.value }))} /></Field>
              <Field id="ad-deadline" text="Closing date"><input id="ad-deadline" type="date" className={input} value={settings.deadline} onChange={(e) => setSettings((p) => ({ ...p, deadline: e.target.value }))} /></Field>
            </div>
            <Field id="ad-desc" text="What parents should know">
              <textarea id="ad-desc" rows={3} className={`${input} resize-none`} placeholder="Entrance exam dates, documents to bring, interview process…"
                value={settings.description} onChange={(e) => setSettings((p) => ({ ...p, description: e.target.value }))} />
            </Field>
            <fieldset>
              <legend className={label}>Form fee</legend>
              <div className="flex flex-wrap gap-2">
                <Chip on={settings.type === 'general'} onClick={() => setSettings((p) => ({ ...p, type: 'general' }))}>Same fee for every class</Chip>
                <Chip on={settings.type === 'class-based'} onClick={() => setSettings((p) => ({ ...p, type: 'class-based' }))}>Different fee per class</Chip>
              </div>
            </fieldset>
            {settings.type === 'general' ? (
              <Field id="ad-fee" text="Fee (₦)">
                <input id="ad-fee" type="number" min="0" className={`${input} max-w-xs`} value={settings.generalPrice} onChange={(e) => setSettings((p) => ({ ...p, generalPrice: Number(e.target.value) }))} />
              </Field>
            ) : (
              <fieldset>
                <legend className={label}>Tick the classes with places, and set each fee</legend>
                <ul className="border-t border-gray-900/10 max-h-80 overflow-y-auto">
                  {settings.classes.map((cls, i) => (
                    <li key={cls.name} className="flex items-center gap-3 py-2 border-b border-gray-900/10">
                      <input id={`cls-${i}`} type="checkbox" checked={cls.isAvailable} onChange={(e) => updateClass(i, 'isAvailable', e.target.checked)} className="w-4 h-4 accent-gray-900 shrink-0" />
                      <label htmlFor={`cls-${i}`} className="text-[14px] text-gray-900 w-28 shrink-0">{cls.name}</label>
                      <input type="number" min="0" placeholder="₦" aria-label={`Fee for ${cls.name}`} className={`${input} py-1.5 max-w-40`}
                        value={cls.price} onChange={(e) => updateClass(i, 'price', Number(e.target.value))} disabled={!cls.isAvailable} />
                    </li>
                  ))}
                </ul>
              </fieldset>
            )}
            <button type="submit" disabled={saving} className={btn}>{saving ? 'Saving…' : 'Save settings'}</button>
          </form>
        </Panel>
      )}

      {activeView === 'applications' && (
        appsLoading ? <Loading>Loading applications…</Loading>
          : applications.length === 0 ? (
            <Empty title="No applications yet."
              action={!settings.isOpen && <button type="button" onClick={() => setActiveView('settings')} className={btnOutline}>Open admissions</button>}>
              {settings.isOpen ? 'They’ll appear here as parents apply.' : 'Admissions are closed. Open them in Settings so parents can apply.'}
            </Empty>
          ) : (
            <ul className={box}>
              {applications.map((app) => (
                <li key={app._id} className="px-5 py-4 border-b border-gray-900/10 last:border-0">
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div className="min-w-0">
                      <p className="text-[15px] font-semibold text-gray-900">{app.childFirstName} {app.childLastName}</p>
                      <p className="text-[13px] text-gray-700">{[app.className, app.session, app.childPreviousSchool && `from ${app.childPreviousSchool}`].filter(Boolean).join(' · ')}</p>
                      <p className="text-[13px] text-gray-600">{[app.parentName, app.parentPhone, app.parentEmail].filter(Boolean).join(' · ')}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <StatusText status={app.status} label={ADMISSION_LABEL[app.status]} />
                      <p className="text-[12.5px] text-gray-600 tabular-nums">₦{app.amount?.toLocaleString()} paid · {fmtDate(app.createdAt)}</p>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
                    <button type="button" onClick={() => setSelectedApp(app)} className={btnSmOutline}>Open application</button>
                    {app.status !== 'admitted' && <button type="button" disabled={updatingId === app._id} onClick={() => updateStatus(app._id, 'admitted')} className={link}>Offer a place</button>}
                    {app.status === 'pending' && <button type="button" disabled={updatingId === app._id} onClick={() => updateStatus(app._id, 'under_review')} className={link}>Mark as reviewing</button>}
                  </div>
                </li>
              ))}
            </ul>
          )
      )}

      {selectedApp && (
        <ApplicationDetailModal app={selectedApp} updatingId={updatingId} onUpdateStatus={updateStatus} onClose={() => setSelectedApp(null)} />
      )}
    </div>
  );
}

// ─── Application Detail Modal ─────────────────────────────────────────────────

function DetailSection({ title, rows, children }) {
  return (
    <section>
      <h3 className={eyebrow}>{title}</h3>
      <div className="mt-2"><Facts rows={rows.filter(([, v]) => v)} /></div>
      {children}
    </section>
  );
}

function ApplicationDetailModal({ app, updatingId, onUpdateStatus, onClose }) {
  const [note, setNote] = useState(app.schoolNote || '');
  const [savingNote, setSavingNote] = useState(false);
  const isUpdating = updatingId === app._id;

  const saveNote = async (e) => {
    e?.preventDefault();
    if (!note.trim() && !app.schoolNote) return;
    setSavingNote(true);
    try {
      await onUpdateStatus(app._id, app.status, note);
    } finally {
      setSavingNote(false);
    }
  };

  return (
    <Modal title={`${app.childFirstName} ${app.childLastName}`} onClose={onClose}>
      <div className="space-y-7">
        <div className="-mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
          <StatusText status={app.status} label={ADMISSION_LABEL[app.status]} />
          <span className="text-[13px] text-gray-600">{app.className} · applied {fmtDate(app.createdAt, { weekday: 'long', day: 'numeric', month: 'long' })}</span>
        </div>

        <section>
          <h3 className={eyebrow}>Decision</h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {ADMISSION_STATUSES.map((s) => (
              <Chip key={s} on={app.status === s} onClick={() => app.status !== s && !isUpdating && onUpdateStatus(app._id, s, note || undefined)}>{ADMISSION_LABEL[s]}</Chip>
            ))}
          </div>
          <form onSubmit={saveNote} className="mt-4">
            <label htmlFor="ad-note" className={label}>Note to the parent</label>
            <textarea id="ad-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} className={`${input} resize-none`}
              placeholder="Entrance exam on Saturday 10 May at 9am. Please bring two passport photos." />
            <button type="submit" disabled={savingNote || isUpdating} className={`${btnSm} mt-2`}>{savingNote ? 'Sending…' : 'Send note'}</button>
          </form>
        </section>

        <DetailSection title="Child" rows={[
          ['Date of birth', app.childDOB ? fmtDate(app.childDOB, { day: 'numeric', month: 'long', year: 'numeric' }) : ''],
          ['Gender', cap(app.childGender)],
          ['Nationality', app.childNationality],
          ['State of origin', app.childStateOfOrigin],
          ['Blood group', app.childBloodGroup],
          ['Religion', app.childReligion],
          ['Previous school', app.childPreviousSchool],
        ]}>
          {app.childMedicalConditions && <Note from="Medical conditions or allergies" className="mt-3">{app.childMedicalConditions}</Note>}
        </DetailSection>

        <DetailSection title="Parent or guardian" rows={[
          ['Name', app.parentName],
          ['Relationship', app.parentRelationship],
          ['Phone', app.parentPhone],
          ['Other phone', app.parentAltPhone],
          ['Email', app.parentEmail],
          ['Address', app.parentAddress],
          ['Occupation', app.parentOccupation],
        ]} />

        {(app.emergencyContactName || app.emergencyContactPhone) && (
          <DetailSection title="Emergency contact" rows={[
            ['Name', app.emergencyContactName],
            ['Phone', app.emergencyContactPhone],
            ['Relationship', app.emergencyContactRelationship],
          ]} />
        )}

        <DetailSection title="Payment" rows={[
          ['Amount', app.amount != null ? `₦${app.amount.toLocaleString()}` : ''],
          ['Reference', app.paymentRef],
          ['Session', app.session],
          ['Status', cap(app.paymentStatus)],
        ]} />
      </div>
    </Modal>
  );
}

// ─── Owner Reviews Tab ────────────────────────────────────────────────────────

function OwnerReviewsTab({ school }) {
  const [reviews, setReviews] = useState([]);
  const [page, setPage]       = useState(1);
  const [pages, setPages]     = useState(1);
  const [loading, setLoading] = useState(true);

  const fetchReviews = async (pg = 1) => {
    if (!school?._id) return;
    setLoading(true);
    try {
      const { data } = await api.get(`/reviews/school/${school._id}`, { params: { page: pg, limit: 10 } });
      setReviews(data.reviews);
      setPage(data.page);
      setPages(data.pages);
    } catch {
      toast.error('We couldn’t load your reviews.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchReviews(1); }, [school?._id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!school) return <NoSchoolYet />;

  return (
    <div className="space-y-8 max-w-3xl">
      {school.rating > 0 && (
        <div className="flex items-end gap-4 pt-3 border-t border-gray-900">
          <span className="font-display text-[3rem] leading-none tracking-[-0.03em] text-gray-900">{school.rating.toFixed(1)}</span>
          <span className="pb-1">
            <Stars n={school.rating} size={15} />
            <span className="block text-[13px] text-gray-600">from {school.reviewCount} {school.reviewCount === 1 ? 'review' : 'reviews'} by parents and students</span>
          </span>
        </div>
      )}

      {loading ? (
        <Loading>Loading reviews…</Loading>
      ) : reviews.length === 0 ? (
        <Empty title="No reviews yet.">Parents and students leave reviews on your school’s page. Ask happy families to share theirs.</Empty>
      ) : (
        <>
          <ul>
            {reviews.map((r) => (
              <li key={r._id} className="py-5 border-b border-gray-900/15">
                <div className="flex items-center justify-between gap-3">
                  <Stars n={r.rating} />
                  <span className="text-[12.5px] text-gray-600">{fmtDate(r.createdAt)}</span>
                </div>
                {r.title && <p className="mt-2 text-[15px] font-semibold text-gray-900">{r.title}</p>}
                <p className="mt-1 text-[15px] leading-relaxed text-gray-800">{r.text}</p>
                <p className="mt-2 text-[13px] text-gray-600">{[r.isAnonymous ? 'Anonymous' : (r.user?.name || 'A parent'), r.category].filter(Boolean).join(', on ')}</p>
              </li>
            ))}
          </ul>

          {pages > 1 && (
            <nav aria-label="Review pages" className="flex items-center gap-3">
              <button type="button" disabled={page === 1} onClick={() => fetchReviews(page - 1)} aria-label="Previous page"
                className="w-10 h-10 flex items-center justify-center border border-gray-900/20 disabled:opacity-40 hover:border-gray-900"><ChevronLeft size={15} aria-hidden="true" /></button>
              <span className="text-[14px] text-gray-700">Page {page} of {pages}</span>
              <button type="button" disabled={page === pages} onClick={() => fetchReviews(page + 1)} aria-label="Next page"
                className="w-10 h-10 flex items-center justify-center border border-gray-900/20 disabled:opacity-40 hover:border-gray-900"><ChevronRight size={15} aria-hidden="true" /></button>
            </nav>
          )}
        </>
      )}
    </div>
  );
}

// ─── Main Dashboard ───────────────────────────────────────────────────────────

export default function SchoolOwnerDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');
  useTabParam(TABS.map((t) => t.id), setActiveTab);
  const [school, setSchool] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSchool = async () => {
      try {
        // GET /api/schools/my returns only schools owned by the logged-in user
        const { data } = await api.get('/schools/my');
        setSchool((data.schools || [])[0] || null); // an owner typically has one listing
      } catch {
        setSchool(null);
      } finally {
        setLoading(false);
      }
    };
    if (user?._id) fetchSchool();
    else setLoading(false);
  }, [user]);

  const byId = Object.fromEntries(TABS.map((t) => [t.id, t]));
  const sections = [
    { items: [byId.overview, byId.analytics] },
    { label: 'Your listing', items: [byId.school, byId.edit, byId.gallery, byId.videos, byId.achievements, byId.reports] },
    { label: 'Parents', items: [byId.visits, byId.admission, byId.reviews] },
    { label: 'Account', items: [
      byId.settings,
      ...(school?.status === 'approved' && school?.slug ? [{ label: 'View my listing', icon: ExternalLink, to: `/schools/${school.slug}`, external: true }] : []),
      { label: 'Back to the site', icon: ExternalLink, to: '/' },
    ] },
  ];
  const SUBTITLES = {
    overview: school ? `How ${school.name} is doing.` : 'Get your school in front of parents.',
    school: 'How your school appears to parents.',
    edit: 'Fees, contacts, facilities and more.',
    achievements: 'Awards and results that set you apart.',
    reports: 'Your top JAMB and WAEC students.',
    gallery: 'Photos of your campus and school life.',
    videos: 'Tours and highlights.',
    analytics: 'Views, visits and admissions over time.',
    visits: 'Parents asking to visit your school.',
    admission: 'Online admission forms and who has applied.',
    reviews: 'What parents and students say.',
    settings: 'Your account and password.',
  };
  const BOTTOM = ['overview', 'analytics', 'visits', 'admission', 'edit']
    .map((id) => ({ ...byId[id], label: { overview: 'Home', analytics: 'Analytics', visits: 'Visits', admission: 'Admission', edit: 'Edit' }[id] }));

  return (
    <DashboardShell
      portal="School"
      sections={sections}
      activeId={activeTab}
      onSelect={setActiveTab}
      user={user}
      onLogout={() => { logout(); navigate('/'); }}
      title={activeTab === 'overview' ? `Hello, ${user?.name?.split(' ')[0] || 'there'}` : byId[activeTab]?.label || 'Overview'}
      subtitle={SUBTITLES[activeTab]}
      actions={school && (
        <>
          <ListingStatus status={school.status} />
          {school.status === 'approved' && school.slug && (
            <Link to={`/schools/${school.slug}`} target="_blank" className="hidden sm:inline-flex items-center gap-1.5 min-h-10 text-[14px] font-semibold text-gray-900 underline underline-offset-4 decoration-1">
              View live listing <ExternalLink size={14} aria-hidden="true" />
            </Link>
          )}
        </>
      )}
      bottomTabs={BOTTOM}
      banner={<TutorApplicationBanner variant="inset" />}
    >
      {loading ? (
        <Loading>Loading your school…</Loading>
      ) : (
        <>
          {activeTab === 'overview' && <OverviewTab school={school} setActiveTab={setActiveTab} />}
          {activeTab === 'school' && <MySchoolTab school={school} setActiveTab={setActiveTab} />}
          {activeTab === 'edit' && <EditListingTab school={school} onSaved={(updated) => setSchool((s) => ({ ...s, ...updated }))} />}
          {activeTab === 'achievements' && <AchievementsTab school={school} />}
          {activeTab === 'reports' && <ExamResultsTab school={school} />}
          {activeTab === 'gallery' && <GalleryTab school={school} />}
          {activeTab === 'videos' && <VideoTab school={school} />}
          {activeTab === 'analytics' && <AnalyticsTab school={school} />}
          {activeTab === 'visits' && <VisitRequestsTab />}
          {activeTab === 'admission' && <AdmissionTab school={school} />}
          {activeTab === 'reviews' && <OwnerReviewsTab school={school} />}
          {activeTab === 'settings' && (
            <div className="space-y-8 max-w-2xl">
              <Panel title="Your account">
                <Facts rows={[['Name', user?.name || '—'], ['Email', user?.email || '—'], ['Account type', 'School owner']]} />
              </Panel>
              <ChangePasswordSection />
            </div>
          )}
        </>
      )}
    </DashboardShell>
  );
}
