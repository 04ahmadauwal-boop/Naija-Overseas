import { useState, useEffect } from 'react';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import AdminPage from '../../components/dashboard/AdminPage';
import { Panel, Loading, Status, Toggle, input, btn, btnSm, linkDanger, link } from '../../components/dashboard/ui';

const DAY_KEYS  = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const ALL_SLOTS = [
  '8:00 AM','9:00 AM','10:00 AM','11:00 AM','12:00 PM',
  '1:00 PM','2:00 PM','3:00 PM','4:00 PM','5:00 PM','6:00 PM',
];
const DEFAULT_SLOTS = ['9:00 AM','10:00 AM','11:00 AM','12:00 PM','2:00 PM','3:00 PM','4:00 PM','5:00 PM'];

const dayDefault = (enabled) => ({ enabled, slots: enabled ? DEFAULT_SLOTS : [] });

/** Small time toggles in a row. */
function SlotPicker({ slots, onToggle, label: aria }) {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label={aria}>
      {ALL_SLOTS.map((slot) => {
        const on = slots.includes(slot);
        return (
          <button key={slot} type="button" onClick={() => onToggle(slot)} aria-pressed={on}
            className={`min-h-8 px-2.5 text-[12.5px] border tabular-nums transition-colors ${on ? 'bg-gray-900 border-gray-900 text-white font-semibold' : 'bg-white border-gray-900/20 text-gray-700 hover:border-gray-900'}`}>
            {slot}
          </button>
        );
      })}
    </div>
  );
}

export default function ManageConsultationSlots() {
  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [newOverrideDate, setNewOverrideDate] = useState('');
  const [newOverrideEnabled, setNewOverrideEnabled] = useState(true);
  const [previewDate, setPreviewDate] = useState('');
  const [previewSlots, setPreviewSlots] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [calMonth, setCalMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  useEffect(() => {
    api.get('/study-abroad/admin/availability')
      .then(({ data }) => {
        const c = { ...data };
        DAY_KEYS.forEach((key, i) => { if (!c[key]) c[key] = dayDefault(i >= 1 && i <= 5); });
        if (!c.dateOverrides) c.dateOverrides = [];
        setConfig(c);
      })
      .catch(() => toast.error('We couldn’t load the schedule.'))
      .finally(() => setLoading(false));
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      const payload = {};
      DAY_KEYS.forEach((key) => { payload[key] = config[key]; });
      payload.dateOverrides = config.dateOverrides;
      await api.put('/study-abroad/admin/availability', payload);
      toast.success('Saved. Students see the new times now.');
    } catch {
      toast.error('We couldn’t save the schedule.');
    } finally {
      setSaving(false);
    }
  };

  const toggleDay = (key) => {
    setConfig((c) => ({
      ...c,
      [key]: { ...c[key], enabled: !c[key].enabled, slots: !c[key].enabled && c[key].slots.length === 0 ? DEFAULT_SLOTS : c[key].slots },
    }));
  };

  const sortSlots = (arr) => arr.sort((a, b) => ALL_SLOTS.indexOf(a) - ALL_SLOTS.indexOf(b));

  const toggleSlot = (key, slot) => {
    setConfig((c) => {
      const cur = c[key].slots;
      const next = sortSlots(cur.includes(slot) ? cur.filter((s) => s !== slot) : [...cur, slot]);
      return { ...c, [key]: { ...c[key], slots: next } };
    });
  };

  const addOverride = (e) => {
    e.preventDefault();
    if (!newOverrideDate) return toast.error('Choose a date first.');
    if (config.dateOverrides.find((o) => o.date === newOverrideDate)) return toast.error('That date already has its own times.');
    const dayOfWeek = new Date(`${newOverrideDate}T12:00:00Z`).getUTCDay();
    const baseSlots = config[DAY_KEYS[dayOfWeek]]?.slots || [];
    setConfig((c) => ({
      ...c,
      dateOverrides: [...c.dateOverrides, { date: newOverrideDate, enabled: newOverrideEnabled, slots: newOverrideEnabled ? baseSlots : [] }]
        .sort((a, b) => a.date.localeCompare(b.date)),
    }));
    setNewOverrideDate('');
  };

  const removeOverride = (date) => setConfig((c) => ({ ...c, dateOverrides: c.dateOverrides.filter((o) => o.date !== date) }));

  const toggleOverrideSlot = (date, slot) => {
    setConfig((c) => ({
      ...c,
      dateOverrides: c.dateOverrides.map((o) => {
        if (o.date !== date) return o;
        return { ...o, slots: sortSlots(o.slots.includes(slot) ? o.slots.filter((s) => s !== slot) : [...o.slots, slot]) };
      }),
    }));
  };

  const toggleOverrideEnabled = (date) => {
    setConfig((c) => ({ ...c, dateOverrides: c.dateOverrides.map((o) => (o.date !== date ? o : { ...o, enabled: !o.enabled })) }));
  };

  const loadPreview = async (dateStr) => {
    setPreviewDate(dateStr);
    setPreviewSlots(null);
    setPreviewLoading(true);
    try {
      const { data } = await api.get(`/study-abroad/slots?date=${dateStr}`);
      setPreviewSlots(data);
    } catch {
      setPreviewSlots({ enabled: false, slots: [] });
    } finally {
      setPreviewLoading(false);
    }
  };

  const fmtDate = (ds) => {
    if (!ds) return '';
    const [y, m, d] = ds.split('-');
    return new Date(y, m - 1, d).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  };

  const saveButton = <button type="button" onClick={save} disabled={saving || !config} className={btn}>{saving ? 'Saving…' : 'Save schedule'}</button>;

  if (loading || !config) {
    return <AdminPage title="Consultation times" actions={saveButton}><Loading /></AdminPage>;
  }

  const calYear = calMonth.getFullYear();
  const calMonthIdx = calMonth.getMonth();
  const daysInMonth = new Date(calYear, calMonthIdx + 1, 0).getDate();
  const firstDay = new Date(calYear, calMonthIdx, 1).getDay();
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const canGoPrev = calMonth > new Date(today.getFullYear(), today.getMonth(), 1);

  return (
    <AdminPage title="Consultation times" subtitle="When students can book a study abroad call. Times are Lagos time." actions={saveButton}>
      <div className="grid xl:grid-cols-2 gap-6 items-start max-w-6xl">
        <Panel title="Every week" bodyClass="">
          <ul>
            {DAY_KEYS.map((key, i) => (
              <li key={key} className="px-5 py-4 border-b border-gray-900/10 last:border-0">
                <Toggle on={config[key].enabled} onChange={() => toggleDay(key)}
                  hint={config[key].enabled ? (config[key].slots.length ? `${config[key].slots.length} times open` : 'No times chosen, so it shows as closed') : 'Closed'}>
                  {DAY_NAMES[i]}
                </Toggle>
                {config[key].enabled && (
                  <div className="mt-3"><SlotPicker slots={config[key].slots} onToggle={(s) => toggleSlot(key, s)} label={`${DAY_NAMES[i]} times`} /></div>
                )}
              </li>
            ))}
          </ul>
        </Panel>

        <div className="space-y-6">
          <Panel title="One-off dates">
            <p className="-mt-1 mb-4 text-[14px] text-gray-700">Close a public holiday, or open different times on a particular day.</p>
            <form onSubmit={addOverride} className="flex flex-wrap gap-2 mb-4">
              <input type="date" aria-label="Date" value={newOverrideDate} min={new Date().toISOString().split('T')[0]}
                onChange={(e) => setNewOverrideDate(e.target.value)} className={`${input} flex-1 min-w-40`} />
              <select aria-label="Open or closed" value={String(newOverrideEnabled)} onChange={(e) => setNewOverrideEnabled(e.target.value === 'true')} className={`${input} w-auto`}>
                <option value="true">Open, my own times</option>
                <option value="false">Closed all day</option>
              </select>
              <button type="submit" className={btnSm}>Add date</button>
            </form>

            {config.dateOverrides.length === 0 ? (
              <p className="text-[14px] text-gray-600">None yet. Every day follows the weekly times.</p>
            ) : (
              <ul className="border-t border-gray-900/10 max-h-96 overflow-y-auto">
                {config.dateOverrides.map((ov) => (
                  <li key={ov.date} className="py-3 border-b border-gray-900/10">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[14px] font-semibold text-gray-900">{fmtDate(ov.date)}</span>
                      <span className="flex items-center gap-4">
                        <button type="button" onClick={() => toggleOverrideEnabled(ov.date)} className={link}>
                          <Status tone={ov.enabled ? 'info' : 'critical'}>{ov.enabled ? 'Open' : 'Closed'}</Status>
                        </button>
                        <button type="button" onClick={() => removeOverride(ov.date)} className={linkDanger}>Remove</button>
                      </span>
                    </div>
                    {ov.enabled && <div className="mt-2"><SlotPicker slots={ov.slots} onToggle={(s) => toggleOverrideSlot(ov.date, s)} label={`Times on ${fmtDate(ov.date)}`} /></div>}
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Who’s booked">
            <p className="-mt-1 mb-4 text-[14px] text-gray-700">Choose a date to see which times are taken. This shows the saved schedule.</p>
            <div className="flex items-center justify-between mb-2">
              <button type="button" onClick={() => setCalMonth(new Date(calYear, calMonthIdx - 1, 1))} disabled={!canGoPrev} aria-label="Previous month"
                className="w-9 h-9 flex items-center justify-center border border-gray-900/20 disabled:opacity-30 hover:border-gray-900"><ChevronLeft size={15} aria-hidden="true" /></button>
              <span className="font-display text-[1.2rem] text-gray-900">{calMonth.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</span>
              <button type="button" onClick={() => setCalMonth(new Date(calYear, calMonthIdx + 1, 1))} aria-label="Next month"
                className="w-9 h-9 flex items-center justify-center border border-gray-900/20 hover:border-gray-900"><ChevronRight size={15} aria-hidden="true" /></button>
            </div>
            <div className="grid grid-cols-7 border-b border-gray-900/15 mb-1">
              {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <div key={i} className="text-center text-[12px] font-semibold text-gray-600 py-1">{d}</div>)}
            </div>
            <div className="grid grid-cols-7 gap-px mb-4">
              {Array.from({ length: firstDay }).map((_, i) => <div key={`e${i}`} />)}
              {Array.from({ length: daysInMonth }).map((_, i) => {
                const day = i + 1;
                const isPast = new Date(calYear, calMonthIdx, day) < today;
                const dateStr = `${calYear}-${String(calMonthIdx + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                const isSelected = previewDate === dateStr;
                const hasOverride = config.dateOverrides.some((o) => o.date === dateStr);
                return (
                  <button key={day} type="button" onClick={() => loadPreview(dateStr)} aria-pressed={isSelected}
                    className={`aspect-square text-[13px] tabular-nums flex items-center justify-center transition-colors
                      ${isSelected ? 'bg-gray-900 text-white font-semibold' : isPast ? 'text-gray-400' : 'text-gray-900 hover:bg-paper-deep'}
                      ${hasOverride && !isSelected ? 'underline decoration-2 decoration-yellow-400 underline-offset-4' : ''}`}>
                    {day}
                  </button>
                );
              })}
            </div>
            <p className="text-[12.5px] text-gray-600 mb-3">Dates with their own times are underlined.</p>

            {previewDate && (
              <div className="pt-3 border-t border-gray-900/10">
                <p className="text-[14px] font-semibold text-gray-900 mb-2">{fmtDate(previewDate)}</p>
                {previewLoading ? <p className="text-[13px] text-gray-600">Loading…</p>
                  : !previewSlots?.enabled || previewSlots?.slots?.length === 0 ? <p className="text-[14px] text-gray-700">Closed that day.</p>
                  : (
                    <ul className="grid grid-cols-3 sm:grid-cols-4 gap-x-4 gap-y-1">
                      {previewSlots.slots.map(({ time, booked }) => (
                        <li key={time} className="flex items-center justify-between gap-2 py-1 border-b border-gray-900/10 text-[13px]">
                          <span className="tabular-nums text-gray-900">{time}</span>
                          <Status tone={booked ? 'critical' : 'success'}>{booked ? 'Taken' : 'Free'}</Status>
                        </li>
                      ))}
                    </ul>
                  )}
              </div>
            )}
          </Panel>
        </div>
      </div>

      <div className="mt-6">{saveButton}</div>
    </AdminPage>
  );
}
