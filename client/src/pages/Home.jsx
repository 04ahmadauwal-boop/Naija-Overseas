import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import Pagination from '../components/Pagination';
import {
  Search, SlidersHorizontal, ArrowRight, ArrowUpRight, X, Plus, Minus, Clock,
} from 'lucide-react';
import api from '../utils/api';
import SchoolCard from '../components/SchoolCard';
import VideoTile from '../components/VideoTile';
import toast from 'react-hot-toast';
import { NIGERIAN_STATES, NIGERIAN_LGAS, BUDGET_OPTIONS, EMPTY_FILTERS } from '../utils/schoolFilters';

/* ─── Content ──────────────────────────────────────────────────────── */

// Secondary school students in Port Harcourt — photo by Emmanuel Ikwuegbu on Unsplash (Unsplash License)
// Classroom in Port Harcourt — photo by Dike Darion on Unsplash (Unsplash License)
const OWNERS_IMG = 'https://images.unsplash.com/photo-1665586510498-4d2e5d29e2f4?auto=format&fit=crop&w=1100&q=75';
const HERO_IMG = 'https://images.unsplash.com/photo-1632215861513-130b66fe97f4?auto=format&fit=crop&q=75';

const SERVICES = [
  { title: 'Side-by-side comparison', desc: 'Put up to three schools next to each other — fees, curriculum, WAEC results, facilities and boarding — so the differences are obvious.' },
  { title: 'Study abroad placement', desc: 'Our counsellors place Nigerian students in universities in the UK, Canada, USA, Australia and Germany, and stay with you through the visa.' },
  { title: 'Verified listings', desc: 'Every school is reviewed by our team before it goes live. Profiles that go out of date are flagged and audited.' },
  { title: 'Parent tools', desc: 'Save schools, keep a shortlist, set fee alerts and get recommendations in your own dashboard. Free for every parent.' },
  { title: 'Talk to a counsellor', desc: 'Book a free 30-minute session about choosing a school, a university abroad, or a visa application.' },
  { title: 'Admission support', desc: 'From the first enquiry to the offer letter, our admissions team handles the paperwork for local schools and overseas universities.' },
];

const NUMBERS = [
  { value: '500+', label: 'Verified schools on the platform' },
  { value: '10,000+', label: 'Families helped since launch' },
  { value: '95%', label: 'Student visa success rate' },
  { value: '8', label: 'Study abroad destinations' },
];

const TESTIMONIALS = [
  { name: 'Seun Okafor', role: 'SS3 student, Lagos', category: 'Academic results', text: 'I scored 8 A1s in WAEC and just got offered a scholarship to study Engineering in Canada. My school pushed me to be the best version of myself.' },
  { name: 'Mrs. Aisha Bello', role: 'Parent, Abuja', category: 'Teaching quality', text: 'The teachers here are exceptional — patient, knowledgeable, and genuinely invested in each child. My son went from struggling in Maths to loving it.' },
  { name: 'Mr. Kofi Mensah', role: 'Parent, Accra', category: 'Communication', text: 'The school sends weekly updates via WhatsApp and email. I always know exactly how my children are doing — test scores, behaviour, everything.' },
  { name: 'Principal F. Danjuma', role: 'School owner, Kano', category: 'Fee structure', text: 'Parents appreciate that there are no hidden charges, and the instalment plan really helps families manage costs.' },
  { name: 'Dr. Tunde Fashola', role: 'Parent, Abuja', category: 'Class size', text: 'With only 20 students per class, teachers actually know my kids by name. The one-on-one attention has transformed their confidence.' },
  { name: 'Musa Garba', role: 'Parent, Katsina', category: 'Exam preparation', text: 'Both my daughters secured federal government scholarship placements after sitting JAMB here. The preparation programme is thorough.' },
  { name: 'Adaeze Okonkwo', role: 'Student, Onitsha', category: 'Extracurricular', text: 'I captained the debate team to a national semifinal this year. The teachers coach us after school hours voluntarily.' },
];

const FAQS = [
  { q: 'Is it free to search and compare schools?', a: 'Yes. Parents and students can search, filter and compare any school on the platform at no cost. You only pay if you choose our study abroad consultation services.' },
  { q: 'How do I list my school on the platform?', a: 'Choose “List your school” in the menu. Fill in your school’s details in three steps and your listing is reviewed and published within 24–48 hours. Listing is free.' },
  { q: 'Which countries do you cover for study abroad placements?', a: 'The United Kingdom, Canada, United States, Australia, Germany, the Netherlands, Ireland and New Zealand. Our counsellors work directly with universities in each.' },
  { q: 'How accurate is the school information?', a: 'Schools submit and maintain their own profiles, and our team verifies each listing before approval. Schools must keep their information current, and we run periodic audits.' },
  { q: 'Can I book an appointment with a study abroad counsellor?', a: 'Yes. Go to the Study Abroad page and choose “Start your application”, or book a free 30-minute consultation call. We match you with a counsellor for your destination.' },
  { q: 'Which countries are you currently serving?', a: 'Nigeria, Ghana, The Gambia and Cameroon, with more West African countries to follow. Sign up to hear when we launch in yours.' },
];

const DEFAULT_BANNER = {
  badge:    'For school owners',
  headline: 'Reach thousands of parents actively searching for schools right now.',
  body:     "List your school on Nigeria's fastest-growing education platform. Get verified, get discovered, and fill your admission slots faster.",
  ctaLabel: 'List your school',
  ctaLink:  '/list-your-school',
  stats: [
    { value: '3x',   label: 'More enquiries on average' },
    { value: '24h',  label: 'Approval turnaround'       },
    { value: 'Free', label: 'To list your school'        },
    { value: '10k+', label: 'Monthly active parents'    },
  ],
  bullets: [
    'Full school profile page',
    'Search and comparison visibility',
    'Direct enquiry routing',
    'Admin management tools',
    'Monthly performance report',
    'Featured listing option',
  ],
  bgTheme: 'dark',
  bgImage: '',
};

const STUDY_LINKS = [
  ['united-kingdom', 'United Kingdom'],
  ['canada', 'Canada'],
  ['united-states', 'United States'],
  ['germany', 'Germany'],
  ['australia', 'Australia'],
];

const STATE_INDEX = [
  ['Lagos', 'Lagos', "Nigeria's education capital"],
  ['FCT', 'Abuja (FCT)', 'Federal Capital Territory'],
  ['Kano', 'Kano', "Northern Nigeria's largest city"],
  ['Rivers', 'Rivers', 'Port Harcourt and environs'],
  ['Ogun', 'Ogun', 'Abeokuta, Ota and Sagamu'],
  ['Oyo', 'Oyo', 'Ibadan and Ogbomosho'],
  ['Enugu', 'Enugu', 'The Coal City'],
  ['Delta', 'Delta', 'Asaba, Warri and Sapele'],
  ['Anambra', 'Anambra', 'Awka, Onitsha and Nnewi'],
  ['Kaduna', 'Kaduna', 'Kaduna and Zaria'],
  ['Edo', 'Edo', 'Benin City'],
  ['Imo', 'Imo', 'Owerri and Orlu'],
  ['Akwa Ibom', 'Akwa Ibom', 'Uyo and Eket'],
  ['Kwara', 'Kwara', 'Ilorin and Offa'],
  ['Cross River', 'Cross River', 'Calabar and Ikom'],
  ['Abia', 'Abia', 'Umuahia and Aba'],
  ['Osun', 'Osun', 'Osogbo and Ile-Ife'],
  ['Ondo', 'Ondo', 'Akure and Owo'],
  ['Ekiti', 'Ekiti', 'Ado-Ekiti'],
  ['Plateau', 'Plateau', 'Jos and Bukuru'],
  ['Benue', 'Benue', 'Makurdi and Gboko'],
  ['Kogi', 'Kogi', 'Lokoja and Okene'],
  ['Niger', 'Niger', 'Minna and Suleja'],
  ['Nasarawa', 'Nasarawa', 'Lafia and Keffi'],
  ['Katsina', 'Katsina', 'Katsina and Funtua'],
  ['Sokoto', 'Sokoto', 'Seat of the Caliphate'],
  ['Bauchi', 'Bauchi', 'Bauchi and Azare'],
  ['Adamawa', 'Adamawa', 'Yola and Mubi'],
  ['Borno', 'Borno', 'Maiduguri'],
  ['Gombe', 'Gombe', 'Gombe and Kaltungo'],
  ['Taraba', 'Taraba', 'Jalingo and Wukari'],
  ['Kebbi', 'Kebbi', 'Birnin Kebbi'],
  ['Jigawa', 'Jigawa', 'Dutse and Hadejia'],
  ['Yobe', 'Yobe', 'Damaturu and Potiskum'],
  ['Zamfara', 'Zamfara', 'Gusau'],
  ['Bayelsa', 'Bayelsa', 'Yenagoa'],
  ['Ebonyi', 'Ebonyi', 'Abakaliki'],
];

const TYPE_OPTIONS = [
  { value: 'private', label: 'Private' },
  { value: 'public', label: 'Public' },
  { value: 'federal', label: 'Federal' },
  { value: 'international', label: 'International' },
];
const LEVEL_OPTIONS = [
  { value: 'primary', label: 'Primary' },
  { value: 'secondary', label: 'Secondary' },
  { value: 'both', label: 'Primary + secondary' },
];
const CURRICULUM_OPTIONS = ['WAEC', 'NECO', 'IGCSE', 'IB', 'Cambridge', 'BECE'];

/* ─── Small building blocks ────────────────────────────────────────── */

// MICA-style section heading: big serif title, slash, tracked label.
function SectionHead({ title, label, intro, dark = false, children }) {
  return (
    <header className="ph-head grid lg:grid-cols-12 gap-x-10 gap-y-5 mb-10 lg:mb-14">
      <div className="lg:col-span-7 flex flex-wrap items-baseline gap-x-5 gap-y-2">
        <h2 className={`font-display font-light text-[2.5rem] sm:text-[3.25rem] lg:text-[4.25rem] leading-[0.95] tracking-[-0.035em] ${dark ? 'text-white' : 'text-gray-900'}`}>
          {title} <span className={dark ? 'text-white/35' : 'text-gray-400'} aria-hidden="true">/</span>
        </h2>
        {label && (
          <span className={`text-[12px] font-semibold uppercase tracking-[0.18em] ${dark ? 'text-white/70' : 'text-gray-600'}`}>{label}</span>
        )}
      </div>
      {(intro || children) && (
        <div className="lg:col-span-5 lg:pt-3">
          {intro && <p className={`text-[17px] leading-relaxed max-w-[52ch] ${dark ? 'text-white/75' : 'text-gray-700'}`}>{intro}</p>}
          {children}
        </div>
      )}
    </header>
  );
}

function Chip({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`min-h-11 px-3.5 text-[14px] border transition-colors ${
        active ? 'bg-gray-900 border-gray-900 text-white' : 'bg-white border-gray-300 text-gray-800 hover:border-gray-900'
      }`}
    >
      {children}
    </button>
  );
}

function FilterField({ label, children }) {
  return (
    <fieldset className="border-t border-gray-900 pt-3">
      <legend className="sr-only">{label}</legend>
      <p aria-hidden="true" className="text-[12px] font-semibold uppercase tracking-[0.16em] text-gray-600 mb-3">{label}</p>
      {children}
    </fieldset>
  );
}

function FAQItem({ q, a, id }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-gray-900/20">
      <h3>
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-controls={`faq-${id}`}
          className="w-full flex items-start justify-between gap-6 py-5 text-left max-md:gap-3 max-md:py-3"
        >
          <span className="font-display text-[1.25rem] sm:text-[1.4rem] leading-snug text-gray-900">{q}</span>
          <span className="mt-1 w-8 h-8 shrink-0 rounded-full border border-gray-900 flex items-center justify-center">
            {open ? <Minus size={14} /> : <Plus size={14} />}
          </span>
        </button>
      </h3>
      <div id={`faq-${id}`} hidden={!open} className="pb-6 pr-14 max-md:pb-3 max-md:pr-2 text-[16px] leading-relaxed text-gray-700 max-w-[62ch]">
        {a}
      </div>
    </div>
  );
}

/* ─── Page ─────────────────────────────────────────────────────────── */

export default function Home() {
  const navigate = useNavigate();
  const location = useLocation();
  const [schools, setSchools] = useState([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState([]);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [showFilters, setShowFilters] = useState(false);
  const [featuredSchools, setFeaturedSchools] = useState([]);
  const [showAllStates, setShowAllStates] = useState(false);

  // Editor's picks — top choice near the visitor + featured pick
  const [detectedState, setDetectedState] = useState('');
  const [detectedLga, setDetectedLga] = useState('');
  const [spotlightNear, setSpotlightNear] = useState(null);
  const [spotlightFeatured, setSpotlightFeatured] = useState(null);
  const [spotlightLoading, setSpotlightLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const matchState = (region) => {
      const r = region.toLowerCase();
      if (r.includes('abuja') || r.includes('federal capital')) return 'FCT';
      return NIGERIAN_STATES.find((s) => r.includes(s.toLowerCase()) || s.toLowerCase().includes(r)) || '';
    };

    // 1. Ask the browser for precise GPS coordinates (user gets a permission prompt).
    const requestGPS = () => new Promise((resolve) => {
      if (!navigator.geolocation) return resolve(null);
      const timer = setTimeout(() => resolve(null), 8000);
      navigator.geolocation.getCurrentPosition(
        (pos) => { clearTimeout(timer); resolve({ lat: pos.coords.latitude, lon: pos.coords.longitude }); },
        () => { clearTimeout(timer); resolve(null); },
        { timeout: 7000, maximumAge: 10 * 60 * 1000 }
      );
    });

    // 2. Reverse-geocode those coordinates down to state + local government area.
    const reverseGeocode = async ({ lat, lon }) => {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 5000);
        const res = await fetch(
          `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`,
          { signal: controller.signal }
        );
        clearTimeout(timer);
        const data = await res.json();
        if ((data.countryCode || '').toUpperCase() !== 'NG') return { state: '', lga: '' };
        const state = matchState(data.principalSubdivision || '');
        const lgaEntry = (data.localityInfo?.administrative || [])
          .find((a) => (a.description || '').toLowerCase().includes('local government'));
        const lga = (lgaEntry?.name || data.locality || '').trim();
        return { state, lga };
      } catch {
        return { state: '', lga: '' };
      }
    };

    // 3. Fallback if GPS is denied/unavailable — coarser IP-based state/city guess.
    const detectViaIP = async () => {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 4000);
        const res = await fetch('https://ipwho.is/', { signal: controller.signal });
        clearTimeout(timer);
        const geo = await res.json();
        if (geo?.success === false || geo?.country_code !== 'NG') return { state: '', lga: '' };
        return { state: matchState(geo.region || ''), lga: (geo.city || '').trim() };
      } catch {
        return { state: '', lga: '' };
      }
    };

    const detectLocation = async () => {
      const gps = await requestGPS();
      if (gps) {
        const geo = await reverseGeocode(gps);
        if (geo.state) return geo;
      }
      return detectViaIP();
    };

    (async () => {
      const { state: userState, lga: userLga } = await detectLocation();
      if (cancelled) return;
      setDetectedState(userState);
      setDetectedLga(userLga);

      try {
        // Near You — only schools actually in the user's detected state/LGA. No cross-state fallback.
        let near = null;
        if (userState) {
          if (userLga) {
            const lgaRes = await api.get('/schools', { params: { state: userState, lga: userLga, limit: 1 } });
            near = lgaRes.data.schools?.[0] || null;
            if (!near) {
              const cityRes = await api.get('/schools', { params: { state: userState, city: userLga, limit: 1 } });
              near = cityRes.data.schools?.[0] || null;
            }
          }
          if (!near) {
            const stateRes = await api.get('/schools', { params: { state: userState, limit: 1 } });
            near = stateRes.data.schools?.[0] || null;
          }
        }
        if (cancelled) return;
        setSpotlightNear(near);

        // Featured — if nothing is admin-featured, fall back to the highest-rated, most-reviewed school.
        const featuredRes = await api.get('/schools', { params: { featured: 'true', limit: 2 } });
        let featuredList = featuredRes.data.schools || [];
        if (featuredList.length === 0) {
          const topRated = await api.get('/schools', { params: { sort: 'rating', limit: 2 } });
          featuredList = (topRated.data.schools || []).filter((s) => s.rating > 0);
        }
        if (cancelled) return;
        const featuredPick = featuredList.find((s) => s._id !== near?._id) || featuredList[0] || null;
        setSpotlightFeatured(featuredPick);
      } catch {
        /* silent — section shows whatever featured schools loaded */
      } finally {
        if (!cancelled) setSpotlightLoading(false);
      }
    })();

    return () => { cancelled = true; };
  }, []);

  // Featured blog post (admin-chosen) + most recent
  const [featuredPost, setFeaturedPost] = useState(null);
  const [recentPosts, setRecentPosts] = useState([]);
  useEffect(() => {
    api.get('/blog/featured').then(({ data }) => setFeaturedPost(data.post || null)).catch(() => {});
    api.get('/blog', { params: { limit: 4 } }).then(({ data }) => setRecentPosts(data.posts || [])).catch(() => {});
  }, []);

  // Review videos
  const [reviewVideos, setReviewVideos] = useState([]);
  const [storyIndex, setStoryIndex] = useState(0);     // video in the featured player
  const [storyPlaying, setStoryPlaying] = useState(false); // user clicked play (sound on)
  const [storyHover, setStoryHover] = useState(null);      // playlist row being hovered
  useEffect(() => {
    api.get('/videos', { params: { limit: 8 } })
      .then(({ data }) => setReviewVideos(data.videos || []))
      .catch(() => {});
  }, []);

  // Home banner — admin-controlled
  const [banner, setBanner] = useState(DEFAULT_BANNER);
  useEffect(() => {
    api.get('/banner')
      .then(({ data }) => { if (data.banner && data.banner.headline) setBanner({ ...DEFAULT_BANNER, ...data.banner }); })
      .catch(() => {});
  }, []);

  // Hero live-search dropdown
  const [heroQuery, setHeroQuery] = useState('');
  const [dropdownResults, setDropdownResults] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [dropdownLoading, setDropdownLoading] = useState(false);
  const heroRef = useRef(null);

  useEffect(() => {
    const q = heroQuery.trim();
    const timer = setTimeout(async () => {
      if (!q) { setDropdownResults([]); setShowDropdown(false); return; }
      setDropdownLoading(true);
      try {
        const { data } = await api.get('/schools', { params: { search: q, limit: 6 } });
        setDropdownResults(data.schools || []);
        setShowDropdown(true);
      } catch { /* silent */ } finally {
        setDropdownLoading(false);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [heroQuery]);

  useEffect(() => {
    const handler = (e) => { if (heroRef.current && !heroRef.current.contains(e.target)) setShowDropdown(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const doFetch = async (page, f) => {
    setLoading(true);
    try {
      const params = { page, limit: 8 };
      if (f.search) params.search = f.search;
      if (f.state) params.state = f.state;
      if (f.lga) params.lga = f.lga;
      if (f.type) params.type = f.type;
      if (f.level) params.level = f.level;
      if (f.curriculum) params.curriculum = f.curriculum;
      if (f.minFee) params.minFee = f.minFee;
      if (f.maxFee) params.maxFee = f.maxFee;
      const { data } = await api.get('/schools', { params });
      setSchools(data.schools);
      setTotal(data.total);
      setPages(data.pages);
      setCurrentPage(page);
    } catch {
      toast.error('Failed to load schools');
    } finally {
      setLoading(false);
    }
  };

  const fetchSchools = (page = 1) => doFetch(page, filters);

  useEffect(() => {
    const sp = new URLSearchParams(location.search);
    const urlFilters = {
      search:     sp.get('search')     || '',
      state:      sp.get('state')      || '',
      lga:        sp.get('lga')        || '',
      type:       sp.get('type')       || '',
      level:      sp.get('level')      || '',
      curriculum: sp.get('curriculum') || '',
      minFee:     sp.get('minFee')     || '',
      maxFee:     sp.get('maxFee')     || '',
    };
    const hasFilters = Object.values(urlFilters).some(v => v);
    if (hasFilters) {
      setFilters(urlFilters);
      setShowFilters(true);
      doFetch(1, urlFilters);
    } else {
      doFetch(1, EMPTY_FILTERS);
    }
  }, [location.search]);

  const handleCompare = (school) => {
    if (selected.find((s) => s._id === school._id)) {
      setSelected(selected.filter((s) => s._id !== school._id));
    } else if (selected.length >= 3) {
      toast.error('You can compare up to 3 schools at a time');
    } else {
      setSelected([...selected, school]);
    }
  };

  const goCompare = () => {
    if (selected.length < 2) { toast.error('Select at least 2 schools to compare'); return; }
    navigate('/compare', { state: { schools: selected } });
  };

  const scrollToBrowse = () => document.getElementById('browse')?.scrollIntoView({ behavior: 'smooth' });

  const updateFilter = (key, value) => {
    const next = { ...filters, [key]: value };
    if (key === 'state') next.lga = '';
    setFilters(next);
    doFetch(1, next);
  };

  const setBudget = (min, max) => {
    const already = filters.minFee === min && filters.maxFee === max;
    const next = { ...filters, minFee: already ? '' : min, maxFee: already ? '' : max };
    setFilters(next);
    doFetch(1, next);
  };

  const clearFilters = () => { setFilters(EMPTY_FILTERS); doFetch(1, EMPTY_FILTERS); };

  const runHeroSearch = () => {
    const f = { ...filters, search: heroQuery };
    setFilters(f);
    doFetch(1, f);
    setShowDropdown(false);
    scrollToBrowse();
  };

  // Quick links under the hero search — apply one filter and jump to results.
  const applyQuick = (partial) => {
    const next = { ...EMPTY_FILTERS, ...partial };
    setFilters(next);
    setShowFilters(true);
    doFetch(1, next);
    scrollToBrowse();
  };

  useEffect(() => {
    api.get('/schools', { params: { featured: 'true', limit: 8 } })
      .then(({ data }) => setFeaturedSchools(data.schools || []))
      .catch(() => {});
  }, []);

  const activeCount = [
    filters.state, filters.lga, filters.type, filters.level, filters.curriculum,
    filters.minFee || filters.maxFee,
  ].filter(Boolean).length;

  const editorCards = [spotlightNear, spotlightFeatured]
    .filter(Boolean)
    .concat(featuredSchools.filter(s => s._id !== spotlightNear?._id && s._id !== spotlightFeatured?._id))
    .slice(0, 4);

  const lead = featuredPost || recentPosts[0] || null;
  const sidePosts = recentPosts.filter((p) => p._id !== lead?._id).slice(0, 3);
  const budgetLabel = BUDGET_OPTIONS.find((b) => b.min === filters.minFee && b.max === filters.maxFee)?.label;

  const b = banner;
  const bannerExternal = /^https?:\/\//.test(b.ctaLink || '');
  const bannerPanel = b.bgTheme === 'green' ? 'bg-green-700 text-white' : b.bgTheme === 'blue' ? 'bg-blue-700 text-white' : 'bg-yellow-400 text-gray-900';
  const bannerRule = b.bgTheme === 'green' || b.bgTheme === 'blue' ? 'border-white/35' : 'border-gray-900';

  return (
    <div className="overflow-x-clip">

      {/* ── HERO ─────────────────────────────────────────────────── */}
      <section className="bg-paper">
        <div className="ph-hero max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 pt-10 pb-14 sm:pt-14 lg:pt-20 lg:pb-24 grid lg:grid-cols-12 gap-x-12 gap-y-12 items-end">
          <div className="lg:col-span-7">
            <p className="ph-hero-label text-[12px] font-semibold uppercase tracking-[0.18em] text-gray-600 mb-6">
              School search <span aria-hidden="true">·</span> Study abroad
            </p>
            <h1 className="font-display font-light text-[2.75rem] sm:text-[4rem] lg:text-[5.25rem] leading-[0.95] tracking-[-0.04em] text-gray-900 max-w-[13ch]">
              Choose your child’s school with the full picture.
            </h1>
            <p className="ph-hero-intro mt-7 text-[17px] sm:text-[19px] leading-relaxed text-gray-700 max-w-[54ch]">
              Compare {total > 0 ? <strong className="font-semibold text-gray-900 tabular-nums">{total.toLocaleString()}</strong> : 'hundreds of'} verified
              schools across Nigeria by fees, curriculum and exam results. When university comes, our counsellors help you apply to the UK, Canada, the US and beyond.
            </p>

            {/* Search */}
            <div ref={heroRef} className="relative mt-9 max-w-xl">
              <form
                role="search"
                onSubmit={(e) => { e.preventDefault(); runHeroSearch(); }}
                className="flex items-center gap-3 border-b-2 border-gray-900 pb-2"
              >
                <Search size={20} className="text-gray-900 shrink-0" aria-hidden="true" />
                <label htmlFor="hero-search" className="sr-only">Search schools</label>
                <input
                  id="hero-search"
                  type="text"
                  value={heroQuery}
                  onChange={(e) => setHeroQuery(e.target.value)}
                  onFocus={() => dropdownResults.length > 0 && setShowDropdown(true)}
                  placeholder="School name, city or curriculum"
                  autoComplete="off"
                  className="flex-1 min-w-0 bg-transparent border-0 rounded-none px-0 py-2 text-[18px] text-gray-900 placeholder-gray-500 focus:shadow-none"
                />
                {heroQuery && (
                  <button type="button" aria-label="Clear search"
                    onClick={() => { setHeroQuery(''); setDropdownResults([]); setShowDropdown(false); }}
                    className="w-11 h-11 flex items-center justify-center text-gray-600 hover:text-gray-900">
                    <X size={18} />
                  </button>
                )}
                <button type="submit" className="shrink-0 h-11 px-5 rounded-full bg-gray-900 text-white text-[15px] font-semibold hover:bg-green-700 transition-colors">
                  Search
                </button>
              </form>

              {showDropdown && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-gray-900 z-40">
                  {dropdownLoading ? (
                    <p className="px-4 py-3 text-[15px] text-gray-600">Searching…</p>
                  ) : dropdownResults.length === 0 ? (
                    <p className="px-4 py-3 text-[15px] text-gray-600">No schools found for “{heroQuery}”</p>
                  ) : (
                    <ul>
                      {dropdownResults.map((s) => (
                        <li key={s._id}>
                          <Link to={`/schools/${s.slug || s._id}`}
                            onClick={() => { setShowDropdown(false); setHeroQuery(''); }}
                            className="flex items-center gap-4 px-4 py-3 border-b border-gray-100 hover:bg-gray-50">
                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-gray-900 text-[15px] truncate">{s.name}</p>
                              <p className="text-[13px] text-gray-600 truncate">
                                {[s.city, s.state].filter(Boolean).join(', ')}{s.type ? ` · ${s.type}` : ''}
                              </p>
                            </div>
                            {s.fees?.tuition && (
                              <span className="text-[13px] text-gray-900 tabular-nums shrink-0">₦{Number(s.fees.tuition).toLocaleString()}/yr</span>
                            )}
                          </Link>
                        </li>
                      ))}
                      <li>
                        <button type="button" onClick={runHeroSearch}
                          className="w-full text-left px-4 py-3 text-[14px] font-semibold text-gray-900 hover:bg-gray-50">
                          See all results for “{heroQuery}” →
                        </button>
                      </li>
                    </ul>
                  )}
                </div>
              )}
            </div>

            <div className="ph-scroll ph-scroll-auto mt-5 flex flex-wrap items-center gap-x-5 gap-y-1 text-[15px] text-gray-700 max-md:flex-nowrap max-md:mt-1">
              <span className="text-gray-600 max-md:shrink-0">Popular:</span>
              {[
                ['Lagos', { state: 'Lagos' }],
                ['Abuja', { state: 'FCT' }],
                ['IGCSE', { curriculum: 'IGCSE' }],
                ['Federal colleges', { type: 'federal' }],
                ['Under ₦300k', { minFee: '100000', maxFee: '300000' }],
              ].map(([label, partial]) => (
                <button key={label} type="button" onClick={() => applyQuick(partial)}
                  className="min-h-11 max-md:shrink-0 max-md:whitespace-nowrap underline underline-offset-4 decoration-gray-400 hover:decoration-gray-900 text-gray-900">
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Image with offset marigold block */}
          <div className="lg:col-span-5 relative">
            <div className="ph-offset absolute -bottom-5 -right-5 sm:-bottom-7 sm:-right-7 w-3/4 h-3/4 bg-yellow-400" aria-hidden="true" />
            <img
              src={`${HERO_IMG}&w=900`}
              srcSet={`${HERO_IMG}&w=600 600w, ${HERO_IMG}&w=900 900w, ${HERO_IMG}&w=1300 1300w`}
              sizes="(min-width: 1024px) 40vw, 100vw"
              width="900" height="1080"
              alt="A secondary school student in a yellow uniform reading aloud in a Port Harcourt classroom"
              fetchPriority="high"
              className="ph-media relative w-full aspect-[4/3] lg:aspect-[5/6] object-cover object-[22%_center]"
            />
          </div>
        </div>
      </section>

      {/* ── SERVICE TILES — signature colour blocks ─────────────────── */}
      <section aria-label="What we do" className="ph-scroll ph-tiles grid md:grid-cols-3">
        <div className="bg-yellow-400 text-gray-900 px-6 sm:px-10 py-12 lg:py-16 flex flex-col">
          <p className="text-[12px] font-semibold uppercase tracking-[0.18em]">For parents</p>
          <p className="mt-5 font-display text-[1.6rem] lg:text-[1.85rem] leading-[1.15] tracking-[-0.015em] max-w-[24ch]">
            Search by state and LGA, filter by fees and curriculum, then compare up to three schools side by side.
          </p>
          <div className="mt-auto pt-10 flex flex-wrap items-center gap-x-6 gap-y-3">
            <button type="button" onClick={scrollToBrowse}
              className="h-11 px-5 rounded-full bg-gray-900 text-white text-[15px] font-semibold hover:bg-green-800 transition-colors">
              Browse schools
            </button>
            <Link to="/compare" className="min-h-11 inline-flex items-center text-[15px] font-medium underline underline-offset-4">Open the compare tool</Link>
          </div>
        </div>

        <div className="bg-white text-gray-900 px-6 sm:px-10 py-12 lg:py-16 flex flex-col border-y md:border-y-0 border-gray-900/10">
          <p className="text-[12px] font-semibold uppercase tracking-[0.18em] text-gray-600">Study abroad</p>
          <ul className="mt-5 space-y-1.5">
            {STUDY_LINKS.map(([slug, label]) => (
              <li key={slug}>
                <Link to={`/study-abroad/${slug}`}
                  className="group inline-flex items-center gap-2 font-display text-[1.45rem] leading-snug underline decoration-1 underline-offset-[6px] decoration-gray-300 hover:decoration-gray-900">
                  {label}
                  <ArrowUpRight size={18} className="opacity-0 group-hover:opacity-100 transition-opacity" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-auto pt-10 text-[15px] text-gray-700 max-w-[38ch]">
            Counselling, applications and visa guidance for undergraduate and postgraduate study.{' '}
            <Link to="/study-abroad" className="font-semibold text-gray-900 underline underline-offset-4">All destinations</Link>
          </p>
        </div>

        <div className="bg-blue-700 text-white px-6 sm:px-10 py-12 lg:py-16 flex flex-col">
          <p className="text-[12px] font-semibold uppercase tracking-[0.18em] text-white/75">For school owners</p>
          <p className="mt-5 font-display text-[1.6rem] lg:text-[1.85rem] leading-[1.15] tracking-[-0.015em] max-w-[24ch]">
            Put your school in front of parents searching in your state. Reviewed and live within 48 hours.
          </p>
          <div className="mt-auto pt-10 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link to="/list-your-school"
              className="h-11 px-5 inline-flex items-center rounded-full bg-yellow-400 text-gray-900 text-[15px] font-semibold hover:bg-white transition-colors">
              List your school
            </Link>
            <span className="text-[15px] text-white/80">Free to list. No fees, ever.</span>
          </div>
        </div>
      </section>

      {/* ── EDITOR'S PICKS ───────────────────────────────────────── */}
      {(spotlightLoading || editorCards.length > 0) && (
        <section className="bg-paper ph-sec py-16 sm:py-20 lg:py-28">
          <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
            <SectionHead
              title="Picked"
              label={detectedState ? `Including schools near ${detectedLga || detectedState}` : 'By our editors this term'}
              intro="A short list from our team: schools with complete profiles, recent results and a track record parents can check."
            />
            {spotlightLoading && editorCards.length === 0 ? (
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {[0, 1, 2, 3].map((i) => <div key={i} className="h-80 bg-gray-200/70 animate-pulse" />)}
              </div>
            ) : (
              <div className="-mx-5 px-5 sm:mx-0 sm:px-0 flex sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-5 overflow-x-auto snap-x snap-mandatory scroll-px-5 sm:scroll-px-0 sm:overflow-visible pb-2 sm:pb-0">
                {editorCards.map((school) => (
                  <div key={school._id} className="w-[62%] shrink-0 snap-start sm:w-auto">
                    <SchoolCard phone="card" school={school} onCompare={handleCompare}
                      isSelected={!!selected.find((s) => s._id === school._id)} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* ── DIRECTORY ─────────────────────────────────────────────── */}
      <section id="browse" className="bg-white border-t border-gray-900/10 ph-sec py-16 sm:py-20 lg:py-28 scroll-mt-24">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
          <SectionHead
            title="Directory"
            label={total > 0 ? `${total.toLocaleString()} schools` : 'Loading'}
            intro="Filter by location, school type, level, curriculum and annual fees. Tick “Compare” on up to three schools to see them side by side."
          >
            <button type="button" onClick={() => setShowFilters(!showFilters)} aria-expanded={showFilters} aria-controls="filters"
              className="mt-6 inline-flex items-center gap-2 h-11 px-5 rounded-full border border-gray-900 text-[15px] font-semibold text-gray-900 hover:bg-gray-900 hover:text-white transition-colors">
              <SlidersHorizontal size={16} aria-hidden="true" />
              {showFilters ? 'Hide filters' : 'Filter schools'}
              {activeCount > 0 && <span className="tabular-nums">({activeCount})</span>}
            </button>
          </SectionHead>

          {filters.search && (
            <p className="mb-6 text-[16px] text-gray-700">
              Showing results for <strong className="text-gray-900">“{filters.search}”</strong>{' '}
              <button type="button" onClick={() => updateFilter('search', '')} className="underline underline-offset-4 text-gray-900">clear</button>
            </p>
          )}

          {showFilters && (
            <div id="filters" className="mb-12">
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-8">
                <FilterField label="State">
                  <select value={filters.state} onChange={(e) => updateFilter('state', e.target.value)} aria-label="State"
                    className="w-full h-11 border border-gray-300 bg-white px-3 text-[15px] text-gray-900">
                    <option value="">All states</option>
                    {NIGERIAN_STATES.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </FilterField>

                <FilterField label="Local government">
                  <select value={filters.lga} onChange={(e) => updateFilter('lga', e.target.value)} disabled={!filters.state} aria-label="Local government area"
                    className="w-full h-11 border border-gray-300 bg-white px-3 text-[15px] text-gray-900 disabled:bg-gray-50 disabled:text-gray-500">
                    <option value="">{filters.state ? `All LGAs in ${filters.state}` : 'Choose a state first'}</option>
                    {(NIGERIAN_LGAS[filters.state] || []).map((l) => <option key={l}>{l}</option>)}
                  </select>
                </FilterField>

                <FilterField label="School type">
                  <div className="flex flex-wrap gap-2">
                    {TYPE_OPTIONS.map(({ value, label }) => (
                      <Chip key={value} active={filters.type === value} onClick={() => updateFilter('type', filters.type === value ? '' : value)}>{label}</Chip>
                    ))}
                  </div>
                </FilterField>

                <FilterField label="Level">
                  <div className="flex flex-wrap gap-2">
                    {LEVEL_OPTIONS.map(({ value, label }) => (
                      <Chip key={value} active={filters.level === value} onClick={() => updateFilter('level', filters.level === value ? '' : value)}>{label}</Chip>
                    ))}
                  </div>
                </FilterField>

                <FilterField label="Curriculum">
                  <div className="flex flex-wrap gap-2">
                    {CURRICULUM_OPTIONS.map((value) => (
                      <Chip key={value} active={filters.curriculum === value} onClick={() => updateFilter('curriculum', filters.curriculum === value ? '' : value)}>{value}</Chip>
                    ))}
                  </div>
                </FilterField>

                <FilterField label="Annual fees">
                  <div className="flex flex-wrap gap-2">
                    {BUDGET_OPTIONS.map(({ label, min, max }) => (
                      <Chip key={label} active={filters.minFee === min && filters.maxFee === max} onClick={() => setBudget(min, max)}>{label}</Chip>
                    ))}
                  </div>
                </FilterField>
              </div>

              <div className="mt-8 pt-4 border-t border-gray-200 flex flex-wrap items-center gap-x-6 gap-y-3 text-[15px]">
                <p className="text-gray-700" aria-live="polite">
                  {loading ? 'Searching…' : <><strong className="text-gray-900 tabular-nums">{total.toLocaleString()}</strong> {total === 1 ? 'school matches' : 'schools match'}</>}
                  {activeCount > 0 && (
                    <span className="text-gray-600">
                      {' '}— {[filters.state, filters.lga, TYPE_OPTIONS.find((t) => t.value === filters.type)?.label, LEVEL_OPTIONS.find((l) => l.value === filters.level)?.label, filters.curriculum, budgetLabel].filter(Boolean).join(', ')}
                    </span>
                  )}
                </p>
                {activeCount > 0 && (
                  <button type="button" onClick={clearFilters} className="min-h-11 underline underline-offset-4 text-gray-900 font-medium">
                    Clear all filters
                  </button>
                )}
              </div>
            </div>
          )}

          {loading ? (
            <div className="ph-list grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {Array.from({ length: 8 }).map((_, i) => <div key={i} className="h-80 max-md:h-[108px] bg-gray-100 animate-pulse" />)}
            </div>
          ) : schools.length === 0 ? (
            <div className="py-16 border-t border-gray-900">
              <p className="font-display text-[1.75rem] text-gray-900">No schools match those filters.</p>
              <p className="mt-2 text-[16px] text-gray-700">Try a neighbouring state, a wider fee range, or{' '}
                <button type="button" onClick={clearFilters} className="underline underline-offset-4 text-gray-900">clear all filters</button>.
              </p>
            </div>
          ) : (
            <div className="ph-list grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {schools.map((school) => (
                <SchoolCard key={school._id} school={school} onCompare={handleCompare}
                  isSelected={!!selected.find((s) => s._id === school._id)} />
              ))}
            </div>
          )}

          <Pagination page={currentPage} pages={pages} onPage={fetchSchools} />
        </div>
      </section>

      {/* ── VIDEO STORIES — featured player with muted preview + playlist ── */}
      {reviewVideos.length > 0 && (() => {
        const featured = reviewVideos[storyIndex] || reviewVideos[0];
        const playlist = reviewVideos.slice(0, 6);
        const playFromList = (i) => {
          setStoryIndex(i);
          setStoryPlaying(true);
          const el = document.getElementById('story-player');
          if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        };
        return (
          <section className="bg-paper-deep ph-sec py-16 sm:py-20 lg:py-28">
            <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
              <SectionHead
                title="Stories"
                label="Parents, principals, students"
                intro="Unscripted video reviews filmed at schools across Nigeria — what parents actually think, and what principals say they’re building."
              />
              <div className="grid lg:grid-cols-12 gap-x-12 gap-y-10">
                <div id="story-player" className="lg:col-span-7 scroll-mt-28">
                  <VideoTile
                    key={featured._id || featured.videoUrl}
                    url={featured.videoUrl}
                    thumbnail={featured.thumbnail}
                    title={featured.title || featured.school}
                    duration={featured.duration}
                    playing={storyPlaying}
                    onPlay={() => setStoryPlaying(true)}
                    autoPreview
                  />
                  {featured.category && <p className="mt-5 text-[12px] font-semibold uppercase tracking-[0.14em] text-gray-600">{featured.category}</p>}
                  <h3 className="mt-2 font-display text-[1.75rem] sm:text-[2.2rem] leading-[1.1] tracking-[-0.02em] text-gray-900">
                    {featured.title || featured.school}
                  </h3>
                  {featured.school && featured.title && <p className="mt-2 text-[16px] text-gray-700">{featured.school}</p>}
                </div>

                <div className="lg:col-span-5">
                  <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-gray-600 mb-3">Up next</p>
                  <ul>
                    {playlist.map((v, i) => {
                      const isCurrent = (reviewVideos[storyIndex] || reviewVideos[0]) === v;
                      return (
                        <li key={v._id || v.videoUrl} className={i >= 4 ? 'max-md:hidden' : ''}>
                          <button
                            type="button"
                            onClick={() => playFromList(i)}
                            onPointerEnter={(e) => { if (e.pointerType === 'mouse') setStoryHover(i); }}
                            onPointerLeave={() => setStoryHover((h) => (h === i ? null : h))}
                            onFocus={() => setStoryHover(i)}
                            onBlur={() => setStoryHover((h) => (h === i ? null : h))}
                            aria-current={isCurrent ? 'true' : undefined}
                            aria-label={`Play ${v.title || v.school}${v.duration ? ` (${v.duration})` : ''}`}
                            className={`group w-full flex gap-4 py-4 max-md:gap-2.5 max-md:py-2.5 text-left border-t ${i === 0 ? 'border-gray-900' : 'border-gray-900/20'} ${isCurrent ? 'bg-white/60' : ''}`}
                          >
                            <VideoTile
                              url={v.videoUrl}
                              thumbnail={v.thumbnail}
                              title={v.title || v.school}
                              preview={storyHover === i && !isCurrent}
                              previewStart={20}
                              playSize="sm"
                              interactive={false}
                              className="w-32 sm:w-40 max-md:w-[104px]! shrink-0"
                            />
                            <span className="min-w-0 pr-2">
                              <span className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-gray-600">
                                {isCurrent ? (storyPlaying ? 'Now playing' : 'Featured') : v.category}
                              </span>
                              <span className="mt-1 block font-display text-[1.1rem] leading-snug text-gray-900 line-clamp-2 group-hover:underline underline-offset-4 decoration-1">
                                {v.title || v.school}
                              </span>
                              {v.duration && <span className="mt-1 block text-[13px] text-gray-600 tabular-nums">{v.duration}</span>}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                  <Link to="/videos" className="ph-more mt-6 inline-flex items-center gap-2 h-11 px-5 rounded-full border border-gray-900 text-[15px] font-semibold text-gray-900 hover:bg-gray-900 hover:text-white transition-colors">
                    All video reviews <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </section>
        );
      })()}

      {/* ── STATE INDEX ───────────────────────────────────────────── */}
      <section className="bg-paper ph-sec py-16 sm:py-20 lg:py-28">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
          <SectionHead
            title="By state"
            label="36 states and the FCT"
            intro="Every state has its own page of schools, ranked by verified results and parent reviews."
          />
          <ul className="grid grid-cols-2 lg:grid-cols-4 gap-x-6 sm:gap-x-10">
            {STATE_INDEX.map(([state, name, sub], i) => (
              <li key={state} className={!showAllStates && i >= 12 ? 'hidden lg:block' : ''}>
                <Link to={`/schools/state/${encodeURIComponent(state)}`}
                  className="group flex items-start justify-between gap-3 py-4 max-md:py-3 border-t border-gray-900/20 hover:border-gray-900 transition-colors">
                  <span>
                    <span className="block font-display text-[1.25rem] sm:text-[1.35rem] leading-tight text-gray-900">{name}</span>
                    <span className="ph-hide block mt-1 text-[14px] text-gray-600">{sub}</span>
                  </span>
                  <ArrowUpRight size={18} className="mt-1 shrink-0 text-gray-400 group-hover:text-gray-900 transition-colors" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
          {!showAllStates && (
            <button type="button" onClick={() => setShowAllStates(true)}
              className="ph-more lg:hidden mt-6 h-11 px-5 rounded-full border border-gray-900 text-[15px] font-semibold text-gray-900">
              Show all 37
            </button>
          )}
        </div>
      </section>

      {/* ── WHY US — numbers ──────────────────────────────────────── */}
      <section className="bg-green-800 text-white ph-sec py-16 sm:py-20 lg:py-28">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-x-12 gap-y-12">
            <div className="lg:col-span-5">
              <h2 className="font-display font-light text-[2.5rem] sm:text-[3.25rem] lg:text-[4.25rem] leading-[0.95] tracking-[-0.035em] text-white">
                Why families use us <span className="text-white/35" aria-hidden="true">/</span>
              </h2>
              <p className="ph-clamp2 mt-6 text-[17px] leading-relaxed text-white/80 max-w-[44ch]">
                We started because choosing a school in Nigeria meant asking around and hoping for the best. Now parents
                in four countries use the same verified data to decide — and the same team to apply abroad.
              </p>
              <Link to="/about" className="mt-8 min-h-11 inline-flex items-center gap-2 text-[15px] font-semibold underline underline-offset-4">
                About Education Naija &amp; Overseas
              </Link>
            </div>
            <dl className="ph-grid2 lg:col-span-7">
              {NUMBERS.map(({ value, label }) => (
                <div key={label} className="flex items-baseline justify-between gap-6 py-5 border-t border-white/25 max-md:flex-col-reverse max-md:items-start max-md:justify-end max-md:gap-1 max-md:py-3">
                  <dt className="text-[15px] text-white/80 max-w-[22ch]">{label}</dt>
                  <dd className="font-display font-light text-[3rem] sm:text-[4rem] leading-none tracking-[-0.03em] tabular-nums text-white">{value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="ph-rl mt-20 grid sm:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-10">
            {SERVICES.map(({ title, desc }) => (
              <div key={title} className="pt-4 border-t border-white/25">
                <h3 className="text-[17px] font-semibold text-white">{title}</h3>
                <p className="ph-clamp2 mt-2 text-[15px] leading-relaxed text-white/75">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── TESTIMONIALS ──────────────────────────────────────────── */}
      <section className="bg-paper-deep ph-sec py-16 sm:py-20 lg:py-28">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
          <SectionHead title="In their words" label="Parent and student reviews" />
          <figure className="grid lg:grid-cols-12 gap-x-12 mb-16">
            <blockquote className="lg:col-span-9 border-l-4 border-yellow-400 pl-6 sm:pl-10 max-md:pl-3!">
              <p className="ph-quote font-display text-[1.75rem] sm:text-[2.4rem] lg:text-[2.9rem] leading-[1.12] tracking-[-0.02em] text-gray-900">
                “{TESTIMONIALS[0].text}”
              </p>
            </blockquote>
            <figcaption className="lg:col-span-3 mt-6 lg:mt-0 lg:self-end pl-6 sm:pl-10 lg:pl-0 max-md:pl-4! text-[15px] text-gray-700">
              <span className="block font-semibold text-gray-900">{TESTIMONIALS[0].name}</span>
              {TESTIMONIALS[0].role}
            </figcaption>
          </figure>
          <div className="ph-scroll grid sm:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-10">
            {TESTIMONIALS.slice(1).map((t, i) => (
              <figure key={t.name} className={`pt-4 border-t border-gray-900/25 ${i >= 3 ? 'hidden sm:block' : ''}`}>
                <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-gray-600">{t.category}</p>
                <blockquote className="mt-3 text-[16px] leading-relaxed text-gray-800">“{t.text}”</blockquote>
                <figcaption className="mt-4 text-[14px] text-gray-700">
                  <span className="font-semibold text-gray-900">{t.name}</span> — {t.role}
                </figcaption>
              </figure>
            ))}
          </div>
          <Link to="/reviews" className="ph-more mt-14 inline-flex items-center gap-2 h-11 px-5 rounded-full border border-gray-900 text-[15px] font-semibold text-gray-900 hover:bg-gray-900 hover:text-white transition-colors">
            Read all parent reviews
          </Link>
        </div>
      </section>

      {/* ── FOR SCHOOL OWNERS (admin-controlled banner) ───────────────
          Light editorial split: the pitch on the page, the proof in a brand
          panel. Admin "theme" picks the panel colour: dark→marigold (default),
          green→forest, blue→atlantic. */}
      <section className="bg-white border-t border-gray-900/10 ph-sec py-16 sm:py-20 lg:py-28">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 grid lg:grid-cols-12 gap-x-12 gap-y-10 items-start">
          <div className="lg:col-span-6 flex flex-col">
            <p className="text-[12px] font-semibold uppercase tracking-[0.18em] text-gray-600">{b.badge}</p>
            <h2 className="mt-5 font-display font-light text-[2.4rem] sm:text-[3.25rem] lg:text-[3.75rem] leading-[0.98] tracking-[-0.035em] text-gray-900 max-w-[16ch]">
              {b.headline}
            </h2>
            <p className="ph-clamp2 mt-6 text-[17px] sm:text-[19px] leading-relaxed text-gray-700 max-w-[52ch]">{b.body}</p>

            {b.bullets?.filter(Boolean).length > 0 && (
              <ul className="ph-grid2 mt-8 grid sm:grid-cols-2 gap-x-8 max-w-xl">
                {b.bullets.filter(Boolean).map((item, i) => (
                  <li key={i} className="py-2.5 max-md:py-2 border-t border-gray-900/20 text-[15px] text-gray-800">{item}</li>
                ))}
              </ul>
            )}

            <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3">
              {bannerExternal ? (
                <a href={b.ctaLink} target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 h-12 px-6 rounded-full bg-gray-900 text-white text-[15px] font-semibold hover:bg-green-700 transition-colors">
                  {b.ctaLabel} <ArrowRight size={16} aria-hidden="true" />
                </a>
              ) : (
                <Link to={b.ctaLink || '/list-your-school'}
                  className="inline-flex items-center gap-2 h-12 px-6 rounded-full bg-gray-900 text-white text-[15px] font-semibold hover:bg-green-700 transition-colors">
                  {b.ctaLabel} <ArrowRight size={16} aria-hidden="true" />
                </Link>
              )}
              <Link to="/contact" className="min-h-11 inline-flex items-center text-[15px] font-semibold text-gray-900 underline underline-offset-4 decoration-gray-400 hover:decoration-gray-900">
                Questions? Talk to our team
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 relative">
            <img
              src={b.bgImage || OWNERS_IMG}
              alt={b.bgImage ? '' : 'Secondary school students in blue uniforms during a lesson in Port Harcourt'}
              loading="lazy" width="1100" height="733"
              className="ph-media w-full aspect-[3/2] object-cover"
            />
            {b.stats?.length > 0 && (
              <dl className={`${bannerPanel} p-7 sm:p-9 grid grid-cols-2 gap-x-8 gap-y-7`}>
                {b.stats.map((s, i) => (
                  <div key={i} className={`pt-3 border-t flex flex-col-reverse ${bannerRule}`}>
                    <dt className="mt-2 text-[15px] leading-snug opacity-85">{s.label}</dt>
                    <dd className="font-display font-light text-[3rem] sm:text-[4rem] leading-none tracking-[-0.035em] tabular-nums">{s.value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        </div>
      </section>

      {/* ── FAQ ───────────────────────────────────────────────────── */}
      <section className="bg-paper ph-sec py-16 sm:py-20 lg:py-28">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 grid lg:grid-cols-12 gap-x-12 gap-y-10">
          <div className="lg:col-span-4">
            <h2 className="font-display font-light text-[2.5rem] sm:text-[3.25rem] leading-[0.95] tracking-[-0.035em] text-gray-900">
              Questions <span className="text-gray-400" aria-hidden="true">/</span>
            </h2>
            <p className="ph-hide mt-5 text-[17px] text-gray-700 max-w-[34ch]">
              Something we haven’t covered? Our team answers every message within one working day.
            </p>
            <Link to="/contact" className="mt-6 min-h-11 inline-flex items-center text-[15px] font-semibold text-gray-900 underline underline-offset-4">
              Ask us a question
            </Link>
          </div>
          <div className="lg:col-span-8 border-t border-gray-900/20">
            {FAQS.map((faq, i) => <FAQItem key={faq.q} id={i} {...faq} />)}
          </div>
        </div>
      </section>

      {/* ── JOURNAL ───────────────────────────────────────────────── */}
      {lead && (
        <section className="bg-white border-t border-gray-900/10 ph-sec py-16 sm:py-20 lg:py-28" aria-label="From the journal">
          <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
            <SectionHead title="Journal" label="Guides and news">
              <Link to="/blog" className="min-h-11 inline-flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.16em] text-gray-900 underline underline-offset-4">
                All articles
              </Link>
            </SectionHead>
            <div className="grid lg:grid-cols-12 gap-x-12 gap-y-12">
              <Link to={`/blog/${lead.slug}`} className="group lg:col-span-7 block">
                {lead.coverImage ? (
                  <img src={lead.coverImage} alt="" loading="lazy" className="ph-lead-img w-full aspect-[3/2] object-cover" />
                ) : (
                  <div className="w-full aspect-[3/2] bg-paper-deep flex items-end p-6">
                    <span className="font-display text-[2.5rem] leading-none text-gray-900/70">{lead.category || 'Journal'}</span>
                  </div>
                )}
                {lead.category && <p className="mt-5 text-[12px] font-semibold uppercase tracking-[0.14em] text-gray-600">{lead.category}</p>}
                <h3 className="ph-lead-title mt-2 font-display text-[1.9rem] sm:text-[2.3rem] leading-[1.1] tracking-[-0.02em] text-gray-900 group-hover:underline underline-offset-4 decoration-1">
                  {lead.title}
                </h3>
                {lead.excerpt && <p className="ph-clamp2 mt-3 text-[17px] leading-relaxed text-gray-700 max-w-[60ch] line-clamp-3">{lead.excerpt}</p>}
                {lead.readTime && (
                  <p className="mt-3 inline-flex items-center gap-1.5 text-[14px] text-gray-600"><Clock size={14} aria-hidden="true" /> {lead.readTime} min read</p>
                )}
              </Link>

              {sidePosts.length > 0 && (
                <ul className="lg:col-span-5">
                  {sidePosts.map((post) => (
                    <li key={post._id}>
                      <Link to={`/blog/${post.slug}`} className="pr-row group flex gap-5 py-5 border-t border-gray-900/20">
                        <div className="pr-text flex-1 min-w-0">
                          {post.category && <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-gray-600">{post.category}</p>}
                          <h3 className="pr-title mt-1.5 font-display text-[1.3rem] leading-snug text-gray-900 group-hover:underline underline-offset-4 decoration-1 line-clamp-3">
                            {post.title}
                          </h3>
                          {post.readTime && <p className="pr-meta mt-2 text-[14px] text-gray-600">{post.readTime} min read</p>}
                        </div>
                        {post.coverImage && (
                          <img src={post.coverImage} alt="" loading="lazy" width="112" height="112" className="pr-thumb w-24 h-24 sm:w-28 sm:h-28 object-cover shrink-0" />
                        )}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>
      )}

      {/* ── COMPARE BAR ───────────────────────────────────────────── */}
      {selected.length > 0 && (
        <div className="fixed bottom-0 left-0 right-0 z-50 bg-gray-900 text-white border-t border-white/10">
          <div className="max-w-7xl mx-auto pl-5 pr-20 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4">
            <p className="text-[15px] min-w-0">
              <strong className="tabular-nums">{selected.length}</strong> of 3 selected
              <span className="hidden md:inline text-white/70"> — {selected.map((s) => s.name).join(', ')}</span>
            </p>
            <div className="flex items-center gap-2 shrink-0">
              <button type="button" onClick={() => setSelected([])} className="h-11 px-4 text-[14px] underline underline-offset-4">Clear</button>
              <button type="button" onClick={goCompare} className="h-11 px-5 rounded-full bg-yellow-400 text-gray-900 text-[14px] font-semibold hover:bg-white transition-colors">
                Compare now
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
