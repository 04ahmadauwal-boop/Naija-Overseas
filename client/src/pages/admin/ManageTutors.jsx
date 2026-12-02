import { useState, useEffect } from 'react';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { Search, ExternalLink, X } from 'lucide-react';
import AdminPage from '../../components/dashboard/AdminPage';
import { FilterTabs, Empty, Loading, StatusText, Status, Facts, Chip, Note, eyebrow, input, label, btn, link, box } from '../../components/dashboard/ui';

// Older profiles have no reviewStatus: treat them as approved if active, otherwise submitted.
const reviewOf = (t) => t.reviewStatus || (t.isActive ? 'approved' : 'submitted');

const REVIEW_LABEL = {
  submitted: 'Waiting for review',
  changes_requested: 'Changes asked for',
  approved: 'Live',
  rejected: 'Not approved',
  suspended: 'Paused',
};

const DECISIONS = [
  { key: 'approve', label: 'Approve', status: 'approved', needsNote: false },
  { key: 'request_changes', label: 'Ask for changes', status: 'changes_requested', needsNote: true },
  { key: 'reject', label: 'Turn down', status: 'rejected', needsNote: true },
  { key: 'suspend', label: 'Pause profile', status: 'suspended', needsNote: true },
];

const TABS = [
  ['submitted', 'Waiting'],
  ['changes_requested', 'Changes asked for'],
  ['approved', 'Live'],
  ['closed', 'Not approved or paused'],
  ['all', 'All'],
];

const docsOk = (t) => {
  const docs = t.verificationDocs || [];
  return docs.some((d) => d.name === 'Means of Identification') && docs.some((d) => d.name === 'Proof of Address');
};

function TutorDetail({ tutor, onClose, onDecided }) {
  const [decision, setDecision] = useState(null);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const status = reviewOf(tutor);
  const docs = tutor.verificationDocs || [];
  const idDoc = docs.find((d) => d.name === 'Means of Identification');
  const addressDoc = docs.find((d) => d.name === 'Proof of Address');
  const extraDocs = docs.filter((d) => d !== idDoc && d !== addressDoc);
  const chosen = DECISIONS.find((d) => d.key === decision);
  const name = tutor.displayName || tutor.user?.name;

  const submit = async (e) => {
    e.preventDefault();
    if (!chosen) return;
    if (chosen.needsNote && note.trim().length < 10) {
      toast.error('Tell the tutor why, in at least a sentence.');
      return;
    }
    setSaving(true);
    try {
      const { data } = await api.patch(`/tutors/${tutor._id}/decision`, { decision: chosen.key, note: note.trim() });
      toast.success(`${name}: ${REVIEW_LABEL[chosen.status].toLowerCase()}. We’ve emailed them.`);
      setDecision(null);
      setNote('');
      onDecided(data.tutor);
    } catch (err) {
      toast.error(err.response?.data?.message || 'We couldn’t save that decision.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <article className={`${box} p-6 space-y-7 lg:sticky lg:top-6`}>
      <div className="flex items-start gap-4">
        <div className="w-16 h-16 bg-paper-deep overflow-hidden shrink-0 flex items-center justify-center font-display text-[1.6rem] text-gray-900">
          {tutor.profilePhoto ? <img src={tutor.profilePhoto} alt="" className="w-full h-full object-cover" /> : (name || '?').charAt(0).toUpperCase()}
        </div>
        <div className="flex-1 min-w-0">
          <h2 className="font-display text-[1.5rem] leading-tight text-gray-900">{name}</h2>
          <p className="text-[13px] text-gray-600 truncate">{tutor.user?.email}</p>
          <div className="mt-1"><StatusText status={status} label={REVIEW_LABEL[status]} /></div>
        </div>
        <button type="button" onClick={onClose} aria-label="Close" className="w-9 h-9 -mr-2 flex items-center justify-center text-gray-600 hover:text-gray-900"><X size={17} aria-hidden="true" /></button>
      </div>

      {tutor.reviewNote && status !== 'approved' && <Note from="What we told them">{tutor.reviewNote}</Note>}

      <section>
        <h3 className={eyebrow}>Decision</h3>
        <div className="mt-3 flex flex-wrap gap-2">
          {DECISIONS.filter((d) => d.status !== status).map((d) => (
            <Chip key={d.key} on={decision === d.key} onClick={() => setDecision(decision === d.key ? null : d.key)}>{d.label}</Chip>
          ))}
        </div>
        {chosen && (
          <form onSubmit={submit} className="mt-4 space-y-2">
            <label htmlFor="t-note" className={label}>
              {chosen.needsNote ? 'Tell them why' : 'A note for them'} <span className="font-normal text-gray-600">{chosen.needsNote ? 'they’ll see this and get it by email' : 'optional'}</span>
            </label>
            <textarea id="t-note" value={note} onChange={(e) => setNote(e.target.value)} rows={3} className={`${input} resize-none`}
              placeholder={chosen.key === 'request_changes' ? 'Please upload a clearer photo of your ID and add your degree to qualifications.' : ''} />
            {!docsOk(tutor) && chosen.key === 'approve' && <p className="text-[13px] text-red-700">ID or proof of address is missing. Check before approving.</p>}
            <button type="submit" disabled={saving} className={btn}>{saving ? 'Saving…' : `${chosen.label}${chosen.key === 'approve' ? ` ${name?.split(' ')[0] || ''}` : ''}`}</button>
          </form>
        )}
      </section>

      {(tutor.headline || tutor.bio) && (
        <section>
          <h3 className={eyebrow}>How they describe themselves</h3>
          {tutor.headline && <p className="mt-2 text-[15px] font-semibold text-gray-900">{tutor.headline}</p>}
          {tutor.bio && <p className="mt-1 text-[14px] text-gray-800 leading-relaxed line-clamp-6">{tutor.bio}</p>}
        </section>
      )}

      <section>
        <h3 className={eyebrow}>Details</h3>
        <div className="mt-2">
          <Facts rows={[
            ['Teaching for', `${tutor.yearsExperience || 0} years`],
            ['Rating', tutor.rating > 0 ? `${tutor.rating} from ${tutor.reviewCount} reviews` : 'No reviews yet'],
            ['Based in', [tutor.city, tutor.state, tutor.country].filter(Boolean).join(', ') || '—'],
            ['Rate', tutor.hourlyRateNaira ? `${tutor.currency || 'NGN'} ${tutor.hourlyRateNaira.toLocaleString()} an hour` : '—'],
            tutor.subjects?.length > 0 && ['Subjects', tutor.subjects.join(', ')],
            tutor.teachingMode?.length > 0 && ['Teaches', tutor.teachingMode.join(' and ')],
          ]} />
        </div>
        {tutor.qualifications?.length > 0 && (
          <ul className="mt-3 space-y-1 text-[13.5px] text-gray-800">
            {tutor.qualifications.map((q, i) => <li key={i}><span className="font-semibold">{q.title}</span>, {q.institution}{q.year ? `, ${q.year}` : ''}</li>)}
          </ul>
        )}
      </section>

      <section>
        <h3 className={eyebrow}>Checks</h3>
        <ul className="mt-2 border-t border-gray-900/10">
          {[
            ['Profile photo', tutor.profilePhoto],
            ['ID', idDoc?.fileUrl],
            ['Proof of address', addressDoc?.fileUrl],
            ...extraDocs.map((d) => [d.name, d.fileUrl]),
          ].map(([l, url]) => (
            <li key={l} className="flex items-center justify-between gap-3 py-2.5 border-b border-gray-900/10">
              <span className="text-[14px] text-gray-900">{l}</span>
              {url
                ? <a href={url} target="_blank" rel="noreferrer" className={link}>Open <ExternalLink size={12} aria-hidden="true" /></a>
                : <Status tone={l === 'Profile photo' ? 'neutral' : 'critical'}>Missing</Status>}
            </li>
          ))}
        </ul>
        {tutor.introVideo ? (
          <div className="mt-4">
            <p className="text-[13px] font-semibold text-gray-900 mb-1.5">Intro video</p>
            <video src={tutor.introVideo} controls className="w-full max-h-48 bg-black" />
          </div>
        ) : <p className="mt-3 text-[13px] text-gray-600">No intro video.</p>}
      </section>
    </article>
  );
}

export default function ManageTutors() {
  const [tutors, setTutors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('submitted');
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [selectedId, setSelectedId] = useState(null);

  const fetchTutors = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/tutors/admin/all');
      setTutors(data.tutors || []);
    } catch {
      toast.error('We couldn’t load tutors.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchTutors(); }, []);

  const inTab = (t) => {
    const s = reviewOf(t);
    if (tab === 'all') return true;
    if (tab === 'closed') return s === 'rejected' || s === 'suspended';
    return s === tab;
  };
  const q = search.toLowerCase();
  const matches = (t) => !q
    || t.displayName?.toLowerCase().includes(q)
    || t.user?.name?.toLowerCase().includes(q)
    || t.user?.email?.toLowerCase().includes(q)
    || t.subjects?.some((s) => s.toLowerCase().includes(q))
    || t.country?.toLowerCase().includes(q);
  const filtered = tutors.filter((t) => inTab(t) && matches(t));
  const count = (key) => tutors.filter((t) => (key === 'closed' ? ['rejected', 'suspended'].includes(reviewOf(t)) : key === 'all' || reviewOf(t) === key)).length;
  const selected = tutors.find((t) => t._id === selectedId);
  const waiting = count('submitted');

  const onDecided = (updated) => setTutors((prev) => prev.map((t) => (t._id === updated._id ? { ...t, ...updated } : t)));

  return (
    <AdminPage
      title="Tutors"
      subtitle={waiting ? `${waiting} ${waiting === 1 ? 'application is' : 'applications are'} waiting for a decision.` : 'Review applications and manage live tutors.'}
      toolbar={(
        <>
          <FilterTabs value={tab} onChange={setTab} label="Filter tutors" options={TABS.map(([v, l]) => [v, l, count(v)])} />
          <form onSubmit={(e) => { e.preventDefault(); setSearch(searchInput.trim()); }} className="flex items-center gap-3 max-w-lg">
            <div className="relative flex-1">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" aria-hidden="true" />
              <input type="search" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder="Name, email, subject or country" aria-label="Search tutors" className={`${input} pl-9`} />
            </div>
            {search && <button type="button" onClick={() => { setSearch(''); setSearchInput(''); }} className={link}>Clear</button>}
          </form>
        </>
      )}
    >
      <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] gap-6 items-start">
        <div>
          {loading ? <Loading>Loading tutors…</Loading> : filtered.length === 0 ? (
            <Empty title={tab === 'submitted' ? 'No applications waiting.' : 'No tutors here.'} />
          ) : (
            <ul className={box}>
              {filtered.map((t) => {
                const s = reviewOf(t);
                const on = selectedId === t._id;
                return (
                  <li key={t._id} className="border-b border-gray-900/10 last:border-0">
                    <button type="button" onClick={() => setSelectedId(t._id)} aria-current={on ? 'true' : undefined}
                      className={`w-full text-left flex items-start gap-4 px-4 py-3.5 transition-colors ${on ? 'bg-paper shadow-[inset_3px_0_0_var(--color-gray-900)]' : 'hover:bg-paper'}`}>
                      <span className="w-11 h-11 bg-paper-deep overflow-hidden shrink-0 flex items-center justify-center font-display text-[1.2rem] text-gray-900">
                        {t.profilePhoto ? <img src={t.profilePhoto} alt="" className="w-full h-full object-cover" /> : (t.displayName || t.user?.name || '?').charAt(0).toUpperCase()}
                      </span>
                      <span className="flex-1 min-w-0">
                        <span className="flex items-start justify-between gap-2">
                          <span className="text-[15px] font-semibold text-gray-900 truncate">{t.displayName || t.user?.name}</span>
                          <StatusText status={s} label={REVIEW_LABEL[s]} />
                        </span>
                        <span className="block text-[13px] text-gray-700 truncate">{t.headline || t.user?.email}</span>
                        <span className="block text-[12.5px] text-gray-600 truncate">
                          {[t.country, t.subjects?.slice(0, 3).join(', '), t.rating > 0 && `${t.rating}★`, !docsOk(t) && 'documents missing'].filter(Boolean).join(' · ')}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div>
          {selected
            ? <TutorDetail key={selected._id} tutor={selected} onClose={() => setSelectedId(null)} onDecided={onDecided} />
            : <p className="hidden lg:block py-8 text-[14px] text-gray-700">Choose a tutor to see their application and decide.</p>}
        </div>
      </div>
    </AdminPage>
  );
}
