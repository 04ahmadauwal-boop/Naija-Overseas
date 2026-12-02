import { useState, useEffect } from 'react';
import { Plus, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import AdminPage from '../../components/dashboard/AdminPage';
import { Panel, Loading, Chip, input, label, btn, link, linkDanger } from '../../components/dashboard/ui';

const THEMES = [
  { value: 'dark',  label: 'Marigold', color: '#f4b81f' },
  { value: 'green', label: 'Forest',   color: '#214a36' },
  { value: 'blue',  label: 'Atlantic', color: '#233a65' },
];

const DEFAULT_FORM = {
  badge:    'For School Owners',
  headline: 'Reach thousands of parents actively searching for schools right now.',
  body:     "List your school on Nigeria's fastest-growing education platform. Get verified, get discovered, and fill your admission slots faster than ever before.",
  ctaLabel: 'List Your School',
  ctaLink:  '/list-your-school',
  stats: [
    { value: '3x',   label: 'More enquiries on average' },
    { value: '24h',  label: 'Approval turnaround'       },
    { value: 'Free', label: 'To list your school'        },
    { value: '10k+', label: 'Monthly active parents'    },
  ],
  bullets: [
    'Full school profile page',
    'Search & comparison visibility',
    'Direct enquiry routing',
    'Admin management tools',
    'Monthly performance report',
    'Featured listing option',
  ],
  bgTheme: 'dark',
  bgImage: '',
};

function Field({ id, text, hint, children }) {
  return (
    <div>
      <label htmlFor={id} className={label}>{text}{hint && <span className="ml-1.5 font-normal text-gray-600">{hint}</span>}</label>
      {children}
    </div>
  );
}

export default function ManageBanner() {
  const [form, setForm]       = useState(DEFAULT_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving]   = useState(false);

  useEffect(() => {
    api.get('/banner')
      .then(({ data }) => {
        const b = data.banner || {};
        setForm({
          badge:    b.badge    || DEFAULT_FORM.badge,
          headline: b.headline || DEFAULT_FORM.headline,
          body:     b.body     || DEFAULT_FORM.body,
          ctaLabel: b.ctaLabel || DEFAULT_FORM.ctaLabel,
          ctaLink:  b.ctaLink  || DEFAULT_FORM.ctaLink,
          stats:    b.stats?.length   ? b.stats   : DEFAULT_FORM.stats,
          bullets:  b.bullets?.length ? b.bullets : DEFAULT_FORM.bullets,
          bgTheme:  b.bgTheme  || DEFAULT_FORM.bgTheme,
          bgImage:  b.bgImage  || '',
        });
      })
      .catch(() => toast.error('We couldn’t load the current banner.'))
      .finally(() => setLoading(false));
  }, []);

  const set       = (key, val) => setForm((f) => ({ ...f, [key]: val }));
  const setStat   = (i, key, val) => setForm((f) => { const s = [...f.stats]; s[i] = { ...s[i], [key]: val }; return { ...f, stats: s }; });
  const setBullet = (i, val)      => setForm((f) => { const b = [...f.bullets]; b[i] = val; return { ...f, bullets: b }; });
  const addBullet    = ()  => setForm((f) => ({ ...f, bullets: [...f.bullets, ''] }));
  const removeBullet = (i) => setForm((f) => ({ ...f, bullets: f.bullets.filter((_, j) => j !== i) }));

  const save = async (e) => {
    e?.preventDefault();
    if (!form.headline.trim() || !form.ctaLabel.trim()) {
      toast.error('The headline and button text can’t be empty.');
      return;
    }
    setSaving(true);
    try {
      await api.put('/banner', form);
      toast.success('Saved. It’s live on the home page now.');
    } catch (err) {
      toast.error(`We couldn’t save the banner: ${err.response?.data?.message || err.message || 'unknown error'}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminPage
      title="Home banner"
      subtitle="The school-owner banner on the home page. Saving publishes it straight away."
      actions={<Link to="/" target="_blank" className={link}>See the home page <ExternalLink size={13} aria-hidden="true" /></Link>}
    >
      {loading ? <Loading /> : (
        <form onSubmit={save} className="space-y-6 max-w-3xl">
          <Panel title="Words">
            <div className="space-y-4">
              <Field id="b-badge" text="Small label above the headline"><input id="b-badge" value={form.badge} onChange={(e) => set('badge', e.target.value)} className={input} /></Field>
              <Field id="b-head" text="Headline"><textarea id="b-head" value={form.headline} onChange={(e) => set('headline', e.target.value)} rows={2} className={`${input} resize-none`} /></Field>
              <Field id="b-body" text="Supporting text"><textarea id="b-body" value={form.body} onChange={(e) => set('body', e.target.value)} rows={3} className={`${input} resize-none`} /></Field>
              <div className="grid sm:grid-cols-2 gap-4">
                <Field id="b-cta" text="Button text"><input id="b-cta" value={form.ctaLabel} onChange={(e) => set('ctaLabel', e.target.value)} className={input} /></Field>
                <Field id="b-link" text="Button goes to"><input id="b-link" value={form.ctaLink} onChange={(e) => set('ctaLink', e.target.value)} className={input} placeholder="/list-your-school" /></Field>
              </div>
            </div>
          </Panel>

          <Panel title="Look">
            <div className="space-y-4">
              <fieldset>
                <legend className={label}>Colour</legend>
                <div className="flex flex-wrap gap-2">
                  {THEMES.map((t) => (
                    <Chip key={t.value} on={form.bgTheme === t.value} onClick={() => set('bgTheme', t.value)}>
                      <span className="inline-flex items-center gap-2">
                        <span className="w-3.5 h-3.5 rounded-full border border-gray-900/20" style={{ background: t.color }} aria-hidden="true" />{t.label}
                      </span>
                    </Chip>
                  ))}
                </div>
              </fieldset>
              <Field id="b-img" text="Background photo link" hint="optional, replaces the colour">
                <input id="b-img" value={form.bgImage} onChange={(e) => set('bgImage', e.target.value)} className={input} placeholder="https://…" />
                {form.bgImage && (
                  <div className="mt-2 h-24 overflow-hidden border border-gray-900/10">
                    <img src={form.bgImage} alt="Background preview" className="w-full h-full object-cover" onError={(e) => { e.target.style.display = 'none'; }} />
                  </div>
                )}
              </Field>
            </div>
          </Panel>

          <Panel title="Four numbers">
            <div className="space-y-3">
              {form.stats.map((s, i) => (
                <div key={i} className="grid grid-cols-[6rem_minmax(0,1fr)] gap-2">
                  <input value={s.value} onChange={(e) => setStat(i, 'value', e.target.value)} className={input} aria-label={`Number ${i + 1}`} placeholder="3x" />
                  <input value={s.label} onChange={(e) => setStat(i, 'label', e.target.value)} className={input} aria-label={`What number ${i + 1} means`} placeholder="More enquiries on average" />
                </div>
              ))}
            </div>
          </Panel>

          <Panel title="What schools get" action={form.bullets.length < 8 && (
            <button type="button" onClick={addBullet} className={link}><Plus size={13} aria-hidden="true" /> Add a line</button>
          )}>
            <ol className="space-y-2">
              {form.bullets.map((b, i) => (
                <li key={i} className="flex items-center gap-3">
                  <span className="w-4 text-[13px] text-gray-600 tabular-nums">{i + 1}</span>
                  <input value={b} onChange={(e) => setBullet(i, e.target.value)} className={`${input} flex-1`} aria-label={`Line ${i + 1}`} />
                  <button type="button" onClick={() => removeBullet(i)} className={linkDanger}>Remove</button>
                </li>
              ))}
            </ol>
          </Panel>

          <div className="sticky bottom-4 z-20">
            <button type="submit" disabled={saving} className={`${btn} shadow-lg`}>{saving ? 'Saving…' : 'Save and publish'}</button>
          </div>
        </form>
      )}
    </AdminPage>
  );
}
