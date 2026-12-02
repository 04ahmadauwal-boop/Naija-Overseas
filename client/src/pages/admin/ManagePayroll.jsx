import { useState, useEffect } from 'react';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { Search, Star } from 'lucide-react';
import AdminPage, { th, td, thead, tr } from '../../components/dashboard/AdminPage';
import { Panel, FilterTabs, Empty, Loading, Status, Figures, Facts, Chip, Modal, eyebrow, input, label, btn, btnSm, btnSmOutline, link, box } from '../../components/dashboard/ui';

const STATUSES = [
  ['pending_review',   'Waiting for the student', 'warning'],
  ['review_submitted', 'Ready to check',          'info'],
  ['approved',         'Approved, not paid',      'info'],
  ['disbursed',        'Paid',                    'success'],
  ['on_hold',          'On hold',                 'critical'],
];
const STATUS = Object.fromEntries(STATUSES.map(([v, l, tone]) => [v, { label: l, tone }]));
const PayStatus = ({ status }) => <Status tone={STATUS[status]?.tone || 'neutral'}>{STATUS[status]?.label || status}</Status>;

const fmtDate = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

function StarRow({ rating, size = 12 }) {
  return (
    <span className="inline-flex items-center gap-px" role="img" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => <Star key={n} size={size} aria-hidden="true" className={n <= Math.round(rating) ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300 fill-gray-300'} />)}
    </span>
  );
}

const BankState = ({ bank }) => (bank?.isVerified
  ? <Status tone="success">Checked</Status>
  : bank?.accountNumber ? <Status tone="warning">Not checked</Status> : <Status tone="critical">Missing</Status>);

function PayrollDetailModal({ record, onClose, onUpdate }) {
  const [status, setStatus]   = useState(record.status);
  const [note, setNote]       = useState(record.adminNote || '');
  const [ref, setRef]         = useState(record.disbursementRef || '');
  const [feePercent, setFeePercent] = useState(String(record.platformFeePercent ?? 15));
  const [saving, setSaving]   = useState(false);
  const [verifying, setVerifying] = useState(false);

  const gross = record.grossAmount || 0;
  const previewFee = Math.round((gross * (Number(feePercent) || 0)) / 100);
  const previewNet = gross - previewFee;
  const feeChanged = Number(feePercent) !== record.platformFeePercent;
  const bank = record.tutor?.bankDetails;
  const tutor = record.tutor;
  const student = record.student;
  const money = (n) => `${record.currency} ${Number(n || 0).toLocaleString()}`;

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { status, adminNote: note, disbursementRef: ref };
      const pct = Number(feePercent);
      if (!Number.isNaN(pct) && pct !== record.platformFeePercent) payload.platformFeePercent = pct;
      const { data } = await api.patch(`/tutors/admin/payroll/${record._id}`, payload);
      toast.success(status === 'disbursed' ? 'Marked as paid. We’ve told the tutor.' : 'Saved');
      onUpdate(data.record);
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'We couldn’t save that.');
    } finally {
      setSaving(false);
    }
  };

  const handleVerifyBank = async (verified) => {
    setVerifying(true);
    try {
      await api.patch(`/tutors/admin/bank-details/${tutor._id}/verify`, { verified });
      toast.success(verified ? 'Bank details marked as checked' : 'Bank details unmarked');
      onUpdate({ ...record, tutor: { ...tutor, bankDetails: { ...bank, isVerified: verified } } });
    } catch {
      toast.error('That didn’t work. Please try again.');
    } finally {
      setVerifying(false);
    }
  };

  return (
    <Modal title={record.description || 'Session'} onClose={onClose} width="max-w-xl">
      <div className="space-y-7">
        <p className="-mt-2 text-[13px] text-gray-600">{fmtDate(record.createdAt)} · {tutor?.displayName || tutor?.user?.name} taught {student?.name || 'a student'}</p>

        <section>
          <h3 className={eyebrow}>Money</h3>
          <div className="mt-2">
            <Facts rows={[
              ['Student paid', money(gross)],
              ['Our fee', `${feePercent || 0}% · ${money(previewFee)}`],
              ['Tutor gets', <span key="net" className="text-[16px]">{money(previewNet)}{feeChanged && <span className="block text-[12px] font-normal text-gray-600">was {money(record.netAmount)}</span>}</span>],
            ]} />
          </div>
          <div className="mt-3 flex items-center gap-2">
            <label htmlFor="pr-fee" className="text-[13px] text-gray-700">Change the fee for this session</label>
            <input id="pr-fee" type="number" min="0" max="100" step="0.5" value={feePercent} onChange={(e) => setFeePercent(e.target.value)} className={`${input} py-1.5 w-20`} />
            <span className="text-[13px] text-gray-700">%</span>
          </div>
        </section>

        <section>
          <h3 className={eyebrow}>What the student said</h3>
          {record.studentReview?.rating ? (
            <div className="mt-2">
              <StarRow rating={record.studentReview.rating} size={14} />
              {record.studentReview.comment && <p className="mt-1.5 text-[15px] text-gray-900">“{record.studentReview.comment}”</p>}
              <p className="mt-1 text-[12.5px] text-gray-600">{fmtDate(record.studentReview.submittedAt)}</p>
            </div>
          ) : <p className="mt-2 text-[14px] text-gray-700">The student hasn’t rated this session yet.</p>}
        </section>

        <section>
          <div className="flex items-center justify-between gap-3">
            <h3 className={eyebrow}>Tutor’s bank account</h3>
            <BankState bank={bank} />
          </div>
          {bank?.accountNumber ? (
            <>
              <div className="mt-2">
                <Facts rows={[['Bank', bank.bankName], ['Name on account', bank.accountName], ['Number', bank.accountNumber], ['Type', bank.accountType]]} />
              </div>
              <button type="button" onClick={() => handleVerifyBank(!bank.isVerified)} disabled={verifying} className={`${btnSmOutline} mt-3`}>
                {verifying ? 'Saving…' : bank.isVerified ? 'Unmark as checked' : 'Mark as checked'}
              </button>
            </>
          ) : <p className="mt-2 text-[14px] text-gray-700">They haven’t added bank details yet, so they can’t be paid.</p>}
        </section>

        <form onSubmit={handleSave} className="space-y-4 pt-5 border-t border-gray-900/10">
          <fieldset>
            <legend className={label}>Where this payment is</legend>
            <div className="flex flex-wrap gap-2">
              {STATUSES.map(([v, l]) => <Chip key={v} on={status === v} onClick={() => setStatus(v)}>{l}</Chip>)}
            </div>
          </fieldset>
          {status === 'disbursed' && (
            <div>
              <label htmlFor="pr-ref" className={label}>Transfer reference</label>
              <input id="pr-ref" value={ref} onChange={(e) => setRef(e.target.value)} className={input} />
            </div>
          )}
          <div>
            <label htmlFor="pr-note" className={label}>Note to the tutor <span className="font-normal text-gray-600">sent when you approve or pay</span></label>
            <textarea id="pr-note" rows={2} value={note} onChange={(e) => setNote(e.target.value)} className={`${input} resize-none`} />
          </div>
          <div className="flex items-center gap-5">
            <button type="submit" disabled={saving} className={btn}>{saving ? 'Saving…' : 'Save'}</button>
            <button type="button" onClick={onClose} className={link}>Cancel</button>
          </div>
        </form>
      </div>
    </Modal>
  );
}

export default function ManagePayroll() {
  const [records, setRecords]     = useState([]);
  const [aggregates, setAggregates] = useState([]);
  const [loading, setLoading]     = useState(true);
  const [tab, setTab]             = useState('all');
  const [search, setSearch]       = useState('');
  const [selected, setSelected]   = useState(null);
  const [page, setPage]           = useState(1);
  const [pages, setPages]         = useState(1);
  const [total, setTotal]         = useState(0);
  const [globalFee, setGlobalFee] = useState(15);
  const [feeInput, setFeeInput]   = useState('15');
  const [savingFee, setSavingFee] = useState(false);
  const [showFeePanel, setShowFeePanel] = useState(false);

  useEffect(() => {
    api.get('/settings/platform')
      .then(({ data }) => { setGlobalFee(data.platformFeePercent); setFeeInput(String(data.platformFeePercent)); })
      .catch(() => {});
  }, []);

  const saveGlobalFee = async (e) => {
    e.preventDefault();
    const pct = Number(feeInput);
    if (Number.isNaN(pct) || pct < 0 || pct > 100) { toast.error('Enter a number from 0 to 100.'); return; }
    setSavingFee(true);
    try {
      const { data } = await api.patch('/settings/platform', { platformFeePercent: pct });
      setGlobalFee(data.platformFeePercent);
      setFeeInput(String(data.platformFeePercent));
      toast.success(`Our fee is now ${data.platformFeePercent}% for new sessions`);
      setShowFeePanel(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'We couldn’t change the fee.');
    } finally {
      setSavingFee(false);
    }
  };

  const fetchRecords = async (status = 'all', pg = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: pg, limit: 25 });
      if (status !== 'all') params.set('status', status);
      const { data } = await api.get(`/tutors/admin/payroll?${params}`);
      setRecords(data.records || []);
      setAggregates(data.aggregates || []);
      setPage(data.page || 1);
      setPages(data.pages || 1);
      setTotal(data.total || 0);
    } catch {
      toast.error('We couldn’t load payroll.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchRecords(tab, 1); }, [tab]);

  const getAgg = (status) => aggregates.find((a) => a._id === status);
  const naira = (n) => `₦${(n || 0).toLocaleString()}`;
  const allTotal = aggregates.reduce((s, a) => s + a.total, 0);
  const pendTotal = (getAgg('pending_review')?.total || 0) + (getAgg('review_submitted')?.total || 0);

  const handleUpdate = (updated) => setRecords((prev) => prev.map((r) => (r._id === updated._id ? { ...r, ...updated } : r)));

  const q = search.toLowerCase();
  const filtered = q
    ? records.filter((r) => r.tutor?.displayName?.toLowerCase().includes(q) || r.tutor?.user?.name?.toLowerCase().includes(q) || r.student?.name?.toLowerCase().includes(q))
    : records;

  return (
    <AdminPage
      title="Tutor payroll"
      subtitle="Check each completed session, confirm the tutor’s bank account, then pay them."
      actions={<button type="button" onClick={() => setShowFeePanel((v) => !v)} aria-expanded={showFeePanel} className={btnSmOutline}>Our fee: {globalFee}%</button>}
      toolbar={(
        <>
          <FilterTabs value={tab} onChange={setTab} label="Filter payments"
            options={[['all', 'All'], ...STATUSES.map(([v, l]) => [v, l, getAgg(v)?.count])]} />
          <div className="relative max-w-sm">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" aria-hidden="true" />
            <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tutor or student" aria-label="Search payroll" className={`${input} pl-9`} />
          </div>
        </>
      )}
    >
      <div className="space-y-8 max-w-6xl">
        {showFeePanel && (
          <Panel title="Our fee on new sessions">
            <form onSubmit={saveGlobalFee} className="flex flex-wrap items-end gap-4">
              <div>
                <label htmlFor="g-fee" className={label}>Percent we keep</label>
                <div className="flex items-center gap-2">
                  <input id="g-fee" type="number" min="0" max="100" step="0.5" value={feeInput} onChange={(e) => setFeeInput(e.target.value)} className={`${input} w-24`} />
                  <span className="text-[14px] text-gray-700">%</span>
                </div>
              </div>
              <p className="text-[13px] text-gray-700 pb-2.5">
                On a ₦10,000 session the tutor gets ₦{(10000 - Math.round((10000 * (Number(feeInput) || 0)) / 100)).toLocaleString()}.
              </p>
              <button type="submit" disabled={savingFee} className={btnSm}>{savingFee ? 'Saving…' : 'Save fee'}</button>
            </form>
            <p className="mt-3 text-[12.5px] text-gray-600">Sessions already recorded keep their fee. Open one to change it.</p>
          </Panel>
        )}

        <Figures items={[
          { label: 'Earned by tutors, before our fee', value: naira(allTotal) },
          { label: 'Waiting on a review or check', value: naira(pendTotal) },
          { label: 'Approved, ready to pay', value: naira(getAgg('approved')?.total) },
          { label: 'Paid out', value: naira(getAgg('disbursed')?.total) },
        ]} />

        {loading ? <Loading>Loading payroll…</Loading> : filtered.length === 0 ? (
          <Empty title="Nothing here." />
        ) : (
          <div className={`${box} overflow-x-auto`}>
            <table className="w-full min-w-225">
              <thead className={thead}>
                <tr>{['Tutor', 'Session', 'Tutor gets', 'Rating', 'Bank', 'Status', ''].map((h) => <th key={h} className={th}>{h}</th>)}</tr>
              </thead>
              <tbody>
                {filtered.map((r) => (
                  <tr key={r._id} className={tr}>
                    <td className={td}>
                      <p className="font-semibold text-gray-900">{r.tutor?.displayName || r.tutor?.user?.name || '—'}</p>
                      <p className="text-[13px] text-gray-600">{r.tutor?.user?.email}</p>
                    </td>
                    <td className={`${td} max-w-56`}>
                      <p className="truncate">{r.description}</p>
                      <p className="text-[13px] text-gray-600">{[r.student?.name, fmtDate(r.createdAt)].filter(Boolean).join(' · ')}</p>
                    </td>
                    <td className={`${td} whitespace-nowrap tabular-nums`}>
                      <p className="font-semibold text-gray-900">{r.currency} {r.netAmount?.toLocaleString()}</p>
                      <p className="text-[12.5px] text-gray-600">after {r.platformFeePercent}%</p>
                    </td>
                    <td className={td}>{r.studentReview?.rating ? <StarRow rating={r.studentReview.rating} /> : <span className="text-[13px] text-gray-600">Not yet</span>}</td>
                    <td className={td}><BankState bank={r.tutor?.bankDetails} /></td>
                    <td className={td}><PayStatus status={r.status} /></td>
                    <td className={`${td} text-right`}><button type="button" onClick={() => setSelected(r)} className={link}>Open</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {pages > 1 && (
          <nav aria-label="Payroll pages" className="flex items-center justify-between gap-4">
            <p className="text-[13px] text-gray-600">{total} sessions</p>
            <div className="flex items-center gap-4">
              <button type="button" disabled={page === 1} onClick={() => fetchRecords(tab, page - 1)} className={`${link} disabled:opacity-40`}>Previous</button>
              <span className="text-[13px] text-gray-700">Page {page} of {pages}</span>
              <button type="button" disabled={page === pages} onClick={() => fetchRecords(tab, page + 1)} className={`${link} disabled:opacity-40`}>Next</button>
            </div>
          </nav>
        )}
      </div>

      {selected && (
        <PayrollDetailModal
          record={selected}
          onClose={() => setSelected(null)}
          onUpdate={(updated) => { handleUpdate(updated); setSelected(updated); }}
        />
      )}
    </AdminPage>
  );
}
