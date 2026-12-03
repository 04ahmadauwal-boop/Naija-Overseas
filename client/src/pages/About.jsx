import { Link } from 'react-router-dom';
import PageHero from '../components/PageHero';
import { ArrowRight } from 'lucide-react';
import { Section, SectionHead, RuledList, pillMarigold, textLink } from '../components/Editorial';

const STATS = [
  { n: '100+',    label: 'Schools Listed',      sub: 'Verified & up to date',       color: 'text-green-600',  bg: 'bg-green-50'  },
  { n: '1,000+', label: 'Families Helped',     sub: 'Across West Africa',            color: 'text-blue-600',   bg: 'bg-blue-50'   },
  { n: '4',       label: 'Countries Active',    sub: 'NG · GH · GM · CM',             color: 'text-purple-600', bg: 'bg-purple-50' },
  { n: '30+',     label: 'Partner Universities',sub: 'UK, Canada, EU & more',      color: 'text-orange-600', bg: 'bg-orange-50' },
];

const VALUES = [
  {
    title: 'Our Mission',
    color: 'bg-green-700',
    desc: 'To simplify school discovery and international university admissions for every student and family across West Africa — removing information barriers and levelling the playing field.',
  },
  {
    title: 'Our Vision',
    color: 'bg-blue-700',
    desc: 'A future where every Nigerian and West African student can access quality education — locally and internationally — without barriers, confusion, or unnecessary cost.',
  },
  {
    title: 'Our Values',
    color: 'bg-purple-700',
    desc: 'Transparency, trust, and genuine care for every family. We only recommend what we believe in, and we hold every school and counsellor on our platform to that same standard.',
  },
];

const MILESTONES = [
  { year: '2022', event: 'Education Naija & Overseas founded in Lagos, Nigeria by Yusuf Abdullahi', badge: '01' },
  { year: '2023', event: '100+ schools listed, first 1,000 families served across Nigeria', badge: '02' },
  { year: '2024', event: 'Study Abroad placement service launched — first overseas offers secured', badge: '03' },
  { year: '2025', event: 'Expanded to Ghana, The Gambia & Cameroon — 10,000+ families reached', badge: '04' },
  { year: '2026', event: 'Tutor marketplace launched — 1-on-1 learning from anywhere', badge: '05' },
];

const SERVICES = [
  {
    title: 'Smart School Comparison',
    desc: 'Search and compare hundreds of verified schools across Nigeria and West Africa — fees, facilities, curriculum, and location — all in one place, free forever.',
    link: '/',
    label: 'Browse Schools',
    color: 'bg-green-700',
  },
  {
    title: 'Study Abroad Placement',
    desc: 'End-to-end support: university selection, personal statement coaching, application strategy, and visa guidance for the UK, Canada, Australia, and more.',
    link: '/study-abroad',
    label: 'Learn More',
    color: 'bg-blue-700',
  },
  {
    title: 'Private Tutoring',
    desc: 'Connect with verified tutors for WAEC, JAMB, GCSE, A-Level, SAT, IELTS and more. 1-on-1 sessions online or in-person, at a rate you set.',
    link: '/find-tutoring',
    label: 'Find a Tutor',
    color: 'bg-purple-700',
  },
];

const TEAM = [
  { name: 'Yusuf Abdullahi', role: 'Founder & CEO', init: 'YA', color: 'bg-green-700',  note: 'Lagos, Nigeria'  },
  { name: 'Amara Osei',      role: 'Head of Admissions', init: 'AO', color: 'bg-blue-700',   note: 'Accra, Ghana'    },
  { name: 'Fatima Diallo',   role: 'Lead Counsellor', init: 'FD', color: 'bg-purple-700', note: 'Abuja, Nigeria'  },
  { name: 'Emeka Chukwu',    role: 'Technology Lead', init: 'EC', color: 'bg-orange-600', note: 'Lagos, Nigeria'  },
];

const COUNTRIES = [
  { code: 'ng', name: 'Nigeria',     count: '400+ schools' },
  { code: 'gh', name: 'Ghana',       count: '60+ schools'  },
  { code: 'gm', name: 'The Gambia',  count: '20+ schools'  },
  { code: 'cm', name: 'Cameroon',    count: '20+ schools'  },
];

const WHY = [
  { label: 'Free to search — always', color: 'text-green-500' },
  { label: 'Every school manually verified', color: 'text-green-500' },
  { label: 'Real counsellors, not algorithms', color: 'text-green-500' },
  { label: 'Pay in Naira, Cedis, Dalasi', color: 'text-green-500' },
  { label: 'Serving 4 countries & growing', color: 'text-green-500' },
  { label: 'Discounted first tutor session', color: 'text-green-500' },
];

export default function About() {
  return (
    <div className="min-h-screen">

      <PageHero
        label="About us"
        title="Better school decisions for West African families."
        intro="From finding the right school in Lagos to a place at a UK university — one team, verified data, and counsellors who know both systems."
        image="https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=1100&q=75"
        imageAlt="Graduates throwing their caps in the air"
        actions={[{ label: "Browse schools", to: "/", primary: true }, { label: "Talk to us", to: "/contact" }]}
      />

      {/* ── NUMBERS ─────────────────────────────────────────────── */}
      <section className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 pt-14 sm:pt-20">
        <dl className="grid grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-8">
          {STATS.map(({ n, label, sub }) => (
            <div key={label} className="pt-4 border-t border-gray-900 flex flex-col-reverse">
              <dt className="mt-2 text-[15px] text-gray-700">{label}<span className="block text-[13px] text-gray-500">{sub}</span></dt>
              <dd className="font-display font-light text-[2.75rem] sm:text-[3.5rem] leading-none tracking-[-0.03em] text-gray-900 tabular-nums">{n}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* ── OUR STORY + JOURNEY ───────────────────────────────────── */}
      <Section tone="paper">
        <div className="grid lg:grid-cols-12 gap-x-12 gap-y-12">
          <div className="lg:col-span-6">
            <h2 className="font-display font-light text-[2.4rem] sm:text-[3.1rem] leading-[0.98] tracking-[-0.035em] text-gray-900">
              Our story <span className="text-gray-400" aria-hidden="true">/</span>
            </h2>
            <div className="ph-first mt-6 space-y-4 text-[17px] leading-relaxed text-gray-700 max-w-[60ch]">
              <p>
                Education Naija &amp; Overseas was born from a frustration every Nigerian parent knows: finding the right school took weeks of research, phone calls and visits — with no guarantee the information was accurate.
              </p>
              <p>
                Founder Yusuf Abdullahi set out to build a place where parents could search, compare and decide with confidence, free. Starting in Lagos, the platform grew to cover hundreds of schools across Nigeria.
              </p>
              <p>
                Students asked for help abroad too, so we built a study abroad service with real counsellors. In 2026 we added a tutor marketplace. Today we serve families in four countries.
              </p>
            </div>
            <ul className="mt-8 grid sm:grid-cols-2 gap-x-8 max-w-xl">
              {WHY.map(({ label }) => (
                <li key={label} className="py-2.5 border-t border-gray-900/15 text-[15px] text-gray-800">{label}</li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-5 lg:col-start-8">
            <p className="text-[12px] font-semibold uppercase tracking-[0.18em] text-gray-600 mb-4">Our journey</p>
            <ol className="border-t border-gray-900">
              {MILESTONES.map(({ year, event }) => (
                <li key={year} className="grid grid-cols-[5.5rem_1fr] gap-4 py-4 border-b border-gray-900/15">
                  <span className="font-display text-[1.6rem] leading-none text-gray-900 tabular-nums">{year}</span>
                  <span className="text-[15px] leading-relaxed text-gray-800">{event}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </Section>

      {/* ── MISSION / VISION / VALUES ─────────────────────────────── */}
      <Section tone="forest">
        <div className="grid lg:grid-cols-12 gap-x-12 gap-y-10">
          <div className="lg:col-span-4">
            <h2 className="font-display font-light text-[2.4rem] sm:text-[3.1rem] leading-[0.98] tracking-[-0.035em] text-white">
              What drives us <span className="text-white/35" aria-hidden="true">/</span>
            </h2>
          </div>
          <div className="lg:col-span-8">
            <RuledList items={VALUES.map(({ title, desc }) => ({ title, desc }))} dark />
          </div>
        </div>
      </Section>

      {/* ── SERVICES ──────────────────────────────────────────────── */}
      <Section tone="white">
        <SectionHead title="Three ways we help" label="What we do"
          intro="Every service is built around one goal: giving West African students a fair shot at a great education." />
        <div className="grid md:grid-cols-3 gap-x-10 gap-y-12">
          {SERVICES.map(({ title, desc, link, label }) => (
            <div key={title} className="pt-4 max-md:pt-2.5 border-t border-gray-900 flex flex-col">
              <h3 className="font-display text-[1.6rem] leading-tight text-gray-900">{title}</h3>
              <p className="ph-clamp2 mt-3 max-md:mt-1 text-[15px] leading-relaxed text-gray-700 flex-1">{desc}</p>
              <Link to={link} className={`ph-more mt-5 max-md:mt-0 ${textLink} text-gray-900 self-start`}>{label}</Link>
            </div>
          ))}
        </div>
      </Section>

      {/* ── TEAM + WHERE WE SERVE ─────────────────────────────────── */}
      <Section tone="deep">
        <div className="grid lg:grid-cols-12 gap-x-12 gap-y-14">
          <div className="lg:col-span-7">
            <h2 className="font-display font-light text-[2.4rem] sm:text-[3.1rem] leading-[0.98] tracking-[-0.035em] text-gray-900">
              The team <span className="text-gray-400" aria-hidden="true">/</span>
            </h2>
            <ul className="ph-grid2 mt-8 grid sm:grid-cols-2 gap-x-10">
              {TEAM.map(({ name, role, note }) => (
                <li key={name} className="py-4 max-md:py-2.5 border-t border-gray-900/25">
                  <span className="block font-display text-[1.35rem] leading-tight text-gray-900">{name}</span>
                  <span className="block mt-1 text-[15px] text-gray-800">{role}</span>
                  <span className="block text-[13px] text-gray-600">{note}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="lg:col-span-4 lg:col-start-9">
            <h2 className="font-display font-light text-[2.4rem] sm:text-[3.1rem] leading-[0.98] tracking-[-0.035em] text-gray-900">
              Where <span className="text-gray-400" aria-hidden="true">/</span>
            </h2>
            <ul className="mt-8 border-t border-gray-900">
              {COUNTRIES.map(({ code, name, count }) => (
                <li key={name} className="flex items-center gap-4 py-3.5 border-b border-gray-900/15">
                  <img src={`https://flagcdn.com/w40/${code}.png`} alt="" width="28" height="19" className="w-7 h-auto" />
                  <span className="flex-1 text-[16px] text-gray-900">{name}</span>
                  <span className="text-[14px] text-gray-600 tabular-nums">{count}</span>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-[14px] text-gray-700">More countries are coming. <Link to="/contact" className="underline underline-offset-4 text-gray-900">Get notified</Link>.</p>
          </div>
        </div>
      </Section>

      {/* ── CTA + CONTACT ─────────────────────────────────────────── */}
      <Section tone="forest">
        <div className="grid lg:grid-cols-12 gap-x-12 gap-y-10 items-end">
          <div className="lg:col-span-7">
            <h2 className="font-display font-light text-[2.4rem] sm:text-[3.3rem] leading-[1] tracking-[-0.035em] text-white max-w-[18ch]">
              Ready to make a better education decision?
            </h2>
            <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3">
              <Link to="/" className={pillMarigold}>Compare schools <ArrowRight size={16} aria-hidden="true" /></Link>
              <Link to="/study-abroad" className={`${textLink} text-white`}>Study abroad</Link>
              <Link to="/find-tutoring" className={`${textLink} text-white`}>Find a tutor</Link>
            </div>
          </div>
          <dl className="lg:col-span-4 lg:col-start-9 text-[15px]">
            {[['Website', 'www.visiteno.com', 'https://visiteno.com'], ['Email', 'info@visiteno.com', 'mailto:info@visiteno.com'], ['Head office', 'Lagos, Nigeria', null]].map(([k, v, href]) => (
              <div key={k} className="py-3 border-t border-white/25 flex justify-between gap-4">
                <dt className="text-white/65">{k}</dt>
                <dd className="text-white text-right">{href ? <a href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noreferrer" className="underline underline-offset-4 decoration-1">{v}</a> : v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </Section>
    </div>
  );
}
