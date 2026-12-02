import { useState, useEffect } from 'react';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { X, ArrowRight } from 'lucide-react';
import AdminPage, { th, td, thead, tr } from '../../components/dashboard/AdminPage';
import { FilterTabs, Empty, Loading, StatusText, Status, Facts, Chip, Note, eyebrow, input, label, btnSm, link, box } from '../../components/dashboard/ui';

const STATUSES = ['submitted', 'in-review', 'documents-requested', 'admitted', 'rejected'];
const STATUS_LABEL = {
  submitted: 'New', 'in-review': 'In review', 'documents-requested': 'Documents needed', admitted: 'Admitted', rejected: 'Not successful',
};
const AppStatus = ({ status }) => <StatusText status={status} label={STATUS_LABEL[status]} />;

const DOC_NAMES = [
  'WAEC/NECO Certificate', 'University Transcript', 'IELTS Score Report',
  'Personal Statement', 'Reference Letter 1', 'Reference Letter 2',
  'International Passport', 'Bank Statement',
];
const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');

/* ── Detail drawer ──────────────────────────────────────────────────── */
function StudentDrawer({ app, onClose, onStatusChange }) {
  const [profile, setProfile] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [notes, setNotes] = useState(app.notes || '');
  const [studentNote, setStudentNote] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);

  useEffect(() => {
    if (!app.user?._id) { setLoadingProfile(false); return; }
    api.get(`/users/${app.user._id}`)
      .then(({ data }) => setProfile(data))
      .catch(() => setProfile(null))
      .finally(() => setLoadingProfile(false));
  }, [app.user?._id]);

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const changeStatus = async (status) => {
    setUpdating(true);
    try {
      await api.patch(`/study-abroad/${app._id}/status`, { status, notes, studentNote: studentNote.trim() || undefined });
      toast.success(`Marked as ${STATUS_LABEL[status].toLowerCase()}. The student has been told.`);
      setStudentNote('');
      onStatusChange(app._id);
    } catch {
      toast.error('We couldn’t update that application.');
    } finally {
      setUpdating(false);
    }
  };

  const sendMessage = async () => {
    if (!studentNote.trim()) return;
    setUpdating(true);
    try {
      await api.patch(`/study-abroad/${app._id}/status`, { notes, studentNote: studentNote.trim() });
      toast.success('Message sent to the student');
      setStudentNote('');
      onStatusChange(app._id);
    } catch {
      toast.error('We couldn’t send that message.');
    } finally {
      setUpdating(false);
    }
  };

  const saveNotes = async () => {
    setSavingNotes(true);
    try {
      await api.patch(`/study-abroad/${app._id}/status`, { notes });
      toast.success('Notes saved');
      onStatusChange(app._id);
    } catch {
      toast.error('We couldn’t save your notes.');
    } finally {
      setSavingNotes(false);
    }
  };

  const documents = profile?.user?.documents || [];
  const allApplications = profile?.applications || [];
  const bio = profile?.user || {};

  return (
    <div className="fixed inset-0 z-50 flex" role="dialog" aria-modal="true" aria-label={`Application from ${app.fullName}`}>
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative ml-auto w-full max-w-xl bg-white h-full flex flex-col shadow-2xl">
        <div className="px-6 py-5 border-b border-gray-900/10 flex items-start justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <h2 className="font-display text-[1.6rem] leading-tight text-gray-900">{app.fullName}</h2>
            <p className="text-[13px] text-gray-600">{[app.email, app.phone].filter(Boolean).join(' · ')}</p>
            <div className="mt-1.5"><AppStatus status={app.status} /></div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="w-10 h-10 -mr-2 flex items-center justify-center text-gray-600 hover:text-gray-900">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-8">
          <section>
            <h3 className={eyebrow}>Decision</h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {STATUSES.map((s) => (
                <Chip key={s} on={s === app.status} onClick={() => s !== app.status && !updating && changeStatus(s)}>{STATUS_LABEL[s]}</Chip>
              ))}
            </div>
            <div className="mt-4">
              <label htmlFor="sa-msg" className={label}>Message to the student <span className="font-normal text-gray-600">they see this and get it by email</span></label>
              <textarea id="sa-msg" value={studentNote} onChange={(e) => setStudentNote(e.target.value)} rows={3} className={`${input} resize-none`}
                placeholder="Please upload your IELTS result and two reference letters by Friday." />
              <p className="mt-1 text-[12.5px] text-gray-600">Choose a decision above to send it with the change, or send it on its own.</p>
              <button type="button" onClick={sendMessage} disabled={updating || !studentNote.trim()} className={`${btnSm} mt-2`}>Send message only</button>
            </div>
            {app.studentNote && <Note from="Last message sent" className="mt-4">{app.studentNote}</Note>}
          </section>

          <section>
            <h3 className={eyebrow}>Application</h3>
            <div className="mt-2">
              <Facts rows={[
                ['Country', app.destinationCountry],
                ['University', app.university || '—'],
                ['Course', app.program || '—'],
                ['Starting', app.intake || '—'],
                ['Qualification', app.currentQualification || '—'],
                ['Sent', fmtDate(app.createdAt)],
              ]} />
            </div>
          </section>

          <section>
            <h3 className={eyebrow}>Personal details</h3>
            {loadingProfile ? <p className="mt-2 text-[14px] text-gray-600">Loading…</p> : bio.name ? (
              <div className="mt-2">
                <Facts rows={[
                  ['Date of birth', fmtDate(bio.dateOfBirth)],
                  ['Gender', bio.gender?.replace(/-/g, ' ') || '—'],
                  ['State of origin', bio.stateOfOrigin || '—'],
                  ['LGA', bio.lga || '—'],
                  ['Address', bio.address || '—'],
                  bio.nextOfKin?.name && ['Next of kin', [bio.nextOfKin.name, bio.nextOfKin.relationship, bio.nextOfKin.phone].filter(Boolean).join(', ')],
                ]} />
              </div>
            ) : <p className="mt-2 text-[14px] text-gray-700">The student hasn’t filled these in yet.</p>}
          </section>

          <section>
            <h3 className={eyebrow}>Documents ({documents.length} of {DOC_NAMES.length})</h3>
            <ul className="mt-2 border-t border-gray-900/10">
              {DOC_NAMES.map((name) => {
                const found = documents.find((d) => d.name === name);
                return (
                  <li key={name} className="flex items-center justify-between gap-3 py-2.5 border-b border-gray-900/10">
                    <span className="text-[14px] text-gray-900">{name}</span>
                    {found ? (
                      <span className="flex items-center gap-3 shrink-0">
                        <span className="text-[12.5px] text-gray-600">{fmtDate(found.uploadedAt)}</span>
                        <a href={found.fileUrl} target="_blank" rel="noreferrer" className={link}>Open</a>
                      </span>
                    ) : <Status tone="neutral">Not uploaded</Status>}
                  </li>
                );
              })}
            </ul>
          </section>

          <section>
            <label htmlFor="sa-notes" className={eyebrow}>Team notes <span className="normal-case tracking-normal font-normal">(only admins see these)</span></label>
            <textarea id="sa-notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} className={`${input} resize-none mt-2`} />
            <button type="button" onClick={saveNotes} disabled={savingNotes} className={`${btnSm} mt-2`}>{savingNotes ? 'Saving…' : 'Save notes'}</button>
          </section>

          {allApplications.length > 1 && (
            <section>
              <h3 className={eyebrow}>Their other applications</h3>
              <ul className="mt-2 border-t border-gray-900/10">
                {allApplications.filter((a) => a._id !== app._id).map((a) => (
                  <li key={a._id} className="flex items-center justify-between gap-3 py-2.5 border-b border-gray-900/10">
                    <span className="min-w-0">
                      <span className="block text-[14px] text-gray-900 truncate">{a.destinationCountry}, {a.program || 'no course given'}</span>
                      <span className="block text-[12.5px] text-gray-600">{fmtDate(a.createdAt)}</span>
                    </span>
                    <AppStatus status={a.status} />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── Main page ──────────────────────────────────────────────────────── */
export default function ManageApplications() {
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [selected, setSelected] = useState(null);

  const fetchApps = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/study-abroad');
      setApps(data.applications);
      return data.applications;
    } catch {
      toast.error('We couldn’t load applications.');
      return null;
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchApps(); }, []);

  // Refresh the list, then point the open drawer at the fresh copy of the same application.
  const handleStatusChange = async (id) => {
    const fresh = await fetchApps();
    if (fresh) setSelected((prev) => fresh.find((a) => a._id === (id || prev?._id)) || prev);
  };

  const count = (s) => apps.filter((a) => a.status === s).length;
  const filtered = statusFilter === 'all' ? apps : apps.filter((a) => a.status === statusFilter);
  const newCount = count('submitted');

  return (
    <AdminPage
      title="Study abroad"
      subtitle={newCount ? `${newCount} new ${newCount === 1 ? 'application' : 'applications'} to look at.` : 'Applications from students. Open one to see their details and documents.'}
      toolbar={<FilterTabs value={statusFilter} onChange={setStatusFilter} label="Filter by status"
        options={[['all', 'All', apps.length], ...STATUSES.map((s) => [s, STATUS_LABEL[s], count(s)])]} />}
    >
      {loading && !apps.length ? <Loading>Loading applications…</Loading> : filtered.length === 0 ? (
        <Empty title="Nothing here right now." />
      ) : (
        <div className={`${box} overflow-x-auto`}>
          <table className="w-full min-w-200">
            <thead className={thead}>
              <tr>{['Student', 'Where', 'Course', 'Status', 'Sent', ''].map((h) => <th key={h} className={th}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {filtered.map((app) => (
                <tr key={app._id} className={`${tr} cursor-pointer`} onClick={() => setSelected(app)}>
                  <td className={td}>
                    <button type="button" onClick={(e) => { e.stopPropagation(); setSelected(app); }} className="text-left font-semibold text-gray-900 hover:underline underline-offset-4">
                      {app.fullName}
                    </button>
                    <p className="text-[13px] text-gray-600">{app.email}</p>
                  </td>
                  <td className={td}>{app.destinationCountry}{app.university && <p className="text-[13px] text-gray-600">{app.university}</p>}</td>
                  <td className={`${td} max-w-56`}>{app.program || '—'}{app.intake && <p className="text-[13px] text-gray-600">{app.intake}</p>}</td>
                  <td className={td}><AppStatus status={app.status} /></td>
                  <td className={`${td} whitespace-nowrap`}>{fmtDate(app.createdAt)}</td>
                  <td className={td}><ArrowRight size={15} className="text-gray-400" aria-hidden="true" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selected && <StudentDrawer key={selected._id} app={selected} onClose={() => setSelected(null)} onStatusChange={handleStatusChange} />}
    </AdminPage>
  );
}
