import { useState, useEffect, useRef, useCallback } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Menu, X, ChevronDown, ArrowUpRight } from 'lucide-react';
import SuggestSchoolModal from './SuggestSchoolModal';
import Logo from './Logo';
import ThemeToggle from './ThemeToggle';

const EDUCATION_ITEMS = [
  { to: '/',               label: 'Find a school',  end: true },
  { to: '/schools',        label: 'All schools' },
  { to: '/find-tutoring',  label: 'Find tutoring' },
  { to: '/become-a-tutor', label: 'Become a tutor' },
];

const STUDY_ABROAD_COUNTRIES = [
  { slug: 'united-kingdom', code: 'gb', label: 'United Kingdom' },
  { slug: 'canada',         code: 'ca', label: 'Canada'         },
  { slug: 'united-states',  code: 'us', label: 'United States'  },
  { slug: 'australia',      code: 'au', label: 'Australia'      },
  { slug: 'germany',        code: 'de', label: 'Germany'        },
  { slug: 'ireland',        code: 'ie', label: 'Ireland'        },
  { slug: 'netherlands',    code: 'nl', label: 'Netherlands'    },
  { slug: 'new-zealand',    code: 'nz', label: 'New Zealand'    },
];

const NAV_ITEMS = [
  { to: '/compare',          label: 'Compare' },
  { to: '/list-your-school', label: 'List your school' },
];

const MORE_ITEMS = [
  { to: '/blog',    label: 'Journal' },
  { to: '/videos',  label: 'Video reviews' },
  { to: '/about',   label: 'About' },
  { to: '/contact', label: 'Contact' },
];

function getDashboardLink(role) {
  if (role === 'admin') return '/admin';
  if (role === 'student') return '/dashboard/student';
  if (role === 'parent') return '/dashboard/parent';
  if (role === 'school-owner') return '/dashboard/school-owner';
  if (role === 'tutor') return '/dashboard/tutor';
  return '/';
}

function getDashboardLabel(role) {
  if (role === 'admin') return 'Admin panel';
  if (role === 'school-owner') return 'School dashboard';
  if (role === 'tutor') return 'Tutor dashboard';
  return 'My dashboard';
}

const linkBase = 'relative inline-flex items-center gap-1 h-11 px-3 text-[14px] font-medium transition-colors';
const linkIdle = 'text-gray-700 hover:text-gray-900';
const linkActive = 'text-gray-900 after:absolute after:left-3 after:right-3 after:bottom-2 after:h-px after:bg-gray-900';

/* Desktop dropdown — opens on hover, focus, or click; closes on Escape / blur. */
function Dropdown({ label, to, end, children, width = 'w-56' }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  return (
    <div
      ref={ref}
      className="relative"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={(e) => { if (!ref.current?.contains(e.relatedTarget)) setOpen(false); }}
      onKeyDown={(e) => { if (e.key === 'Escape') { setOpen(false); ref.current?.querySelector('a,button')?.focus(); } }}
    >
      {to ? (
        <NavLink to={to} end={end} aria-haspopup="true" aria-expanded={open}
          className={({ isActive }) => `${linkBase} ${isActive ? linkActive : linkIdle}`}>
          {label}
          <ChevronDown size={13} className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
        </NavLink>
      ) : (
        <button type="button" aria-haspopup="true" aria-expanded={open} onClick={() => setOpen((v) => !v)}
          className={`${linkBase} ${linkIdle}`}>
          {label}
          <ChevronDown size={13} className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
        </button>
      )}
      <div className={`absolute left-0 top-full z-50 transition duration-150 ${open ? 'opacity-100 visible' : 'opacity-0 invisible'}`}>
        <div className={`${width} bg-white border border-gray-900 py-2`}>{children}</div>
      </div>
    </div>
  );
}

const ddItem = ({ isActive }) =>
  `flex items-center gap-2.5 px-4 py-2 text-[14px] transition-colors ${isActive ? 'text-gray-900 font-semibold' : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'}`;

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [showSuggest, setShowSuggest] = useState(false);
  const [mobileSection, setMobileSection] = useState(null);
  const panelRef = useRef(null);
  const burgerRef = useRef(null);

  useEffect(() => { setMenuOpen(false); }, [location]);

  const closeMenu = useCallback(() => {
    setMenuOpen(false);
    burgerRef.current?.focus();
  }, []);

  // Mobile menu: lock scroll, focus first control, trap Tab, close on Escape.
  useEffect(() => {
    if (!menuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const panel = panelRef.current;
    const focusables = () => [...panel.querySelectorAll('a[href],button:not([disabled])')];
    focusables()[0]?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); closeMenu(); }
      if (e.key === 'Tab') {
        const els = focusables();
        const first = els[0], last = els[els.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = prev; document.removeEventListener('keydown', onKey); };
  }, [menuOpen, closeMenu]);

  const handleLogout = () => { logout(); navigate('/'); };
  const userInitial = user?.name?.charAt(0)?.toUpperCase() || '?';

  return (
    <>
      <header className="sticky top-0 z-50 bg-paper">
        {/* Utility bar — desktop */}
        <div className="hidden lg:block bg-gray-900">
          <div className="max-w-7xl mx-auto px-6 h-9 flex items-center justify-between text-[12.5px] text-white/80">
            <p className="text-white/70 text-[12.5px]">Serving families in Nigeria, Ghana, The Gambia and Cameroon</p>
            <div className="flex items-center gap-5">
              <ThemeToggle tone="onDark" />
              <span className="w-px h-3.5 bg-white/20" aria-hidden="true" />
              <button type="button" onClick={() => setShowSuggest(true)} className="hover:text-white transition-colors">
                Suggest a school
              </button>
              <Link to="/reviews" className="hover:text-white transition-colors">Parent reviews</Link>
              {user ? (
                <>
                  <Link to={getDashboardLink(user.role)} className="hover:text-white transition-colors">{getDashboardLabel(user.role)}</Link>
                  <button type="button" onClick={handleLogout} className="hover:text-white transition-colors">Log out</button>
                </>
              ) : (
                <Link to="/login" className="hover:text-white transition-colors">Log in</Link>
              )}
            </div>
          </div>
        </div>

        {/* Main bar */}
        <div className="border-b border-gray-900/15">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="flex items-center justify-between h-16 lg:h-18 gap-6">
              <Link to="/" aria-label="Education Naija & Overseas — home">
                <Logo />
              </Link>

              <nav aria-label="Main" className="hidden lg:flex items-center">
                <Dropdown label="Schools" to="/" end>
                  {EDUCATION_ITEMS.map(({ to, label, end }) => (
                    <NavLink key={to} to={to} end={end} className={ddItem}>{label}</NavLink>
                  ))}
                </Dropdown>

                <Dropdown label="Study abroad" to="/study-abroad" width="w-60">
                  {STUDY_ABROAD_COUNTRIES.map(({ slug, code, label }) => (
                    <NavLink key={slug} to={`/study-abroad/${slug}`} className={ddItem}>
                      <img src={`https://flagcdn.com/w20/${code}.png`} alt="" width="20" height="14" className="w-5 h-3.5 object-cover shrink-0" />
                      {label}
                    </NavLink>
                  ))}
                  <div className="border-t border-gray-200 mt-2 pt-2">
                    <NavLink to="/study-abroad" end className={ddItem}>All destinations</NavLink>
                  </div>
                </Dropdown>

                {NAV_ITEMS.map(({ to, label }) => (
                  <NavLink key={to} to={to} className={({ isActive }) => `${linkBase} ${isActive ? linkActive : linkIdle}`}>
                    {label}
                  </NavLink>
                ))}

                <Dropdown label="More" width="w-48">
                  {MORE_ITEMS.map(({ to, label }) => (
                    <NavLink key={to} to={to} className={ddItem}>{label}</NavLink>
                  ))}
                </Dropdown>
              </nav>

              <div className="hidden lg:flex items-center gap-3 shrink-0">
                {user ? (
                  <Link to={getDashboardLink(user.role)} className="flex items-center gap-2 text-[14px] font-medium text-gray-900">
                    <span className="w-9 h-9 bg-green-700 text-white rounded-full flex items-center justify-center text-[13px] font-semibold">{userInitial}</span>
                    <span className="sr-only">{getDashboardLabel(user.role)}</span>
                  </Link>
                ) : (
                  <Link to="/register"
                    className="inline-flex items-center h-11 px-5 rounded-full bg-gray-900 text-white text-[14px] font-semibold hover:bg-green-700 transition-colors">
                    Create account
                  </Link>
                )}
              </div>

              {/* Mobile trigger */}
              <button
                ref={burgerRef}
                type="button"
                className="lg:hidden -mr-2 w-11 h-11 flex items-center justify-center text-gray-900"
                onClick={() => setMenuOpen(true)}
                aria-label="Open menu"
                aria-expanded={menuOpen}
                aria-controls="mobile-menu"
              >
                <Menu size={24} />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile menu — full-screen paper sheet */}
      <div
        id="mobile-menu"
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        className={`lg:hidden fixed inset-0 z-60 bg-paper flex flex-col transition-[opacity,visibility] duration-200 ${menuOpen ? 'opacity-100 visible' : 'opacity-0 invisible'}`}
      >
        <div className="flex items-center justify-between h-16 px-4 border-b border-gray-900/15 shrink-0">
          <Link to="/" onClick={() => setMenuOpen(false)} aria-label="Home"><Logo /></Link>
          <button type="button" onClick={closeMenu} aria-label="Close menu" className="-mr-2 w-11 h-11 flex items-center justify-center text-gray-900">
            <X size={24} />
          </button>
        </div>

        <nav aria-label="Mobile" className="flex-1 overflow-y-auto px-5 py-4">
          {[
            { key: 'schools', label: 'Schools', items: EDUCATION_ITEMS },
            { key: 'abroad', label: 'Study abroad', items: [{ to: '/study-abroad', label: 'All destinations', end: true }, ...STUDY_ABROAD_COUNTRIES.map((c) => ({ to: `/study-abroad/${c.slug}`, label: c.label, code: c.code }))] },
          ].map(({ key, label, items }) => (
            <div key={key} className="border-b border-gray-900/10">
              <button
                type="button"
                onClick={() => setMobileSection((s) => (s === key ? null : key))}
                aria-expanded={mobileSection === key}
                className="w-full flex items-center justify-between py-4 font-display text-[1.75rem] leading-none text-gray-900"
              >
                {label}
                <ChevronDown size={22} className={`transition-transform duration-200 ${mobileSection === key ? 'rotate-180' : ''}`} aria-hidden="true" />
              </button>
              {mobileSection === key && (
                <ul className="pb-4 grid gap-0.5">
                  {items.map(({ to, label: l, end, code }) => (
                    <li key={to}>
                      <NavLink to={to} end={end} onClick={() => setMenuOpen(false)}
                        className={({ isActive }) => `flex items-center gap-3 min-h-11 text-[16px] ${isActive ? 'text-gray-900 font-semibold' : 'text-gray-700'}`}>
                        {code && <img src={`https://flagcdn.com/w20/${code}.png`} alt="" width="20" height="14" className="w-5 h-3.5 object-cover" />}
                        {l}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}

          {[...NAV_ITEMS, ...MORE_ITEMS].map(({ to, label }) => (
            <NavLink key={to} to={to} onClick={() => setMenuOpen(false)}
              className="flex items-center justify-between py-4 border-b border-gray-900/10 font-display text-[1.75rem] leading-none text-gray-900">
              {label}
            </NavLink>
          ))}

          <button type="button" onClick={() => { setMenuOpen(false); setShowSuggest(true); }}
            className="mt-6 inline-flex items-center gap-1.5 min-h-11 text-[16px] font-medium text-gray-900 underline underline-offset-4 decoration-gray-400">
            Suggest a school we're missing <ArrowUpRight size={16} aria-hidden="true" />
          </button>

          <div className="mt-6">
            <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-gray-600 mb-2">Theme</p>
            <ThemeToggle variant="segmented" />
          </div>
        </nav>

        <div className="px-5 py-5 border-t border-gray-900/15 shrink-0">
          {user ? (
            <div className="flex items-center gap-3">
              <Link to={getDashboardLink(user.role)} onClick={() => setMenuOpen(false)}
                className="flex-1 inline-flex items-center justify-center h-12 rounded-full bg-gray-900 text-white text-[15px] font-semibold">
                {getDashboardLabel(user.role)}
              </Link>
              <button type="button" onClick={handleLogout} className="h-12 px-5 rounded-full border border-gray-900 text-[15px] font-semibold text-gray-900">
                Log out
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <Link to="/login" onClick={() => setMenuOpen(false)}
                className="inline-flex items-center justify-center h-12 rounded-full border border-gray-900 text-[15px] font-semibold text-gray-900">
                Log in
              </Link>
              <Link to="/register" onClick={() => setMenuOpen(false)}
                className="inline-flex items-center justify-center h-12 rounded-full bg-gray-900 text-white text-[15px] font-semibold">
                Create account
              </Link>
            </div>
          )}
        </div>
      </div>

      {showSuggest && <SuggestSchoolModal onClose={() => setShowSuggest(false)} />}
    </>
  );
}
