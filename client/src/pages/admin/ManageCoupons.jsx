import { useState, useEffect } from 'react';
import { Plus } from 'lucide-react';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import AdminPage, { th, td, thead, tr } from '../../components/dashboard/AdminPage';
import { Empty, Loading, Status, Chip, Modal, input, label, btn, btnSm, link, linkDanger, box } from '../../components/dashboard/ui';

const EMPTY_FORM = { code: '', type: 'percent', value: 20, maxUses: '', expiresAt: '' };
const CONSULT_FEE = 10000; // naira — the consultation price these codes discount
const fmtDate = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

export default function ManageCoupons() {
  const [coupons, setCoupons]     = useState([]);
  const [loading, setLoading]     = useState(true);
  const [showForm, setShowForm]   = useState(false);
  const [form, setForm]           = useState(EMPTY_FORM);
  const [saving, setSaving]       = useState(false);
  const [toggling, setToggling]   = useState(null);
  const [deleting, setDeleting]   = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/coupons');
      setCoupons(data.coupons);
    } catch {
      toast.error('We couldn’t load coupons.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const closeForm = () => { setShowForm(false); setForm(EMPTY_FORM); };

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/coupons', {
        code: form.code.trim().toUpperCase(),
        type: form.type,
        value: form.type === 'full' ? 100 : Number(form.value),
        maxUses: form.maxUses ? Number(form.maxUses) : null,
        expiresAt: form.expiresAt || null,
      });
      toast.success(`${form.code.trim().toUpperCase()} is ready to use`);
      closeForm();
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'We couldn’t create that coupon.');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (coupon) => {
    setToggling(coupon._id);
    try {
      await api.patch(`/coupons/${coupon._id}`, { isActive: !coupon.isActive });
      setCoupons((prev) => prev.map((c) => c._id === coupon._id ? { ...c, isActive: !c.isActive } : c));
      toast.success(coupon.isActive ? 'Switched off' : 'Switched on');
    } catch {
      toast.error('That didn’t work. Please try again.');
    } finally {
      setToggling(null);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this coupon? This can’t be undone.')) return;
    setDeleting(id);
    try {
      await api.delete(`/coupons/${id}`);
      setCoupons((prev) => prev.filter((c) => c._id !== id));
      toast.success('Coupon deleted');
    } catch {
      toast.error('We couldn’t delete that coupon.');
    } finally {
      setDeleting(null);
    }
  };

  const activeCount = coupons.filter((c) => c.isActive).length;

  return (
    <AdminPage
      title="Coupons"
      subtitle={`Discount codes for study abroad consultations. ${activeCount} switched on.`}
      actions={<button type="button" onClick={() => setShowForm(true)} className={btn}><Plus size={15} aria-hidden="true" /> New coupon</button>}
    >
      {showForm && (
        <Modal title="New coupon" onClose={closeForm} width="max-w-md">
          <form onSubmit={handleCreate} className="space-y-5">
            <div>
              <label htmlFor="c-code" className={label}>Code</label>
              <input id="c-code" required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                className={`${input} font-mono tracking-widest uppercase`} placeholder="WELCOME50" maxLength={20} />
              <p className="mt-1 text-[12.5px] text-gray-600">Letters, numbers and hyphens.</p>
            </div>
            <fieldset>
              <legend className={label}>Discount</legend>
              <div className="flex gap-2">
                <Chip on={form.type === 'percent'} onClick={() => setForm({ ...form, type: 'percent' })}>Part of the fee</Chip>
                <Chip on={form.type === 'full'} onClick={() => setForm({ ...form, type: 'full' })}>Free</Chip>
              </div>
            </fieldset>
            {form.type === 'percent' ? (
              <div>
                <label htmlFor="c-pct" className={label}>Percent off</label>
                <div className="flex items-center gap-2">
                  <input id="c-pct" type="number" required min={1} max={99} value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} className={`${input} w-28`} />
                  <span className="text-[14px] text-gray-700">%</span>
                </div>
                <p className="mt-1 text-[12.5px] text-gray-600">They’ll pay ₦{Math.round((1 - form.value / 100) * CONSULT_FEE).toLocaleString()} instead of ₦{CONSULT_FEE.toLocaleString()}.</p>
              </div>
            ) : (
              <p className="text-[14px] text-gray-800">The consultation will be completely free with this code.</p>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="c-max" className={label}>Times it can be used</label>
                <input id="c-max" type="number" min={1} value={form.maxUses} onChange={(e) => setForm({ ...form, maxUses: e.target.value })} className={input} placeholder="No limit" />
              </div>
              <div>
                <label htmlFor="c-exp" className={label}>Stops working on</label>
                <input id="c-exp" type="date" value={form.expiresAt} onChange={(e) => setForm({ ...form, expiresAt: e.target.value })} className={input} min={new Date().toISOString().split('T')[0]} />
              </div>
            </div>
            <div className="flex items-center gap-5">
              <button type="submit" disabled={saving} className={btn}>{saving ? 'Creating…' : 'Create coupon'}</button>
              <button type="button" onClick={closeForm} className={link}>Cancel</button>
            </div>
          </form>
        </Modal>
      )}

      {loading ? <Loading>Loading coupons…</Loading> : coupons.length === 0 ? (
        <Empty title="No coupons yet." action={<button type="button" onClick={() => setShowForm(true)} className={btnSm}>Create the first one</button>}>
          Codes are handy for partner schools, events and people you want to thank.
        </Empty>
      ) : (
        <div className={`${box} overflow-x-auto max-w-5xl`}>
          <table className="w-full min-w-180">
            <thead className={thead}>
              <tr>{['Code', 'Discount', 'Used', 'Ends', 'Status', ''].map((h) => <th key={h} className={th}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {coupons.map((c) => {
                const expired = c.expiresAt && new Date() > new Date(c.expiresAt);
                const maxedOut = c.maxUses !== null && c.usedCount >= c.maxUses;
                const status = !c.isActive ? ['neutral', 'Off'] : expired ? ['neutral', 'Expired'] : maxedOut ? ['warning', 'Used up'] : ['success', 'On'];
                return (
                  <tr key={c._id} className={tr}>
                    <td className={`${td} font-mono font-semibold tracking-widest text-gray-900`}>{c.code}</td>
                    <td className={td}>
                      {c.type === 'full' ? 'Free' : `${c.value}% off`}
                      {c.type === 'percent' && <p className="text-[12.5px] text-gray-600">pays ₦{(CONSULT_FEE - Math.round((c.value / 100) * CONSULT_FEE)).toLocaleString()}</p>}
                    </td>
                    <td className={`${td} tabular-nums`}>{c.usedCount} of {c.maxUses === null ? 'unlimited' : c.maxUses}</td>
                    <td className={`${td} whitespace-nowrap`}>{c.expiresAt ? fmtDate(c.expiresAt) : 'Never'}</td>
                    <td className={td}><Status tone={status[0]}>{status[1]}</Status></td>
                    <td className={`${td} text-right whitespace-nowrap`}>
                      <span className="inline-flex items-center gap-4">
                        <button type="button" onClick={() => toggleActive(c)} disabled={toggling === c._id} className={link}>{c.isActive ? 'Switch off' : 'Switch on'}</button>
                        <button type="button" onClick={() => handleDelete(c._id)} disabled={deleting === c._id} className={linkDanger}>Delete</button>
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </AdminPage>
  );
}
