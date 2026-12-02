import { useState, useEffect } from 'react';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import AdminPage, { th, td, thead, tr } from '../../components/dashboard/AdminPage';
import { FilterTabs, Empty, Loading, StatusText, input, btnSm, link, linkDanger, box } from '../../components/dashboard/ui';

const SERVICE_LABEL = {
  'tutoring-session': 'Tutoring',
  'school-visit': 'School visit',
  'study-abroad-consultation': 'Consultation',
};
const fmtDate = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

function CallLinkCell({ booking, onSaved }) {
  const [editing, setEditing] = useState(false);
  const [callLink, setCallLink] = useState(booking.callLink || '');
  const [saving, setSaving] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.patch(`/bookings/${booking._id}/status`, { callLink });
      toast.success('Call link saved');
      setEditing(false);
      onSaved();
    } catch {
      toast.error('We couldn’t save that link.');
    } finally {
      setSaving(false);
    }
  };

  if (booking.service !== 'study-abroad-consultation') return <span className="text-gray-500">—</span>;

  if (editing) {
    return (
      <form onSubmit={handleSave} className="flex items-center gap-2 min-w-0">
        <input value={callLink} onChange={(e) => setCallLink(e.target.value)} placeholder="https://meet.google.com/…" aria-label="Call link"
          className={`${input} py-1.5 w-48`} autoFocus />
        <button type="submit" disabled={saving} className={btnSm}>{saving ? 'Saving…' : 'Save'}</button>
        <button type="button" onClick={() => { setCallLink(booking.callLink || ''); setEditing(false); }} className={link}>Cancel</button>
      </form>
    );
  }

  return booking.callLink ? (
    <span className="flex items-center gap-3">
      <a href={booking.callLink} target="_blank" rel="noreferrer" className={link}>Open</a>
      <button type="button" onClick={() => setEditing(true)} className="text-[13px] text-gray-600 underline underline-offset-4">Change</button>
    </span>
  ) : (
    <button type="button" onClick={() => setEditing(true)} className={link}>Add link</button>
  );
}

function Actions({ b, updateStatus }) {
  if (b.status === 'pending') {
    return (
      <span className="flex items-center gap-4">
        <button type="button" onClick={() => updateStatus(b._id, 'confirmed')} className={btnSm}>Confirm</button>
        <button type="button" onClick={() => updateStatus(b._id, 'cancelled')} className={linkDanger}>Cancel</button>
      </span>
    );
  }
  if (b.status === 'confirmed') return <button type="button" onClick={() => updateStatus(b._id, 'cancelled')} className={linkDanger}>Cancel</button>;
  return null;
}

const kind = (b) => [b.isTrial && 'first session', b.subscriptionId && 'weekly plan'].filter(Boolean).join(', ');

export default function ManageBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [serviceFilter, setServiceFilter] = useState('all');

  const fetchBookings = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/bookings');
      setBookings(data.bookings);
    } catch { toast.error('We couldn’t load bookings.'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchBookings(); }, []);

  const updateStatus = async (id, status) => {
    try {
      await api.patch(`/bookings/${id}/status`, { status });
      toast.success(status === 'confirmed' ? 'Confirmed' : 'Cancelled');
      fetchBookings();
    } catch { toast.error('That didn’t work. Please try again.'); }
  };

  const filtered = bookings
    .filter((b) => statusFilter === 'all' || b.status === statusFilter)
    .filter((b) => serviceFilter === 'all' || b.service === serviceFilter);
  const count = (s) => bookings.filter((b) => b.status === s).length;
  const pendingCount = count('pending');

  return (
    <AdminPage
      title="Bookings"
      subtitle={pendingCount ? `${pendingCount} waiting for a decision.` : 'Tutoring sessions, school visits and consultations.'}
      toolbar={(
        <>
          <FilterTabs value={statusFilter} onChange={setStatusFilter} label="Filter by status"
            options={[['all', 'All', bookings.length], ['pending', 'Pending', count('pending')], ['confirmed', 'Confirmed', count('confirmed')], ['cancelled', 'Cancelled', count('cancelled')]]} />
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px]">
            <span className="text-gray-600">Service:</span>
            {[['all', 'All'], ...Object.entries(SERVICE_LABEL)].map(([v, l]) => (
              <button key={v} type="button" onClick={() => setServiceFilter(v)} aria-pressed={serviceFilter === v}
                className={serviceFilter === v ? 'font-semibold text-gray-900 underline underline-offset-4 decoration-2' : 'text-gray-700 hover:text-gray-900'}>
                {l}
              </button>
            ))}
          </div>
        </>
      )}
    >
      {loading ? (
        <Loading>Loading bookings…</Loading>
      ) : filtered.length === 0 ? (
        <Empty title="No bookings match these filters." />
      ) : (
        <>
          {/* Mobile list */}
          <ul className={`lg:hidden ${box}`}>
            {filtered.map((b) => (
              <li key={b._id} className="px-4 py-4 border-b border-gray-900/10 last:border-0">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[15px] font-semibold text-gray-900">{b.name || b.user?.name}</p>
                    <p className="text-[13px] text-gray-600 truncate">{b.email || b.user?.email}</p>
                  </div>
                  <StatusText status={b.status} />
                </div>
                <p className="mt-1 text-[13px] text-gray-800">
                  {[SERVICE_LABEL[b.service] || b.service, b.tutorId?.displayName && `with ${b.tutorId.displayName}`, fmtDate(b.date), b.timeSlot, kind(b)].filter(Boolean).join(' · ')}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
                  <CallLinkCell booking={b} onSaved={fetchBookings} />
                  <Actions b={b} updateStatus={updateStatus} />
                </div>
              </li>
            ))}
          </ul>

          {/* Desktop table */}
          <div className={`hidden lg:block ${box} overflow-x-auto`}>
            <table className="w-full min-w-225">
              <thead className={thead}>
                <tr>{['Who', 'Service', 'When', 'Status', 'Call link', ''].map((h) => <th key={h} className={th}>{h}</th>)}</tr>
              </thead>
              <tbody>
                {filtered.map((b) => (
                  <tr key={b._id} className={tr}>
                    <td className={td}>
                      <p className="font-semibold text-gray-900">{b.name || b.user?.name}</p>
                      <p className="text-[13px] text-gray-600">{b.email || b.user?.email}</p>
                    </td>
                    <td className={td}>
                      {SERVICE_LABEL[b.service] || b.service}
                      {(b.tutorId?.displayName || kind(b)) && <p className="text-[13px] text-gray-600">{[b.tutorId?.displayName && `with ${b.tutorId.displayName}`, kind(b)].filter(Boolean).join(' · ')}</p>}
                    </td>
                    <td className={`${td} whitespace-nowrap`}>{fmtDate(b.date)}<p className="text-[13px] text-gray-600">{b.timeSlot}</p></td>
                    <td className={td}><StatusText status={b.status} /></td>
                    <td className={td}><CallLinkCell booking={b} onSaved={fetchBookings} /></td>
                    <td className={td}><Actions b={b} updateStatus={updateStatus} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </AdminPage>
  );
}
