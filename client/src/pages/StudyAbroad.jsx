import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Globe, BookOpen, Plane, FileText, CheckCircle, Star,
  Clock, X, ArrowRight, ChevronLeft, ChevronRight,
  Users, Award, Shield, Zap, Phone, Mail,
  GraduationCap, MapPin, TrendingUp, Heart, ArrowUpRight
} from 'lucide-react';
import api from '../utils/api';
import { ConsultAside, ConsultMobileHeader, ConsultSteps } from '../components/ConsultModalParts';
import { Section, SectionHead, RuledList, NumberRow, Steps, Quotes, FAQBlock, pillPrimary, pillMarigold, textLink } from '../components/Editorial';
import toast from 'react-hot-toast';
import { initializePaystack } from '../utils/paystack';

/* ─── DATA ──────────────────────────────────────────────────── */

function FlagImg({ code, w = 40, className = '' }) {
  return (
    <img
      src={`https://flagcdn.com/w${w}/${code}.png`}
      alt={code}
      className={`inline-block ${className}`}
    />
  );
}

const HERO_SLIDES = [
  {
    country: 'United Kingdom',
    code: 'gb',
    tagline: 'World-Class Education, Centuries of Excellence',
    subtitle: 'Study at some of the world\'s most prestigious universities. 3-year undergraduate degrees, globally recognised qualifications, and a vibrant multicultural campus life.',
    bg: 'https://images.unsplash.com/photo-1549918864-48ac978761a4?auto=format&fit=crop&w=1920&q=80',
    accent: 'from-blue-950/90 via-blue-900/75',
    badge: 'bg-blue-600',
    universities: [
      { name: 'University of Oxford', rank: '#1 World Ranking' },
      { name: 'University of Cambridge', rank: '#2 World Ranking' },
      { name: 'Imperial College London', rank: 'Top 10 Globally' },
    ],
    stats: ['130+ Universities', '3-Year Degrees', 'Post-Study Work Visa'],
    intakes: 'September & January',
  },
  {
    country: 'Canada',
    code: 'ca',
    tagline: 'Quality Education with Post-Study Work Rights',
    subtitle: 'Canada offers world-class education at affordable costs, with pathways to permanent residency. Enjoy up to 3 years of post-graduation work permit after your degree.',
    bg: 'https://images.unsplash.com/photo-1503614472-8c93d56e92ce?auto=format&fit=crop&w=1920&q=80',
    accent: 'from-red-950/90 via-red-900/75',
    badge: 'bg-red-600',
    universities: [
      { name: 'University of Toronto', rank: '#21 World Ranking' },
      { name: 'UBC Vancouver', rank: '#34 World Ranking' },
      { name: 'McGill University', rank: '#37 World Ranking' },
    ],
    stats: ['100+ Universities', 'PGWP up to 3 Years', 'PR Pathway'],
    intakes: 'January, May & September',
  },
  {
    country: 'United States',
    code: 'us',
    tagline: 'Home to the World\'s Most Prestigious Universities',
    subtitle: 'Study at Ivy League institutions and state universities with world-leading research facilities, strong alumni networks, and life-changing scholarship opportunities.',
    bg: 'https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=1920&q=80',
    accent: 'from-indigo-950/90 via-indigo-900/75',
    badge: 'bg-indigo-600',
    universities: [
      { name: 'Harvard University', rank: '#3 World Ranking' },
      { name: 'Massachusetts Institute of Technology', rank: '#1 World Ranking' },
      { name: 'Stanford University', rank: '#5 World Ranking' },
    ],
    stats: ['4,000+ Universities', 'OPT/CPT Work', 'F-1 Student Visa'],
    intakes: 'August & January',
  },
];

const DESTINATIONS = [
  { slug: 'united-kingdom', code: 'gb', country: 'United Kingdom', unis: '130+', highlight: 'Top-ranked universities', image: 'https://images.unsplash.com/photo-1612563958093-2c3bcfbd8760?auto=format&fit=crop&w=800&q=80' },
  { slug: 'canada', code: 'ca', country: 'Canada', unis: '100+', highlight: 'Post-study work visa & PR', image: 'https://images.unsplash.com/photo-1503614472-8c93d56e92ce?auto=format&fit=crop&w=800&q=80' },
  { slug: 'united-states', code: 'us', country: 'United States', unis: '4,000+', highlight: 'Ivy League institutions', image: 'https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=800&q=80' },
  { slug: 'australia', code: 'au', country: 'Australia', unis: '40+', highlight: 'Fast student visa', image: 'https://images.unsplash.com/photo-1523482580672-f109ba8cb9be?auto=format&fit=crop&w=800&q=80' },
  { slug: 'germany', code: 'de', country: 'Germany', unis: '380+', highlight: 'Tuition-free options', image: 'https://images.unsplash.com/photo-1467269204594-9661b134dd2b?auto=format&fit=crop&w=800&q=80' },
  { slug: 'ireland', code: 'ie', country: 'Ireland', unis: '30+', highlight: 'English-speaking EU', image: 'https://images.unsplash.com/photo-1530608031805-8e170c1b793a?auto=format&fit=crop&w=800&q=80' },
  { slug: 'netherlands', code: 'nl', country: 'Netherlands', unis: '50+', highlight: '2,200+ English programs', image: 'https://images.unsplash.com/photo-1512470876302-972faa2aa9a4?auto=format&fit=crop&w=800&q=80' },
  { slug: 'new-zealand', code: 'nz', country: 'New Zealand', unis: '25+', highlight: 'Safe & welcoming', image: 'https://images.unsplash.com/photo-1595125989588-36d745a2a828?auto=format&fit=crop&w=800&q=80' },
];

const SERVICES = [
  { icon: BookOpen, title: 'University Selection', color: 'bg-green-100 text-green-700', desc: 'Personalised shortlisting of 5–10 universities based on your academic profile, budget, and career goals. We split between realistic and aspirational choices.' },
  { icon: FileText, title: 'Application Writing', color: 'bg-blue-100 text-blue-700', desc: 'Expert personal statement writing and review. We help craft compelling narratives that highlight your strengths and align with each university\'s expectations.' },
  { icon: Award, title: 'Scholarship Search', color: 'bg-yellow-100 text-yellow-700', desc: 'We identify scholarships, bursaries, and funding options you qualify for. We have helped students secure over ₦500M in scholarship funding.' },
  { icon: Shield, title: 'Visa Assistance', color: 'bg-purple-100 text-purple-700', desc: 'Full student visa consultation, document checklist, mock visa interview coaching, and embassy appointment support for all destination countries.' },
  { icon: Plane, title: 'Pre-Departure Support', color: 'bg-orange-100 text-orange-700', desc: 'Pre-departure orientation briefing covering accommodation, banking, transport, healthcare, and cultural adjustment tips for your destination country.' },
  { icon: Heart, title: 'Ongoing Support', color: 'bg-red-100 text-red-700', desc: 'We don\'t disappear after your visa approval. Our team provides ongoing support even after you arrive on campus, including semester check-ins.' },
];

const BENEFITS = [
  { icon: Globe, title: 'Globally Recognised Degree', desc: 'A degree from an international university opens doors worldwide. Employers across Africa, Europe and North America recognise and value international qualifications.' },
  { icon: TrendingUp, title: 'Career Advancement', desc: 'International graduates earn significantly more. Studies show international degrees command 30–60% higher salaries in Nigeria compared to local qualifications.' },
  { icon: Users, title: 'Global Network', desc: 'Build friendships and professional connections with students from 150+ countries. Your alumni network becomes a lifelong career asset.' },
  { icon: Zap, title: 'Personal Growth', desc: 'Living and studying abroad builds independence, cultural intelligence, and resilience — qualities employers actively seek in candidates.' },
  { icon: BookOpen, title: 'Research Opportunities', desc: 'Access world-class research facilities, laboratories, and cutting-edge academic resources that may not be available in local institutions.' },
  { icon: MapPin, title: 'Cultural Immersion', desc: 'Experience life in a new country, learn new languages, explore new places, and return home with a broader worldview and life perspective.' },
];

const WHY_US = [
  { icon: Award, title: '95% Visa Success Rate', desc: 'Our thorough preparation and document review means 95 of every 100 students we work with get their student visa approved first attempt.' },
  { icon: Users, title: '100+ Students Placed', desc: 'Since 2022, we have successfully placed over 2,000 Nigerian students in universities across 8 countries worldwide.' },
  { icon: GraduationCap, title: '50+ Partner Universities', desc: 'Our direct relationships with universities means faster processing times, special consideration, and in some cases, exclusive scholarship access.' },
  { icon: Shield, title: 'End-to-End Service', desc: 'From first consultation to your first day on campus — we handle every single step so you never feel alone in the process.' },
  { icon: Clock, title: '48-Hour Response Guarantee', desc: 'Every enquiry receives a personalised response from a senior counsellor within 48 hours. No automated replies, no waiting weeks.' },
  { icon: Heart, title: 'Nigerian-Focused Guidance', desc: 'Our team understands the unique challenges Nigerian students face — from credential evaluation to IELTS waivers — and knows exactly how to navigate them.' },
];

const TESTIMONIALS = [
  { name: 'Chukwuemeka Obi', dest: 'University of Toronto, Canada', course: 'MSc Computer Science', text: 'I tried applying alone twice and got rejected both times. Education Naija & Overseas identified exactly what was wrong with my applications, fixed my personal statement, and I got admitted with a partial scholarship. I start in September.', init: 'CO', col: 'bg-blue-700', rating: 5 },
  { name: 'Fatima Al-Hassan', dest: "King's College London, UK", course: 'LLM International Law', text: 'My visa was approved first attempt, which shocked everyone who told me getting a UK visa was hard. Their document checklist and interview coaching made all the difference. Now studying my Masters.', init: 'FA', col: 'bg-green-700', rating: 5 },
  { name: 'Adaeze Nwosu', dest: 'University of Melbourne, Australia', course: 'MBA', text: 'What impressed me most was how they found scholarships I had no idea existed. I got a partial scholarship worth AUD 8,000. Their knowledge of Australian admissions is exceptional.', init: 'AN', col: 'bg-purple-700', rating: 5 },
  { name: 'Ibrahim Musa', dest: 'TU Munich, Germany', course: 'MEng Mechanical Engineering', text: 'Germany was not even on my radar until they suggested it. Tuition-free at one of the world\'s best engineering schools — I would never have found this path without their guidance.', init: 'IM', col: 'bg-orange-600', rating: 5 },
  { name: 'Sade Ogundimu', dest: 'University of British Columbia', course: 'BSc Nursing', text: 'The team helped me navigate credential recognition, IELTS waiver eligibility, and the complex UBC application process. They responded to every WhatsApp message promptly. Highly professional.', init: 'SO', col: 'bg-teal-700', rating: 5 },
  { name: 'Emeka Eze', dest: 'NUI Galway, Ireland', course: 'MSc Data Analytics', text: 'Ireland was a great choice — affordable, English-speaking, and inside the EU. Their counsellor gave me three options that fit my budget. I got into my first choice. Amazing service.', init: 'EE', col: 'bg-red-700', rating: 5 },
];

const AFFILIATIONS = [
  { code: 'gb', name: 'University of Oxford', type: 'Consulting Partner' },
  { code: 'gb', name: 'University College London', type: 'Application Partner' },
  { code: 'ca', name: 'University of Toronto', type: 'Consulting Partner' },
  { code: 'ca', name: 'McGill University', type: 'Application Partner' },
  { code: 'us', name: 'NYU New York', type: 'Affiliated Agent' },
  { code: 'au', name: 'University of Melbourne', type: 'Consulting Partner' },
  { code: 'de', name: 'TU Munich', type: 'Application Partner' },
  { code: 'ie', name: 'University College Dublin', type: 'Affiliated Agent' },
  { code: 'nl', name: 'University of Amsterdam', type: 'Consulting Partner' },
  { code: 'nz', name: 'University of Auckland', type: 'Application Partner' },
  { code: 'gb', name: 'University of Manchester', type: 'Affiliated Agent' },
  { code: 'ca', name: 'UBC Vancouver', type: 'Consulting Partner' },
];

const FAQS = [
  { q: 'What are the requirements to study abroad?', a: 'Requirements vary by country and university but typically include: a completed secondary/tertiary qualification, English proficiency (IELTS or equivalent), a personal statement, referee letters, and financial proof. We assess your exact requirements during your consultation.' },
  { q: 'Do I need IELTS to study abroad?', a: 'Many universities and countries now accept IELTS alternatives or offer waivers for students who studied in English-medium institutions. We will advise you on whether you need IELTS or qualify for an exemption based on your profile.' },
  { q: 'How much does it cost to study abroad?', a: 'Costs vary widely. UK tuition: £10,000–£25,000/year. Canada: CAD 15,000–35,000/year. Germany: often free or €500/semester. We help you identify affordable options and scholarships to reduce costs significantly.' },
  { q: 'How long does the application process take?', a: 'Typically 4–8 weeks from initial consultation to submitting applications. Visa processing adds 2–8 weeks depending on the country. We recommend starting at least 6 months before your intended intake.' },
  { q: 'Can I work while studying abroad?', a: 'Yes. Most countries allow international students to work part-time: UK (20 hrs/week), Canada (20 hrs/week), USA (on-campus work), Australia (48 hrs/fortnight). We brief you on work regulations for your destination.' },
  { q: 'What is a post-study work visa?', a: 'After completing your degree, many countries allow you to stay and work. UK: Graduate Visa (2 years), Canada: PGWP (up to 3 years), Australia: 2–4 years, Ireland: 2 years. This is one of the biggest advantages of studying abroad.' },
];

const PROCESS_STEPS = [
  { icon: FileText, title: 'Consultation', desc: 'Submit your profile and book a consultation. A senior counsellor will review your qualifications and contact you within 48 hours with personalised advice.', time: 'Day 1', badge: '01' },
  { icon: BookOpen, title: 'University Shortlisting', desc: 'We prepare a personalised list of 5–10 universities that match your academic profile, budget, career goals, and location preferences.', time: '24–48 hrs', badge: '02' },
  { icon: Globe, title: 'Application & Documents', desc: 'We help you write a compelling personal statement, prepare all required documents, and submit strong applications to your chosen universities.', time: '2–4 weeks', badge: '03' },
  { icon: Plane, title: 'Visa & Departure', desc: 'Once you receive your offer letter, we guide you through the visa application, pre-departure briefing, and provide support throughout your first semester.', time: 'Ongoing', badge: '04' },
];

/* ─── MAIN COMPONENT ────────────────────────────────────────── */

export default function StudyAbroad() {
  const [slide, setSlide] = useState(0);
  const [paused, setPaused] = useState(false);
  const [, setProgress] = useState(0);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [step, setStep] = useState(1);
  const [, setPayRef] = useState('');
  const [calMonth, setCalMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [form, setForm] = useState({
    fullName: '', email: '', phone: '', destinationCountry: '', program: '',
    educationLevel: '', consultDate: '', consultTime: '',
  });
  const [couponInput, setCouponInput] = useState('');
  const [couponLoading, setCouponLoading] = useState(false);
  const [coupon, setCoupon] = useState(null); // { type, value, discountAmount, finalAmount, message }
  const [couponError, setCouponError] = useState('');
  const [availability, setAvailability] = useState(null); // weekly schedule + date overrides
  const [slotData, setSlotData] = useState(null); // { enabled, slots: [{time, booked}] }
  const [slotsLoading, setSlotsLoading] = useState(false);

  const DAY_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  const intervalRef = useRef(null);
  const progressRef = useRef(null);
  const tickRef = useRef(0);

  const SLIDE_DURATION = 6000;
  const TOTAL_TICKS = SLIDE_DURATION / 50;

  const goTo = (i) => { setSlide(i); setProgress(0); };
  const prev = () => goTo((slide - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  const next = () => goTo((slide + 1) % HERO_SLIDES.length);

  useEffect(() => {
    if (paused) return;
    intervalRef.current = setInterval(() => {
      setSlide((s) => (s + 1) % HERO_SLIDES.length);
    }, SLIDE_DURATION);
    return () => clearInterval(intervalRef.current);
  }, [paused, slide]);

  useEffect(() => {
    if (paused) return;
    tickRef.current = 0;
    progressRef.current = setInterval(() => {
      tickRef.current += 1;
      setProgress(Math.min((tickRef.current / TOTAL_TICKS) * 100, 100));
    }, 50);
    return () => clearInterval(progressRef.current);
  }, [slide, paused, TOTAL_TICKS]);

  useEffect(() => {
    if (!showForm) return;
    api.get('/study-abroad/availability')
      .then(({ data }) => setAvailability(data))
      .catch(() => {});
  }, [showForm]);

  const handleDateSelect = async (dateStr) => {
    setForm((f) => ({ ...f, consultDate: dateStr, consultTime: '' }));
    setSlotData(null);
    setSlotsLoading(true);
    try {
      const { data } = await api.get(`/study-abroad/slots?date=${dateStr}`);
      setSlotData(data);
    } catch {
      setSlotData({ enabled: false, slots: [] });
    } finally {
      setSlotsLoading(false);
    }
  };

  const isDayUnavailable = (dateStr, dayOfWeek) => {
    if (!availability) return false;
    const override = availability.dateOverrides?.find((o) => o.date === dateStr);
    if (override) return !override.enabled;
    const key = DAY_KEYS[dayOfWeek];
    return !availability.weeklySchedule?.[key]?.enabled;
  };

  const handleStep1 = async (e) => {
    e.preventDefault();
    if (!form.consultDate) { toast.error('Please select a consultation date.'); return; }
    if (!form.consultTime) { toast.error('Please select a consultation time.'); return; }
    setLoading(true);
    try {
      await api.post('/study-abroad/check-email', { email: form.email });
      setStep(2);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const applyCoupon = async () => {
    const code = couponInput.trim();
    if (!code) return;
    setCouponLoading(true);
    setCouponError('');
    setCoupon(null);
    try {
      const { data } = await api.post('/coupons/validate', { code });
      setCoupon(data);
    } catch (err) {
      setCouponError(err.response?.data?.message || 'Invalid coupon code.');
    } finally {
      setCouponLoading(false);
    }
  };

  const saveBooking = async (reference, finalAmount) => {
    setPayRef(reference);
    await api.post('/study-abroad/consultation', {
      ...form,
      reference,
      couponCode: coupon ? couponInput.trim().toUpperCase() : undefined,
      finalAmount,
    });
  };

  const handlePayment = async () => {
    const finalAmount = coupon ? coupon.finalAmount : 10000;

    // Free booking — skip Paystack entirely
    if (finalAmount === 0) {
      setLoading(true);
      try {
        await saveBooking(`FREE-${couponInput.trim().toUpperCase()}-${Date.now()}`, 0);
        setSubmitted(true);
      } catch (err) {
        console.error('Booking save error:', err);
        toast.error(err.response?.data?.message || 'Booking failed. Please contact us.');
      } finally {
        setLoading(false);
      }
      return;
    }

    // Paid booking — go through Paystack
    initializePaystack({
      email: form.email,
      amount: finalAmount,
      metadata: {
        name: form.fullName,
        phone: form.phone,
        educationLevel: form.educationLevel,
        destination: form.destinationCountry,
        program: form.program,
        consultDate: form.consultDate,
        consultTime: form.consultTime,
        couponCode: coupon ? couponInput.trim().toUpperCase() : undefined,
      },
      onSuccess: async (reference) => {
        setLoading(true);
        try {
          await saveBooking(reference, finalAmount);
          setSubmitted(true);
        } catch (err) {
          console.error('Booking save error:', err);
          toast.error(
            err.response?.data?.message ||
            'Payment received but booking record failed. Contact us with reference: ' + reference
          );
        } finally {
          setLoading(false);
        }
      },
      onClose: () => {},
    });
  };

  const resetForm = () => {
    setShowForm(false);
    setSubmitted(false);
    setStep(1);
    setPayRef('');
    setForm({ fullName: '', email: '', phone: '', destinationCountry: '', program: '', educationLevel: '', consultDate: '', consultTime: '' });
    setCouponInput('');
    setCoupon(null);
    setCouponError('');
    setSlotData(null);
    setAvailability(null);
  };

  const current = HERO_SLIDES[slide];

  return (
    <div className="overflow-x-hidden">

      {/* ══════════════════════════════════════════════════════════
          SECTION 1 — HERO (country switcher)
      ══════════════════════════════════════════════════════════ */}
      <section
        className="bg-paper border-b border-gray-900/10"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}>
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 pt-12 sm:pt-16 lg:pt-20 pb-10 grid lg:grid-cols-12 gap-x-12 gap-y-12 items-end">
          <div className="lg:col-span-7">
            <p className="text-[12px] font-semibold uppercase tracking-[0.18em] text-gray-600 mb-5">Study abroad</p>
            <h1 className="font-display font-light text-[2.75rem] sm:text-[4rem] lg:text-[5.25rem] leading-[0.95] tracking-[-0.04em] text-gray-900">
              Study in <span className="italic">{current.country}</span>
            </h1>
            <p className="mt-6 text-[17px] sm:text-[19px] leading-relaxed text-gray-700 max-w-[54ch]">{current.tagline}</p>
            <p className="mt-3 text-[15px] leading-relaxed text-gray-600 max-w-[54ch]">{current.subtitle}</p>

            <ul className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-[15px] text-gray-800">
              {current.stats.map((stat) => (
                <li key={stat} className="pl-4 border-l-2 border-yellow-400">{stat}</li>
              ))}
            </ul>

            <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3">
              <button type="button" onClick={() => setShowForm(true)}
                className="inline-flex items-center gap-2 h-12 px-6 rounded-full bg-gray-900 text-white text-[15px] font-semibold hover:bg-green-700 transition-colors">
                Apply for {current.country} <ArrowRight size={16} aria-hidden="true" />
              </button>
              <a href="#destinations" className="min-h-11 inline-flex items-center text-[15px] font-semibold text-gray-900 underline underline-offset-4 decoration-gray-400 hover:decoration-gray-900">
                All destinations
              </a>
              <span className="text-[14px] text-gray-600">Consultation fee: ₦10,000</span>
            </div>
          </div>

          <div className="lg:col-span-5 relative">
            <div className="ph-offset absolute -bottom-5 -right-5 sm:-bottom-7 sm:-right-7 w-3/4 h-3/4 bg-yellow-400" aria-hidden="true" />
            <div className="relative w-full aspect-[4/3] max-md:aspect-[16/9]! bg-gray-200 overflow-hidden">
              {HERO_SLIDES.map((s, i) => (
                <img
                  key={s.country}
                  src={s.bg.replace('w=1920', 'w=1100')}
                  alt={i === slide ? `Campus scene in ${s.country}` : ''}
                  aria-hidden={i !== slide}
                  width="1100" height="825"
                  className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ${i === slide ? 'opacity-100' : 'opacity-0'}`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Top universities + controls */}
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 pb-6 grid lg:grid-cols-12 gap-x-12 gap-y-6">
          <div className="lg:col-span-7">
            <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-gray-600 mb-2">Top universities in {current.country}</p>
            <ol className="grid sm:grid-cols-2 gap-x-8">
              {current.universities.map(({ name, rank }, i) => (
                <li key={name} className="flex items-baseline gap-3 py-2.5 border-t border-gray-900/15">
                  <span className="font-display text-[1.1rem] text-gray-500 tabular-nums w-5 shrink-0">{i + 1}</span>
                  <span className="flex-1 min-w-0">
                    <span className="block text-[15px] font-medium text-gray-900 truncate">{name}</span>
                    <span className="block text-[13px] text-gray-600">{rank}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
          <div className="lg:col-span-5 flex items-end justify-end gap-2">
            <span className="mr-auto lg:mr-3 text-[14px] text-gray-600 tabular-nums self-center">{slide + 1} / {HERO_SLIDES.length}</span>
            <button type="button" onClick={prev} aria-label="Previous country"
              className="w-11 h-11 flex items-center justify-center rounded-full border border-gray-900 text-gray-900 hover:bg-gray-900 hover:text-white transition-colors">
              <ChevronLeft size={18} />
            </button>
            <button type="button" onClick={next} aria-label="Next country"
              className="w-11 h-11 flex items-center justify-center rounded-full bg-gray-900 text-white hover:bg-green-700 transition-colors">
              <ChevronRight size={18} />
            </button>
          </div>
        </div>

        {/* Country switcher */}
        <div className="border-t border-gray-900/15">
          <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 flex overflow-x-auto" role="tablist" aria-label="Destinations">
            {HERO_SLIDES.map((s, i) => (
              <button key={s.country} type="button" role="tab" aria-selected={i === slide} onClick={() => goTo(i)}
                className={`shrink-0 flex items-center gap-2 px-4 min-h-12 text-[14px] font-medium border-b-2 -mb-px transition-colors ${
                  i === slide ? 'border-gray-900 text-gray-900' : 'border-transparent text-gray-600 hover:text-gray-900'
                }`}>
                <FlagImg code={s.code} w={40} className="h-3.5" />
                <span className="hidden sm:inline">{s.country}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════
          SECTION 2 — NUMBERS
      ══════════════════════════════════════════════════════════ */}
      <section className="bg-white">
        <dl className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 py-12 grid grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-8">
          {[
            ['100+', 'Students successfully placed'],
            ['95%', 'Visa approval rate'],
            ['50+', 'Partner universities'],
            ['8', 'Countries covered'],
          ].map(([n, l]) => (
            <div key={l} className="pt-4 border-t border-gray-900 flex flex-col-reverse">
              <dt className="mt-2 text-[15px] text-gray-700">{l}</dt>
              <dd className="font-display font-light text-[2.75rem] sm:text-[3.5rem] leading-none tracking-[-0.03em] text-gray-900 tabular-nums">{n}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* ══════════════════════════════════════════════════════════
          SECTION 3 — ABOUT OUR SERVICE
      ══════════════════════════════════════════════════════════ */}
      <Section tone="paper">
        <div className="grid lg:grid-cols-12 gap-x-12 gap-y-12">
          <div className="lg:col-span-6">
            <p className="text-[12px] font-semibold uppercase tracking-[0.18em] text-gray-600 mb-5">About our study abroad service</p>
            <h2 className="font-display font-light text-[2.2rem] sm:text-[2.8rem] leading-[1.02] tracking-[-0.03em] text-gray-900 max-w-[18ch]">
              An admissions team that knows the Nigerian route abroad.
            </h2>
            <div className="mt-6 space-y-4 text-[17px] leading-relaxed text-gray-700 max-w-[58ch]">
              <p>
                We help Nigerian students apply to universities in the United Kingdom, Canada, the United States, Australia, Germany, Ireland, the Netherlands and New Zealand.
              </p>
              <p>
                Our counsellors handle the parts families find hardest — choosing realistic universities, writing the personal statement, proving funds and preparing for the visa interview.
              </p>
            </div>
            <ul className="mt-8 grid sm:grid-cols-2 gap-x-8 max-w-xl">
              {['British Council registered', 'ICEF trained agents', 'Official university partners', 'CISI certified advisors'].map((t) => (
                <li key={t} className="py-2.5 border-t border-gray-900/15 text-[15px] text-gray-800">{t}</li>
              ))}
            </ul>
            <button type="button" onClick={() => setShowForm(true)} className={`mt-9 ${pillPrimary}`}>
              Book a consultation <ArrowRight size={16} aria-hidden="true" />
            </button>
          </div>
          <div className="lg:col-span-5 lg:col-start-8 lg:pt-14">
            <NumberRow cols={2} size="md" items={[
              { value: '100+', label: 'Students placed' },
              { value: '95%', label: 'Visa success rate' },
              { value: '8', label: 'Destinations' },
              { value: '50+', label: 'Partner universities' },
              { value: '48h', label: 'Counsellor response time' },
              { value: '₦10k', label: 'Consultation fee' },
            ]} />
          </div>
        </div>
      </Section>

      {/* ══════════════════════════════════════════════════════════
          SECTION 4 — DESTINATIONS
      ══════════════════════════════════════════════════════════ */}
      <Section tone="white" id="destinations" className="scroll-mt-24">
        <SectionHead title="Destinations" label="8 countries"
          intro="Admissions support for over 400 universities. Open a country for costs, entry requirements, work rights after graduation and its top universities." />
        <ul className="ph-grid2 grid sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-10">
          {DESTINATIONS.map(({ slug, code, country, unis, highlight, image }) => (
            <li key={slug}>
              <Link to={`/study-abroad/${slug}`} className="group block">
                <div className="relative aspect-[4/3] overflow-hidden bg-gray-200">
                  <img src={image.replace('w=800', 'w=640')} alt="" loading="lazy" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
                  <span className="absolute left-3 top-3 max-md:left-1.5! max-md:top-1.5! bg-white p-1 leading-none"><FlagImg code={code} w={40} className="h-4" /></span>
                </div>
                <div className="pt-4 max-md:pt-1.5 flex items-start justify-between gap-3">
                  <div className="max-md:min-w-0">
                    <h3 className="font-display text-[1.45rem] leading-tight text-gray-900 group-hover:underline underline-offset-4 decoration-1">{country}</h3>
                    <p className="mt-1 max-md:mt-0 text-[15px] text-gray-700 max-md:line-clamp-1">{highlight}</p>
                    <p className="mt-1 max-md:mt-0 text-[13px] text-gray-500 max-md:text-gray-600 tabular-nums">{unis} universities</p>
                  </div>
                  <ArrowUpRight size={18} className="ph-hide mt-1.5 shrink-0 text-gray-400 group-hover:text-gray-900 transition-colors" aria-hidden="true" />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      {/* ══════════════════════════════════════════════════════════
          SECTION 5 — SERVICES
      ══════════════════════════════════════════════════════════ */}
      <Section tone="paper">
        <SectionHead title="What we do" label="End to end"
          intro="From your first enquiry to your first week on campus — one counsellor, one plan, and someone to message when it gets confusing." />
        <RuledList items={SERVICES} />
        <button type="button" onClick={() => setShowForm(true)} className={`mt-14 ${pillPrimary}`}>
          Start with a consultation <ArrowRight size={16} aria-hidden="true" />
        </button>
      </Section>

      {/* ══════════════════════════════════════════════════════════
          SECTION 6 — WHY STUDY ABROAD
      ══════════════════════════════════════════════════════════ */}
      <Section tone="forest">
        <div className="grid lg:grid-cols-12 gap-x-12 gap-y-12">
          <div className="lg:col-span-4">
            <h2 className="font-display font-light text-[2.4rem] sm:text-[3.1rem] leading-[0.98] tracking-[-0.035em] text-white">
              Why go abroad <span className="text-white/35" aria-hidden="true">/</span>
            </h2>
            <p className="mt-6 text-[17px] leading-relaxed text-white/80 max-w-[38ch]">
              A degree abroad is expensive and a big step for a family. These are the reasons our students say it was worth it.
            </p>
          </div>
          <div className="lg:col-span-8">
            <RuledList items={BENEFITS} cols={2} dark />
          </div>
        </div>
      </Section>

      {/* ══════════════════════════════════════════════════════════
          SECTION 7 — WHY CHOOSE US + TRACK RECORD
      ══════════════════════════════════════════════════════════ */}
      <Section tone="white">
        <SectionHead title="Why us" label="Our track record"
          intro="There are many study abroad consultancies in Nigeria. Here is what we commit to, and how our students have done." />
        <NumberRow items={[
          { value: '95%', label: 'Visa approval rate' },
          { value: '78%', label: 'Admitted to their first choice' },
          { value: '42%', label: 'Received a scholarship' },
          { value: '98%', label: 'Would recommend us' },
        ]} />
        <div className="mt-16">
          <RuledList items={WHY_US} />
        </div>
      </Section>

      {/* ══════════════════════════════════════════════════════════
          SECTION 8 — HOW IT WORKS
      ══════════════════════════════════════════════════════════ */}
      <Section tone="deep">
        <SectionHead title="How it works" label="From first call to offer letter"
          intro="Four stages. Most students submit applications within four to eight weeks of their consultation." />
        <Steps items={PROCESS_STEPS} />
        <div className="mt-14 flex flex-wrap items-center gap-x-6 gap-y-3">
          <button type="button" onClick={() => setShowForm(true)} className={pillPrimary}>
            Start my application <ArrowRight size={16} aria-hidden="true" />
          </button>
          <span className="text-[14px] text-gray-600">Consultation fee ₦10,000 · paid securely with Paystack</span>
        </div>
      </Section>

      {/* ══════════════════════════════════════════════════════════
          SECTION 9 — SUCCESS STORIES
      ══════════════════════════════════════════════════════════ */}
      <Section tone="paper">
        <SectionHead title="In their words" label="Students we have placed" />
        <Quotes items={TESTIMONIALS.map((t) => ({ text: t.text, name: t.name, role: `${t.course}, ${t.dest}`, meta: t.dest.includes(', ') ? t.dest.split(', ').pop() : undefined }))} />
      </Section>

      {/* ══════════════════════════════════════════════════════════
          SECTION 10 — AFFILIATIONS
      ══════════════════════════════════════════════════════════ */}
      <Section tone="white">
        <SectionHead title="Affiliations" label="Universities and bodies"
          intro="Universities we work with as consulting partners, application partners or affiliated agents." />
        <ul className="ph-grid2 grid sm:grid-cols-2 lg:grid-cols-3 gap-x-10">
          {AFFILIATIONS.map(({ code, name, type }) => (
            <li key={name} className="flex items-center gap-4 py-4 max-md:gap-2 max-md:py-2 border-t border-gray-900/20">
              <FlagImg code={code} w={40} className="h-4 shrink-0" />
              <span className="flex-1 min-w-0">
                <span className="block text-[16px] font-medium text-gray-900 truncate max-md:text-[13px]! max-md:whitespace-normal max-md:line-clamp-2 max-md:leading-[1.25]">{name}</span>
                <span className="block text-[13px] text-gray-600">{type}</span>
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-10 pt-5 border-t border-gray-900 text-[15px] text-gray-700">
          {['British Council registered', 'ICEF trained agents', 'PIE Education Network', 'AIRC member', 'NAFSA associate', 'CISI certified'].join('  ·  ')}
        </p>
      </Section>

      {/* ══════════════════════════════════════════════════════════
          SECTION 11 — FAQ
      ══════════════════════════════════════════════════════════ */}
      <Section tone="paper">
        <FAQBlock
          items={FAQS}
          idPrefix="sa-faq"
          intro="Everything families usually ask before their first consultation."
          action={<button type="button" onClick={() => setShowForm(true)} className={`${textLink} text-gray-900`}>Talk to a counsellor</button>}
        />
      </Section>

      {/* ══════════════════════════════════════════════════════════
          SECTION 12 — FINAL CTA
      ══════════════════════════════════════════════════════════ */}
      <Section tone="forest">
        <div className="grid lg:grid-cols-12 gap-x-12 gap-y-10 items-end">
          <div className="lg:col-span-7">
            <h2 className="font-display font-light text-[2.4rem] sm:text-[3.3rem] leading-[1] tracking-[-0.035em] text-white max-w-[18ch]">
              Ready to start your application?
            </h2>
            <p className="mt-6 text-[17px] leading-relaxed text-white/80 max-w-[54ch]">
              Book a consultation. A senior counsellor reviews your profile and comes back within 48 hours with a shortlist of universities you can realistically get into.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3">
              <button type="button" onClick={() => setShowForm(true)} className={pillMarigold}>
                Book your consultation <ArrowRight size={16} aria-hidden="true" />
              </button>
              <span className="text-[14px] text-white/75">₦10,000 · response within 48 hours</span>
            </div>
          </div>
          <dl className="lg:col-span-4 lg:col-start-9 text-[15px]">
            {[['Email', 'info@visiteno.com', 'mailto:info@visiteno.com'], ['Phone', '+234 800 000 0000', 'tel:+2348000000000'], ['Office', 'Lagos, Nigeria — serving all 36 states', null]].map(([k, v, href]) => (
              <div key={k} className="py-3 border-t border-white/25 flex justify-between gap-4">
                <dt className="text-white/65">{k}</dt>
                <dd className="text-white text-right">{href ? <a href={href} className="underline underline-offset-4 decoration-1">{v}</a> : v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </Section>

      {/* ══════════════════════════════════════════════════════════
          CONSULTATION BOOKING MODAL
      ══════════════════════════════════════════════════════════ */}
      {showForm && (() => {
        const today = new Date(); today.setHours(0, 0, 0, 0);
        const todayStr = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`;
        const calYear = calMonth.getFullYear();
        const calMonthIdx = calMonth.getMonth();
        const daysInMonth = new Date(calYear, calMonthIdx + 1, 0).getDate();
        const firstDay = new Date(calYear, calMonthIdx, 1).getDay();
        const canGoPrev = calMonth > new Date(today.getFullYear(), today.getMonth(), 1);
        const fmtDate = (ds) => {
          if (!ds) return '';
          const [y, m, d] = ds.split('-');
          return new Date(y, m - 1, d).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
        };
        const totalAmount = coupon ? coupon.finalAmount : 10000;

        return (
          <div className="fixed inset-0 bg-black/70 z-[70] flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
            <div role="dialog" aria-modal="true" aria-label="Book a consultation" className="relative bg-white w-full max-w-4xl my-auto overflow-hidden flex flex-col md:flex-row">

              {/* ── Close button ── */}
              <button onClick={resetForm}
                aria-label="Close" className="absolute top-3 right-3 z-20 w-11 h-11 flex items-center justify-center rounded-full text-white md:text-gray-900 hover:bg-black/10 transition">
                <X size={16} />
              </button>

              {/* ── LEFT SIDEBAR ── */}
              <ConsultAside />

              {/* ── RIGHT PANEL ── */}
              <div className="flex-1 min-w-0 flex flex-col max-h-[92vh] md:max-h-none overflow-y-auto">

                <ConsultMobileHeader />
                {!submitted && <ConsultSteps step={step} />}

                {/* ── SUCCESS STATE ── */}
                {submitted && (
                  <div className="flex flex-col items-center justify-center p-8 text-center flex-1">
                    <div className="w-16 h-16 bg-green-700 text-white rounded-full flex items-center justify-center mx-auto mb-5">
                      <CheckCircle size={30} className="text-white" />
                    </div>
                    <h3 className="font-display font-light text-[2.2rem] leading-none tracking-[-0.02em] text-gray-900 mb-3">Booking confirmed</h3>
                    <p className="text-gray-500 text-sm mb-5">Thank you, <strong className="text-gray-800">{form.fullName}</strong>. Your slot has been reserved.</p>

                    {/* Booking card */}
                    <div className="w-full max-w-sm bg-gray-50 border border-gray-100 rounded-2xl overflow-hidden mb-5 text-left">
                      <div className="border-b border-gray-900 px-5 py-3">
                        <p className="text-gray-600 text-[12px] font-semibold uppercase tracking-[0.16em]">Booking details</p>
                      </div>
                      <div className="divide-y divide-gray-100">
                        {[
                          [Clock, fmtDate(form.consultDate)],
                          [Star, form.consultTime],
                          [MapPin, form.destinationCountry || 'All Destinations'],
                          [Mail, form.email],
                        ].map(([Icon, val], i) => (
                          <div key={i} className="flex items-center gap-3 px-5 py-3">
                            <div className="w-7 h-7 border border-gray-900/15 rounded-lg flex items-center justify-center shrink-0">
                              <Icon size={13} className="text-green-700" />
                            </div>
                            <span className="text-sm text-gray-700 font-medium">{val}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <p className="text-gray-400 text-xs max-w-xs mb-6">
                      A confirmation has been sent to <strong className="text-gray-600">{form.email}</strong> and via WhatsApp to <strong className="text-gray-600">{form.phone}</strong>.
                    </p>
                    <button onClick={resetForm}
                      className="bg-gray-900 text-white px-10 h-12 rounded-full font-semibold hover:bg-green-700 transition text-[15px]">
                      Done
                    </button>
                  </div>
                )}

                {/* ── STEP 1: Details + Calendar ── */}
                {!submitted && step === 1 && (
                  <form onSubmit={handleStep1} className="p-5 sm:p-6">
                    <div className="grid md:grid-cols-2 gap-5 lg:gap-6">

                      {/* Left col — personal info */}
                      <div className="space-y-3">
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.15em]">Your Information</p>

                        <div>
                          <label className="block text-xs font-bold text-gray-600 mb-1.5">Full Name <span className="text-red-400">*</span></label>
                          <div className="relative">
                            <input type="text" required value={form.fullName}
                              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                              className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white transition placeholder:text-gray-300"
                              placeholder="e.g. Chukwuemeka Obi" />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <label className="block text-xs font-bold text-gray-600 mb-1.5">Email <span className="text-red-400">*</span></label>
                            <input type="email" required value={form.email}
                              onChange={(e) => setForm({ ...form, email: e.target.value })}
                              className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white transition placeholder:text-gray-300"
                              placeholder="you@email.com" />
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-gray-600 mb-1.5">Phone <span className="text-red-400">*</span></label>
                            <input type="tel" required value={form.phone}
                              onChange={(e) => setForm({ ...form, phone: e.target.value })}
                              className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white transition placeholder:text-gray-300"
                              placeholder="+234 800..." />
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-gray-600 mb-1.5">Preferred Destination <span className="text-red-400">*</span></label>
                          <select required value={form.destinationCountry}
                            onChange={(e) => setForm({ ...form, destinationCountry: e.target.value })}
                            className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white transition text-gray-700 appearance-none">
                            <option value="">Select a destination</option>
                            {DESTINATIONS.map(({ country }) => <option key={country}>{country}</option>)}
                            <option>Others / Not sure yet</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-gray-600 mb-1.5">Program / Course of Interest</label>
                          <input value={form.program}
                            onChange={(e) => setForm({ ...form, program: e.target.value })}
                            className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white transition placeholder:text-gray-300"
                            placeholder="e.g. Computer Science, MBA, Nursing" />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-gray-600 mb-1.5">Highest Education Level <span className="text-red-400">*</span></label>
                          <select required value={form.educationLevel}
                            onChange={(e) => setForm({ ...form, educationLevel: e.target.value })}
                            className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white transition text-gray-700 appearance-none">
                            <option value="">Select level</option>
                            <option>WAEC / SSCE (Secondary School)</option>
                            <option>OND (Ordinary National Diploma)</option>
                            <option>HND (Higher National Diploma)</option>
                            <option>B.Sc / B.A (Bachelor's Degree)</option>
                            <option>M.Sc / M.A (Master's Degree)</option>
                            <option>PhD</option>
                            <option>Other</option>
                          </select>
                        </div>
                      </div>

                      {/* Right col — calendar + time slots */}
                      <div>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.15em] mb-3">Select Date & Time <span className="text-red-400">*</span></p>

                        {/* Calendar card */}
                        <div className="bg-gray-50 border border-gray-100 rounded-2xl p-3.5">
                          {/* Month nav */}
                          <div className="flex items-center justify-between mb-3">
                            <button type="button" onClick={() => setCalMonth(new Date(calYear, calMonthIdx - 1, 1))}
                              disabled={!canGoPrev}
                              className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-white border border-transparent hover:border-gray-200 disabled:opacity-25 transition">
                              <ChevronLeft size={14} className="text-gray-500" />
                            </button>
                            <span className="text-sm font-bold text-gray-800">
                              {calMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                            </span>
                            <button type="button" onClick={() => setCalMonth(new Date(calYear, calMonthIdx + 1, 1))}
                              className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-white border border-transparent hover:border-gray-200 transition">
                              <ChevronRight size={14} className="text-gray-500" />
                            </button>
                          </div>

                          {/* Day-of-week headers */}
                          <div className="grid grid-cols-7 mb-1">
                            {['S','M','T','W','T','F','S'].map((d, i) => (
                              <div key={i} className="text-center text-[10px] font-bold text-gray-400 py-1">{d}</div>
                            ))}
                          </div>

                          {/* Day cells */}
                          <div className="grid grid-cols-7 gap-0.5">
                            {Array.from({ length: firstDay }).map((_, i) => <div key={`e${i}`} />)}
                            {Array.from({ length: daysInMonth }).map((_, i) => {
                              const day = i + 1;
                              const date = new Date(calYear, calMonthIdx, day);
                              const isPast = date < today;
                              const dateStr = `${calYear}-${String(calMonthIdx + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                              const isSelected = form.consultDate === dateStr;
                              const isToday = dateStr === todayStr;
                              const isUnavail = !isPast && isDayUnavailable(dateStr, date.getDay());
                              const disabled = isPast || isUnavail;
                              return (
                                <button key={day} type="button" disabled={disabled}
                                  onClick={() => handleDateSelect(dateStr)}
                                  title={isUnavail ? 'Not available' : undefined}
                                  className={`aspect-square rounded-full text-[11px] font-semibold transition-all flex items-center justify-center relative
 ${isPast ? 'text-gray-300 cursor-not-allowed' :
                                      isUnavail ? 'text-gray-300 cursor-not-allowed' :
                                      isSelected ? 'bg-green-600 text-white shadow-md scale-110' :
                                      isToday ? 'ring-2 ring-green-500 text-green-700 font-bold' :
                                      'hover:bg-green-100 text-gray-700 hover:text-green-700'}`}>
                                  {day}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Selected date label */}
                        {form.consultDate && (
                          <div className="mt-2 px-1">
                            <p className="text-[11px] text-green-700 font-semibold">{fmtDate(form.consultDate)}</p>
                          </div>
                        )}

                        {/* Time slots */}
                        {form.consultDate && (
                          <div className="mt-3">
                            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.15em] mb-2">Available Times</p>
                            {slotsLoading ? (
                              <div className="flex items-center justify-center gap-2 py-5 text-gray-400 text-xs bg-gray-50 rounded-xl">
                                <span className="w-4 h-4 border-2 border-gray-200 border-t-green-500 rounded-full animate-spin" />
                                Fetching available times…
                              </div>
                            ) : !slotData?.enabled || !slotData?.slots?.length ? (
                              <div className="py-4 px-4 bg-amber-50 border border-amber-100 rounded-xl text-center">
                                <p className="text-xs text-amber-700 font-semibold">No slots available on this date</p>
                                <p className="text-[11px] text-amber-500 mt-0.5">Please select a different date</p>
                              </div>
                            ) : (
                              <div className="grid grid-cols-3 gap-1.5">
                                {slotData.slots.map(({ time, booked }) => (
                                  <button key={time} type="button" disabled={booked}
                                    onClick={() => !booked && setForm({ ...form, consultTime: time })}
                                    className={`py-2 px-1 rounded-xl text-[11px] font-bold border transition-all flex flex-col items-center gap-0.5
 ${booked
                                        ? 'bg-gray-50 text-gray-300 border-gray-100 cursor-not-allowed'
                                        : form.consultTime === time
                                          ? 'bg-green-600 text-white border-green-600 shadow-md scale-105'
                                          : 'bg-white border-gray-200 text-gray-600 hover:border-green-400 hover:text-green-700 hover:bg-green-50'}`}>
                                    <Clock size={10} className={booked ? 'text-gray-300' : form.consultTime === time ? 'text-green-200' : 'text-gray-400'} />
                                    {booked ? <span className="text-[9px]">Booked</span> : time}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Footer actions */}
                    <div className="mt-6 pt-4 border-t border-gray-100 flex gap-3">
                      <button type="button" onClick={resetForm}
                        className="px-5 py-3 border border-gray-200 rounded-xl text-sm font-semibold text-gray-500 hover:bg-gray-50 transition">
                        Cancel
                      </button>
                      <button type="submit" disabled={loading}
                        className="flex-1 bg-gray-900 text-white rounded-full min-h-12 py-3 text-[15px] font-semibold hover:bg-green-700 disabled:opacity-60 transition-all flex items-center justify-center gap-2 shadow-lg ">
                        {loading
                          ? <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Checking…</>
                          : <>Continue to Review <ArrowRight size={15} /></>}
                      </button>
                    </div>
                  </form>
                )}

                {/* ── STEP 2: Review & Pay ── */}
                {!submitted && step === 2 && (
                  <div className="p-5 sm:p-6">

                    {/* Booking summary receipt */}
                    <div className="border border-gray-100 rounded-2xl overflow-hidden mb-4 shadow-sm">
                      <div className="bg-green-800 px-5 py-3 flex items-center justify-between">
                        <p className="text-green-200 text-[10px] font-bold uppercase tracking-widest">Booking Summary</p>
                        <button type="button" onClick={() => setStep(1)}
                          className="text-green-300 text-[10px] font-semibold hover:text-white transition">
                          Edit details
                        </button>
                      </div>
                      <div className="divide-y divide-gray-50 bg-white">
                        {[
                          [GraduationCap, 'Consultation', 'Study Abroad Advisory Session'],
                          [Clock, 'Date & Time', `${fmtDate(form.consultDate)} · ${form.consultTime}`],
                          [MapPin, 'Destination', form.destinationCountry || '—'],
                          [BookOpen, 'Program', form.program || '—'],
                          [Globe, 'Education', form.educationLevel || '—'],
                          [Mail, 'Email', form.email],
                          [Phone, 'WhatsApp', form.phone],
                        ].map(([Icon, label, value]) => (
                          <div key={label} className="flex items-start gap-3 px-5 py-2.5">
                            <div className="w-6 h-6 rounded-lg border border-gray-900/15 flex items-center justify-center shrink-0 mt-0.5">
                              <Icon size={11} className="text-green-700" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-[10px] text-gray-400 font-semibold">{label}</p>
                              <p className="text-xs text-gray-800 font-semibold truncate">{value}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Coupon */}
                    <div className="mb-4">
                      <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-[0.15em] mb-2">
                        Have a coupon code?
                      </label>
                      <div className="flex gap-2">
                        <input
                          value={couponInput}
                          onChange={(e) => { setCouponInput(e.target.value.toUpperCase()); setCoupon(null); setCouponError(''); }}
                          onKeyDown={(e) => e.key === 'Enter' && applyCoupon()}
                          className={`flex-1 border rounded-xl px-4 py-2.5 text-sm font-mono tracking-[0.2em] focus:outline-none focus:ring-2 transition
 ${coupon ? 'border-green-400 bg-green-50 text-green-800 focus:ring-green-400'
                              : couponError ? 'border-red-300 bg-red-50 focus:ring-red-400'
                              : 'border-gray-200 bg-gray-50 focus:ring-green-500'}`}
                          placeholder="ENTER CODE"
                          disabled={!!coupon}
                        />
                        {coupon ? (
                          <button type="button" onClick={() => { setCoupon(null); setCouponInput(''); setCouponError(''); }}
                            className="px-4 py-2.5 text-xs font-bold border border-gray-200 rounded-xl text-gray-500 hover:bg-gray-100 transition whitespace-nowrap">
                            Remove
                          </button>
                        ) : (
                          <button type="button" onClick={applyCoupon} disabled={couponLoading || !couponInput.trim()}
                            className="px-5 py-2.5 text-xs font-bold bg-gray-900 text-white rounded-full hover:bg-gray-700 disabled:opacity-40 transition whitespace-nowrap">
                            {couponLoading ? '…' : 'Apply'}
                          </button>
                        )}
                      </div>
                      {coupon && (
                        <p className="mt-1.5 text-xs font-semibold text-green-700 flex items-center gap-1">
                          <CheckCircle size={11} /> {coupon.message}
                        </p>
                      )}
                      {couponError && (
                        <p className="mt-1.5 text-xs font-semibold text-red-500">{couponError}</p>
                      )}
                    </div>

                    {/* Price breakdown */}
                    <div className="bg-green-50 border border-green-100 rounded-2xl p-4 mb-5">
                      <div className="flex justify-between items-center text-sm mb-2">
                        <span className="text-gray-500">Consultation Fee</span>
                        <span className={coupon ? 'line-through text-gray-400' : 'font-semibold text-gray-900'}>₦10,000</span>
                      </div>
                      {coupon && coupon.discountAmount > 0 && (
                        <div className="flex justify-between items-center text-sm mb-2">
                          <span className="text-green-700 font-medium">
                            Discount {coupon.type === 'full' ? '(100%)' : `(${coupon.value}%)`}
                          </span>
                          <span className="font-semibold text-green-700">− ₦{coupon.discountAmount.toLocaleString()}</span>
                        </div>
                      )}
                      <div className="flex justify-between items-center pt-3 border-t border-green-200">
                        <span className="font-bold text-gray-900">Total Due</span>
                        <span className="text-2xl font-extrabold text-green-700">
                          {totalAmount === 0 ? 'FREE' : `₦${totalAmount.toLocaleString()}`}
                        </span>
                      </div>
                    </div>

                    {/* CTA */}
                    <div className="flex gap-3">
                      <button type="button" onClick={() => setStep(1)}
                        className="flex items-center gap-1.5 px-5 py-3.5 border border-gray-200 rounded-xl text-sm font-semibold text-gray-500 hover:bg-gray-50 transition">
                        <ChevronLeft size={14} /> Back
                      </button>
                      <button type="button" onClick={handlePayment} disabled={loading}
                        className="flex-1 bg-gray-900 text-white rounded-full min-h-12 py-3 text-[15px] font-semibold hover:bg-green-700 disabled:opacity-60 transition-all flex items-center justify-center gap-2 shadow-lg ">
                        {loading
                          ? <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Processing…</>
                          : totalAmount === 0
                            ? <>Confirm Free Booking <ArrowRight size={15} /></>
                            : <><Shield size={14} /> Pay ₦{totalAmount.toLocaleString()} <ArrowRight size={15} /></>}
                      </button>
                    </div>
                    <p className="text-center text-[10px] text-gray-400 mt-3">
                      {totalAmount === 0 ? 'No payment required — coupon covers the full fee' : 'Payments are secured and encrypted by Paystack'}
                    </p>
                  </div>
                )}

              </div>{/* end right panel */}
            </div>{/* end modal card */}
          </div>
        );
      })()}
    </div>
  );
}
