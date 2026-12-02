import { useState } from 'react';
import {
  Mail, Phone, MapPin, MessageSquare, Send,
  CheckCircle, Globe, Zap, Shield, ArrowRight,
} from 'lucide-react';
import api from '../utils/api';
import PageHero from '../components/PageHero';
import { Section, RuledList, pillPrimary } from '../components/Editorial';
import toast from 'react-hot-toast';

const CONTACT_CARDS = [
  {
    icon: Mail,
    label: 'Email Us',
    value: 'info@visiteno.com',
    sub: 'We reply within 24 hours',
    href: 'mailto:info@visiteno.com',
    color: 'bg-blue-700',
  },
  {
    icon: Phone,
    label: 'Call Us',
    value: '+234 701 234 5678',
    sub: 'Mon–Fri, 8 AM – 6 PM (WAT)',
    href: 'tel:+2347012345678',
    color: 'bg-green-700',
  },
  {
    icon: MessageSquare,
    label: 'WhatsApp',
    value: '+234 701 234 5678',
    sub: 'Chat with us any time',
    href: 'https://wa.me/2347012345678',
    color: 'bg-emerald-700',
  },
  {
    icon: MapPin,
    label: 'Headquarters',
    value: 'Lagos, Nigeria',
    sub: 'Also serving GH · GM · CM',
    href: null,
    color: 'bg-orange-600',
  },
];

const SUBJECTS = [
  'General Enquiry',
  'School Listing Help',
  'Study Abroad Services',
  'Find a Tutor',
  'Partnership & Advertising',
  'Technical Support',
  'Other',
];

const TRUST = [
  {
    icon: Zap,
    title: 'Fast Response',
    desc: 'All messages replied to within 24 hours on weekdays.',
    color: 'bg-yellow-100 text-yellow-700',
  },
  {
    icon: Shield,
    title: 'Private & Secure',
    desc: 'Your details are never shared with third parties.',
    color: 'bg-blue-100 text-blue-700',
  },
  {
    icon: Globe,
    title: 'Multi-Country',
    desc: 'We support enquiries from Nigeria, Ghana, Gambia & Cameroon.',
    color: 'bg-green-100 text-green-700',
  },
];

const inp = 'w-full border border-gray-200 rounded-xl px-4 py-3 sm:py-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition bg-white placeholder-gray-400';

export default function Contact() {
  const [form, setForm] = useState({ name: '', email: '', phone: '', subject: '', message: '' });
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/contact', form);
      setSent(true);
      toast.success('Message sent!');
      setForm({ name: '', email: '', phone: '', subject: '', message: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send message');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">

      <PageHero
        compact
        label="Contact"
        title="Talk to a person, not a form."
        intro="Questions about a school listing, a university application abroad, or a tutor — our team replies to every message within one working day."
      >
        <dl className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-6 max-w-5xl">
          {CONTACT_CARDS.map(({ label, value, sub, href }) => (
            <div key={label} className="pt-3 border-t border-gray-900">
              <dt className="text-[12px] font-semibold uppercase tracking-[0.16em] text-gray-600">{label}</dt>
              <dd className="mt-2">
                {href ? (
                  <a href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noreferrer"
                    className="font-display text-[1.2rem] leading-snug text-gray-900 underline underline-offset-4 decoration-gray-300 hover:decoration-gray-900 break-words">{value}</a>
                ) : (
                  <span className="font-display text-[1.2rem] leading-snug text-gray-900">{value}</span>
                )}
                <span className="block mt-1 text-[14px] text-gray-600">{sub}</span>
              </dd>
            </div>
          ))}
        </dl>
      </PageHero>

      {/* ── MAIN: INFO + FORM ─────────────────────────────────────── */}
      <section className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="grid lg:grid-cols-5 gap-12 lg:gap-16 items-start">

          {/* LEFT: Hours + offices */}
          <div className="lg:col-span-2 space-y-10">
            <div>
              <h2 className="font-display font-light text-[2rem] leading-none tracking-[-0.03em] text-gray-900">Office hours <span className="text-gray-400" aria-hidden="true">/</span></h2>
              <dl className="mt-5 border-t border-gray-900">
                {[['Monday – Friday', '8:00 – 18:00 WAT'], ['Saturday', '9:00 – 14:00 WAT'], ['Sunday', 'Closed']].map(([d, h]) => (
                  <div key={d} className="flex justify-between gap-4 py-3 border-b border-gray-900/15 text-[15px]">
                    <dt className="text-gray-800">{d}</dt>
                    <dd className={h === 'Closed' ? 'text-gray-500' : 'text-gray-900 tabular-nums'}>{h}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div>
              <h2 className="font-display font-light text-[2rem] leading-none tracking-[-0.03em] text-gray-900">Where we are <span className="text-gray-400" aria-hidden="true">/</span></h2>
              <ul className="mt-5 border-t border-gray-900">
                {[['ng', 'Nigeria', 'Lagos (head office)'], ['gh', 'Ghana', 'Accra'], ['gm', 'The Gambia', 'Banjul'], ['cm', 'Cameroon', 'Douala']].map(([code, country, city]) => (
                  <li key={country} className="flex items-center gap-4 py-3 border-b border-gray-900/15">
                    <img src={`https://flagcdn.com/w40/${code}.png`} alt="" width="28" height="19" className="w-7 h-auto" />
                    <span className="flex-1 text-[15px] text-gray-900">{country}</span>
                    <span className="text-[14px] text-gray-600">{city}</span>
                  </li>
                ))}
              </ul>
            </div>
            <a href="https://wa.me/2347012345678" target="_blank" rel="noreferrer" className={pillPrimary}>
              <MessageSquare size={17} aria-hidden="true" /> Chat on WhatsApp
            </a>
          </div>

          {/* RIGHT: Contact form */}
          <div className="lg:col-span-3">
            <div className="bg-white border-t-2 border-gray-900 p-5 sm:p-8">
              {sent ? (
                <div className="text-center py-12 sm:py-16">
                  <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-5">
                    <CheckCircle className="text-green-600" size={32} />
                  </div>
                  <h3 className="text-xl font-extrabold text-gray-900 mb-2">Message Sent!</h3>
                  <p className="text-gray-500 text-sm mb-6 max-w-xs mx-auto leading-relaxed">
                    We&apos;ll get back to you within 24 hours. Check your email for a confirmation.
                  </p>
                  <button onClick={() => setSent(false)}
                    className="inline-flex items-center gap-2 bg-green-700 text-white px-7 py-3 rounded-full font-semibold hover:bg-green-800 transition text-sm">
                    <ArrowRight size={14} /> Send Another Message
                  </button>
                </div>
              ) : (
                <>
                  <div className="mb-6">
                    <h2 className="font-display font-light text-[2rem] sm:text-[2.4rem] leading-none tracking-[-0.03em] text-gray-900">Send us a message</h2>
                    <p className="text-gray-700 text-[15px] mt-3">We read every message and reply personally.</p>
                  </div>

                  <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
                    {/* Name + Email */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-1.5">
                          Full Name <span className="text-red-500">*</span>
                        </label>
                        <input required value={form.name} onChange={e => set('name', e.target.value)}
                          className={inp} placeholder="Your full name" />
                      </div>
                      <div>
                        <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-1.5">
                          Email Address <span className="text-red-500">*</span>
                        </label>
                        <input type="email" required value={form.email} onChange={e => set('email', e.target.value)}
                          className={inp} placeholder="you@example.com" />
                      </div>
                    </div>

                    {/* Phone + Subject */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-1.5">Phone Number</label>
                        <input value={form.phone} onChange={e => set('phone', e.target.value)}
                          className={inp} placeholder="+234 800 000 0000" />
                      </div>
                      <div>
                        <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-1.5">Topic</label>
                        <select value={form.subject} onChange={e => set('subject', e.target.value)} className={inp}>
                          <option value="">Select a topic</option>
                          {SUBJECTS.map(s => <option key={s}>{s}</option>)}
                        </select>
                      </div>
                    </div>

                    {/* Message */}
                    <div>
                      <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-1.5">
                        Message <span className="text-red-500">*</span>
                      </label>
                      <textarea required value={form.message} onChange={e => set('message', e.target.value)}
                        className={inp + ' resize-none'} rows={6}
                        placeholder="Tell us how we can help — the more detail, the better." />
                    </div>

                    {/* Submit */}
                    <button type="submit" disabled={loading}
                      className="w-full bg-green-700 text-white py-3.5 sm:py-4 rounded-full font-bold hover:bg-green-800 transition disabled:opacity-60 text-sm flex items-center justify-center gap-2 shadow-lg ">
                      {loading ? (
                        <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Sending…</>
                      ) : (
                        <><Send size={15} /> Send Message</>
                      )}
                    </button>

                    <p className="text-center text-[11px] text-gray-400">
                      Prefer WhatsApp?{' '}
                      <a href="https://wa.me/2347012345678" target="_blank" rel="noreferrer"
                        className="text-green-700 font-semibold hover:underline">
                        Message us directly →
                      </a>
                    </p>
                  </form>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ── WHAT TO EXPECT ──────────────────────────────────────── */}
      <Section tone="paper">
        <RuledList items={TRUST.map(({ title, desc }) => ({ title, desc }))} />
      </Section>
    </div>
  );
}
