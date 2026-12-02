import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, School, CalendarCheck, Globe,
  FileText, MessageSquare, ExternalLink, GraduationCap,
  Plus, Users, Menu, X, Video, Star,
  Megaphone, Ticket, DollarSign, CalendarClock,
  ArrowRight, ChevronRight,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../utils/api';
import { SidebarBody } from '../../components/dashboard/DashboardShell';
import { ChartCard, ColumnChart, columnTable, StatTile, SegmentedBar, BarList, RangeTabs, vizEyebrow } from '../../components/charts/Charts';
import { bucketize, fmtNum, fmtNaira, fmtNairaCompact } from '../../components/charts/chartUtils';

/* ─── NAVIGATION ───────────────────────────────────────────────── */
const NAV_SECTIONS = [
  { items: [{ to: '/admin', icon: LayoutDashboard, label: 'Dashboard', exact: true }] },
  { label: 'Listings', items: [
    { to: '/admin/schools', icon: School, label: 'Schools' },
    { to: '/admin/tutors', icon: GraduationCap, label: 'Tutors' },
    { to: '/admin/reviews', icon: Star, label: 'Reviews' },
  ] },
  { label: 'Bookings', items: [
    { to: '/admin/bookings', icon: CalendarCheck, label: 'Bookings' },
    { to: '/admin/applications', icon: Globe, label: 'Study abroad' },
    { to: '/admin/consultation-slots', icon: CalendarClock, label: 'Consultation slots' },
  ] },
  { label: 'People and money', items: [
    { to: '/admin/users', icon: Users, label: 'Users' },
    { to: '/admin/payroll', icon: DollarSign, label: 'Tutor payroll' },
    { to: '/admin/coupons', icon: Ticket, label: 'Coupons' },
  ] },
  { label: 'Content', items: [
    { to: '/admin/blog', icon: FileText, label: 'Journal posts' },
    { to: '/admin/videos', icon: Video, label: 'Videos' },
    { to: '/admin/banner', icon: Megaphone, label: 'Home banner' },
    { to: '/admin/messages', icon: MessageSquare, label: 'Messages' },
  ] },
  { label: 'Website', items: [{ to: '/', icon: ExternalLink, label: 'View live site', external: true }] },
];

/** Admin sidebar — same shell as every other signed-in area. Used by all /admin pages. */
export function AdminNav() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const handleLogout = () => { logout(); navigate('/'); };

  // The active item is the most specific route that matches the current path.
  const activeTo = NAV_SECTIONS.flatMap((s) => s.items)
    .filter((i) => !i.external && (i.exact ? pathname === i.to : pathname === i.to || pathname.startsWith(`${i.to}/`)))
    .sort((a, b) => b.to.length - a.to.length)[0]?.to;
  const sections = NAV_SECTIONS.map((s) => ({ ...s, items: s.items.map((i) => ({ ...i, id: i.to })) }));
  const activeLabel = sections.flatMap((s) => s.items).find((i) => i.id === activeTo)?.label || 'Admin';

  useEffect(() => { setMobileOpen(false); }, [pathname]);
  useEffect(() => {
    if (!mobileOpen) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setMobileOpen(false); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [mobileOpen]);

  const body = <SidebarBody portal="Admin" sections={sections} activeId={activeTo} user={user} onLogout={handleLogout} />;

  return (
    <>
      {/* Mobile top bar */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-50 h-14 bg-gray-950 text-white flex items-center gap-2 px-2 border-b border-white/10">
        <button type="button" onClick={() => setMobileOpen(true)} aria-label="Open admin menu" aria-expanded={mobileOpen}
          className="w-11 h-11 flex items-center justify-center">
          <Menu size={20} />
        </button>
        <span className="flex-1 min-w-0">
          <span className="block text-[11px] font-semibold uppercase tracking-[0.16em] text-yellow-400 leading-none">Admin</span>
          <span className="block mt-0.5 text-[15px] font-semibold truncate leading-tight">{activeLabel}</span>
        </span>
        <Link to="/" className="min-h-11 px-3 inline-flex items-center text-[13px] text-white/75 hover:text-white">View site</Link>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Admin menu">
          <div className="absolute inset-0 bg-black/60" onClick={() => setMobileOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-72 max-w-[86vw] shadow-2xl">
            {body}
            <button type="button" onClick={() => setMobileOpen(false)} aria-label="Close menu" autoFocus
              className="absolute top-3.5 right-2 w-11 h-11 flex items-center justify-center text-white/70 hover:text-white">
              <X size={18} />
            </button>
          </div>
        </div>
      )}

      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">{body}</aside>
    </>
  );
}

/* ─── HELPERS ──────────────────────────────────────────────────── */
function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr);
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

const SERVICE_LABELS = {
  'school-visit': 'School visit',
  'study-abroad-consultation': 'Consultation',
  'tutoring-session': 'Tutoring',
};
const ROLE_LABELS = { student: 'Students', parent: 'Parents', 'school-owner': 'School owners', tutor: 'Tutors' };
const SOURCE_LABELS = { subscriptions: 'Subscriptions', 'first-sessions': 'First sessions', consultations: 'Consultations', 'admission-forms': 'Admission forms' };
const STATUS_LABELS = {
  pending: 'Pending', confirmed: 'Confirmed', completed: 'Completed', cancelled: 'Cancelled',
  submitted: 'Submitted', 'in-review': 'In review', 'documents-requested': 'Documents requested', admitted: 'Admitted', rejected: 'Rejected',
  approved: 'Approved',
};
const pretty = (map, k) => map[k] || (k ? String(k).replace(/-/g, ' ').replace(/^\w/, (c) => c.toUpperCase()) : 'Unknown');

/** Keep the first n parts, fold the rest into "Other" (never a 5th hue). */
function foldParts(rows, labels, n = 4) {
  const sorted = [...rows].sort((a, b) => b.count - a.count);
  const head = sorted.slice(0, n).map((r) => ({ label: pretty(labels, r.key), value: r.count }));
  const rest = sorted.slice(n).reduce((s, r) => s + r.count, 0);
  return rest ? [...head, { label: 'Other', value: rest, color: 'var(--viz-other)' }] : head;
}

const PERIOD = { 7: '7 days', 30: '30 days', 90: '90 days', 365: '12 months' };

function Panel({ title, action, children, className = '' }) {
  return (
    <section className={`bg-white border border-gray-900/10 ${className}`}>
      <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-gray-900/10">
        <h2 className="font-sans text-[15px] font-semibold text-gray-900">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

const viewAll = (to) => (
  <Link to={to} className="inline-flex items-center gap-1 min-h-9 text-[13px] font-semibold text-gray-900 underline underline-offset-4 decoration-1">
    View all <ChevronRight size={13} aria-hidden="true" />
  </Link>
);

/* ─── DASHBOARD ────────────────────────────────────────────────── */
export function Dashboard() {
  const [stats,          setStats]          = useState(null);
  const [recentBookings, setRecentBookings] = useState([]);
  const [recentApps,     setRecentApps]     = useState([]);
  const [loading,        setLoading]        = useState(true);
  const [days,           setDays]           = useState(90);
  const [analytics,      setAnalytics]      = useState(null);
  const [aBusy,          setABusy]          = useState(true);
  const [aError,         setAError]         = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const [schools, bookings, applications, messages, users, tutors, blog] = await Promise.all([
          api.get('/schools/admin/all'),
          api.get('/bookings'),
          api.get('/study-abroad'),
          api.get('/contact'),
          api.get('/users', { params: { limit: 1 } }),
          api.get('/tutors/admin/all'),
          api.get('/blog/admin/all'),
        ]);
        const bList = bookings.data.bookings ?? [];
        const aList = applications.data.applications ?? [];
        const sList = schools.data.schools ?? [];
        const tList = tutors.data.tutors ?? [];
        const pList = blog.data.posts ?? [];
        setStats({
          totalSchools:      sList.length,
          pendingSchools:    sList.filter(s => s.status === 'pending').length,
          approvedSchools:   sList.filter(s => s.status === 'approved').length,
          totalTutors:       tList.length,
          activeTutors:      tList.filter(t => t.isActive).length,
          pendingTutors:     tList.filter(t => !t.isActive).length,
          totalUsers:        users.data.total ?? 0,
          totalBookings:     bList.length,
          pendingBookings:   bList.filter(b => b.status === 'pending').length,
          completedBookings: bList.filter(b => b.status === 'completed').length,
          totalApplications: aList.length,
          pendingApplications: aList.filter(a => a.status === 'submitted' || a.status === 'in-review').length,
          unreadMessages:    (messages.data.messages ?? []).filter(m => !m.isRead).length,
          totalBlogPosts:    pList.length,
          publishedPosts:    pList.filter(p => p.isPublished).length,
        });
        setRecentBookings(bList.slice(0, 6));
        setRecentApps(aList.slice(0, 5));
      } catch {
        setStats({});
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // Analytics: refetch keeps the previous render on screen (dimmed) — no skeleton flash.
  useEffect(() => {
    let cancelled = false;
    setABusy(true);
    api.get('/admin/analytics', { params: { days } })
      .then(({ data }) => { if (!cancelled) { const ok = !!data?.totals && !!data?.series; setAnalytics(ok ? data : null); setAError(!ok); } })
      .catch(() => { if (!cancelled) setAError(true); })
      .finally(() => { if (!cancelled) setABusy(false); });
    return () => { cancelled = true; };
  }, [days]);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const dateLabel = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const period = PERIOD[days];

  const attention = stats ? [
    stats.pendingSchools  > 0 && { n: stats.pendingSchools,  label: `school${stats.pendingSchools > 1 ? 's' : ''} to review`, to: '/admin/schools' },
    stats.pendingTutors   > 0 && { n: stats.pendingTutors,   label: `tutor${stats.pendingTutors > 1 ? 's' : ''} awaiting approval`, to: '/admin/tutors' },
    stats.unreadMessages  > 0 && { n: stats.unreadMessages,  label: `unread message${stats.unreadMessages > 1 ? 's' : ''}`, to: '/admin/messages' },
    stats.pendingBookings > 0 && { n: stats.pendingBookings, label: `booking${stats.pendingBookings > 1 ? 's' : ''} pending`, to: '/admin/bookings' },
    stats.pendingApplications > 0 && { n: stats.pendingApplications, label: `application${stats.pendingApplications > 1 ? 's' : ''} to review`, to: '/admin/applications' },
  ].filter(Boolean) : [];

  /* ── analytics → chart data ── */
  const A = analytics;
  const signupSeries = ['student', 'parent', 'school-owner', 'tutor'].map((k) => ({ key: k, label: ROLE_LABELS[k] }));
  const bookingSeries = ['tutoring-session', 'study-abroad-consultation', 'school-visit'].map((k) => ({ key: k, label: SERVICE_LABELS[k] }));
  const revenueSeries = ['subscriptions', 'first-sessions', 'consultations', 'admission-forms'].map((k) => ({ key: k, label: SOURCE_LABELS[k] }));
  const signupB  = A ? bucketize(A.series.signups, { days }) : [];
  const bookingB = A ? bucketize(A.series.bookings, { days }) : [];
  const revenueB = A ? bucketize(A.series.revenue, { days, field: 'total' }) : [];
  const appsB    = A ? bucketize(A.series.applications, { days, keyOf: () => 'apps' }) : [];
  const sum = (b) => b.map((x) => Object.values(x.values).reduce((s, v) => s + v, 0));
  const isEmpty = (b) => sum(b).every((v) => !v);

  const totals = [
    ['schools',  'Schools listed',  stats?.totalSchools,  `${stats?.approvedSchools ?? 0} live`, '/admin/schools'],
    ['users',    'Registered users', stats?.totalUsers,   'Students, parents and owners', '/admin/users'],
    ['tutors',   'Tutors',          stats?.totalTutors,   `${stats?.activeTutors ?? 0} active`, '/admin/tutors'],
    ['subs',     'Active subscriptions', A?.snapshot.activeSubscriptions, 'Weekly tutoring plans', '/admin/tutors'],
    ['bookings', 'Bookings',        stats?.totalBookings, `${stats?.completedBookings ?? 0} completed`, '/admin/bookings'],
    ['apps',     'Study abroad',    stats?.totalApplications, `${stats?.pendingApplications ?? 0} under review`, '/admin/applications'],
    ['posts',    'Journal posts',   stats?.totalBlogPosts, `${stats?.publishedPosts ?? 0} published`, '/admin/blog'],
  ];

  return (
    <div className="flex min-h-screen bg-paper">
      <AdminNav />

      <div className="flex-1 min-w-0 pt-14 lg:pt-0 flex flex-col">

        {/* ── HEADER ─────────────────────────────────────────── */}
        <header className="px-5 md:px-8 pt-8 pb-6 border-b border-gray-900/10">
          <p className={vizEyebrow}>{dateLabel}</p>
          <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
            <h1 className="font-display font-light text-[2.2rem] sm:text-[2.8rem] leading-none tracking-[-0.03em] text-gray-900">
              {greeting} <span className="text-gray-400" aria-hidden="true">/</span>
            </h1>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <Link to="/admin/schools" className="inline-flex items-center gap-1.5 min-h-11 px-4 rounded-full bg-gray-900 text-white text-[14px] font-semibold hover:bg-green-700 transition-colors">
                <Plus size={15} aria-hidden="true" /> Add school
              </Link>
              <Link to="/admin/blog" className="inline-flex items-center min-h-11 text-[14px] font-semibold text-gray-900 underline underline-offset-4 decoration-1">New post</Link>
            </div>
          </div>
        </header>

        <div className="flex-1 px-5 md:px-8 py-8 space-y-10">

          {/* ── NEEDS ATTENTION ─────────────────────────────── */}
          {!loading && (
            <section aria-label="Needs attention">
              {attention.length === 0 ? (
                <p className="text-[15px] text-gray-700">Nothing needs your attention right now.</p>
              ) : (
                <ul className="grid sm:grid-cols-2 xl:grid-cols-5 gap-px bg-gray-900/10 border border-gray-900/10">
                  {attention.map(({ n, label, to }) => (
                    <li key={to}>
                      <Link to={to} className="group flex items-baseline gap-3 h-full bg-white px-5 py-4 hover:bg-paper-deep transition-colors">
                        <span className="text-[1.6rem] leading-none font-semibold text-gray-900">{n}</span>
                        <span className="flex-1 text-[14px] text-gray-700 group-hover:text-gray-900">{label}</span>
                        <ArrowRight size={15} className="text-gray-400 group-hover:text-gray-900 self-center" aria-hidden="true" />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {/* ── ACTIVITY (scoped by the range filter) ──────── */}
          <section aria-labelledby="activity-h" className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 id="activity-h" className="font-display text-[1.7rem] leading-none text-gray-900">Activity</h2>
              <RangeTabs value={days} onChange={setDays} />
            </div>

            {aError && !A ? (
              <p className="bg-white border border-gray-900/10 px-5 py-6 text-[14px] text-gray-700">
                Analytics could not load. If you just deployed, restart the API so the new <code>/api/admin/analytics</code> route is live.
              </p>
            ) : (
              <>
                <div className={`grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 transition-opacity ${aBusy && A ? 'opacity-50' : ''}`}>
                  <StatTile label="New sign-ups" value={A?.totals.signups.value ?? 0} previous={A?.totals.signups.previous} periodLabel={period} trend={sum(signupB)} />
                  <StatTile label="Bookings" value={A?.totals.bookings.value ?? 0} previous={A?.totals.bookings.previous} periodLabel={period} trend={sum(bookingB)} />
                  <StatTile label="Revenue recorded" value={A?.totals.revenue.value ?? 0} previous={A?.totals.revenue.previous} periodLabel={period} trend={sum(revenueB)} format={fmtNairaCompact} />
                  <StatTile label="Study abroad applications" value={A?.totals.applications.value ?? 0} previous={A?.totals.applications.previous} periodLabel={period} trend={sum(appsB)} />
                </div>

                <div className="grid xl:grid-cols-2 gap-4">
                  <ChartCard title="Sign-ups by account type" subtitle={`Last ${period}`} busy={aBusy && !!A} empty={!A || isEmpty(signupB)} emptyText={`No new sign-ups in the last ${period}.`}
                    table={columnTable(signupB, signupSeries)}>
                    <ColumnChart buckets={signupB} series={signupSeries} label="Sign-ups by account type" />
                  </ChartCard>
                  <ChartCard title="Bookings by service" subtitle={`Last ${period}`} busy={aBusy && !!A} empty={!A || isEmpty(bookingB)} emptyText={`No bookings in the last ${period}.`}
                    table={columnTable(bookingB, bookingSeries)}>
                    <ColumnChart buckets={bookingB} series={bookingSeries} label="Bookings by service" />
                  </ChartCard>
                  <ChartCard title="Revenue recorded" subtitle={`Naira, last ${period}`} busy={aBusy && !!A} empty={!A || isEmpty(revenueB)} emptyText={`No payments recorded in the last ${period}.`}
                    table={columnTable(revenueB, revenueSeries, fmtNaira)} footnote={A?.notes?.revenue}>
                    <ColumnChart buckets={revenueB} series={revenueSeries} format={fmtNaira} axisFormat={fmtNairaCompact} label="Revenue recorded" />
                  </ChartCard>
                  <ChartCard title="Booking status" subtitle={`Bookings made in the last ${period}`} busy={aBusy && !!A} empty={!A || !A.breakdowns.bookingStatus.length} emptyText={`No bookings in the last ${period}.`}
                    table={A && { columns: [{ key: 'label', label: 'Status' }, { key: 'value', label: 'Bookings', format: fmtNum }], rows: foldParts(A.breakdowns.bookingStatus, STATUS_LABELS) }}>
                    {A && <SegmentedBar parts={foldParts(A.breakdowns.bookingStatus, STATUS_LABELS)} label="Booking status" />}
                  </ChartCard>
                </div>
              </>
            )}
          </section>

          {/* ── ALL-TIME MIX (not scoped by the filter) ─────── */}
          {A && (
            <section aria-labelledby="mix-h" className="space-y-5">
              <div>
                <h2 id="mix-h" className="font-display text-[1.7rem] leading-none text-gray-900">Platform mix</h2>
                <p className="mt-1.5 text-[13px] text-gray-600">All time · not affected by the date range</p>
              </div>
              <div className="grid lg:grid-cols-2 xl:grid-cols-3 gap-4">
                <ChartCard title="Accounts by type" table={{ columns: [{ key: 'label', label: 'Type' }, { key: 'value', label: 'Accounts', format: fmtNum }], rows: foldParts(A.breakdowns.usersByRole, ROLE_LABELS) }}>
                  <SegmentedBar parts={foldParts(A.breakdowns.usersByRole, ROLE_LABELS)} label="Accounts by type" />
                </ChartCard>
                <ChartCard title="Study abroad pipeline" empty={!A.breakdowns.appStatus.length} table={{ columns: [{ key: 'label', label: 'Status' }, { key: 'value', label: 'Applications', format: fmtNum }], rows: foldParts(A.breakdowns.appStatus, STATUS_LABELS) }}>
                  <SegmentedBar parts={foldParts(A.breakdowns.appStatus, STATUS_LABELS)} label="Study abroad pipeline" />
                </ChartCard>
                <ChartCard title="Top destinations" subtitle="Study abroad applications" empty={!A.breakdowns.appCountries.length}
                  table={{ columns: [{ key: 'label', label: 'Country' }, { key: 'value', label: 'Applications', format: fmtNum }], rows: A.breakdowns.appCountries.map((r) => ({ label: r.key, value: r.count })) }}>
                  <BarList items={A.breakdowns.appCountries.map((r) => ({ label: r.key, value: r.count }))} />
                </ChartCard>
                <ChartCard title="Live schools by state" subtitle="Top 8" empty={!A.breakdowns.schoolStates.length}
                  table={{ columns: [{ key: 'label', label: 'State' }, { key: 'value', label: 'Schools', format: fmtNum }], rows: A.breakdowns.schoolStates.map((r) => ({ label: r.key, value: r.count })) }}>
                  <BarList items={A.breakdowns.schoolStates.map((r) => ({ label: r.key, value: r.count }))} />
                </ChartCard>
                <ChartCard title="Subjects with most tutors" subtitle="Active tutors, top 8" empty={!A.breakdowns.tutorSubjects.length}
                  table={{ columns: [{ key: 'label', label: 'Subject' }, { key: 'value', label: 'Tutors', format: fmtNum }], rows: A.breakdowns.tutorSubjects.map((r) => ({ label: r.key, value: r.count })) }}>
                  <BarList items={A.breakdowns.tutorSubjects.map((r) => ({ label: r.key, value: r.count }))} />
                </ChartCard>
                <ChartCard title="Platform totals">
                  <dl>
                    {totals.map(([k, label, value, sub, to]) => (
                      <div key={k} className="flex items-baseline justify-between gap-4 py-2 border-b border-gray-900/10 last:border-0">
                        <dt className="text-[13px]"><Link to={to} className="text-gray-800 hover:underline underline-offset-4">{label}</Link><span className="block text-[12px] text-gray-500">{sub}</span></dt>
                        <dd className="text-[1.15rem] font-semibold text-gray-900 tabular-nums">{value == null ? '—' : fmtNum(value)}</dd>
                      </div>
                    ))}
                  </dl>
                </ChartCard>
              </div>
            </section>
          )}

          {/* ── RECENT ACTIVITY ─────────────────────────────── */}
          <div className="grid xl:grid-cols-2 gap-4">
            <Panel title="Recent bookings" action={viewAll('/admin/bookings')}>
              {loading ? <p className="px-5 py-6 text-[14px] text-gray-600">Loading…</p>
                : recentBookings.length === 0 ? <p className="px-5 py-10 text-center text-[14px] text-gray-600">No bookings yet.</p>
                : (
                  <ul>
                    {recentBookings.map(b => (
                      <li key={b._id} className="flex items-center gap-4 px-5 py-3 border-b border-gray-900/10 last:border-0">
                        <div className="flex-1 min-w-0">
                          <p className="text-[14px] font-semibold text-gray-900 truncate">{b.name}</p>
                          <p className="text-[12.5px] text-gray-600">
                            {SERVICE_LABELS[b.service] || b.service}
                            {b.date && ` · ${new Date(b.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`}
                          </p>
                        </div>
                        <span className="hidden sm:block text-[12px] text-gray-500 shrink-0">{timeAgo(b.createdAt)}</span>
                        <span className="text-[12px] font-semibold text-gray-800 shrink-0 w-20 text-right">{pretty(STATUS_LABELS, b.status)}</span>
                      </li>
                    ))}
                  </ul>
                )}
            </Panel>

            <Panel title="Recent study abroad applications" action={viewAll('/admin/applications')}>
              {loading ? <p className="px-5 py-6 text-[14px] text-gray-600">Loading…</p>
                : recentApps.length === 0 ? <p className="px-5 py-10 text-center text-[14px] text-gray-600">No applications yet.</p>
                : (
                  <ul>
                    {recentApps.map(app => (
                      <li key={app._id} className="flex items-center gap-4 px-5 py-3 border-b border-gray-900/10 last:border-0">
                        <div className="flex-1 min-w-0">
                          <p className="text-[14px] font-semibold text-gray-900 truncate">{app.fullName}</p>
                          <p className="text-[12.5px] text-gray-600 truncate">{[app.destinationCountry, app.program, app.university].filter(Boolean).join(' · ')}</p>
                        </div>
                        <span className="hidden sm:block text-[12px] text-gray-500 shrink-0">{timeAgo(app.createdAt)}</span>
                        <span className="text-[12px] font-semibold text-gray-800 shrink-0 w-28 text-right">{pretty(STATUS_LABELS, app.status)}</span>
                      </li>
                    ))}
                  </ul>
                )}
            </Panel>
          </div>

          {/* ── SHORTCUTS ───────────────────────────────────── */}
          <section aria-labelledby="sc-h">
            <h2 id="sc-h" className={vizEyebrow}>Shortcuts</h2>
            <ul className="mt-3 grid sm:grid-cols-2 lg:grid-cols-4 border-t border-gray-900">
              {[
                ['Review schools', '/admin/schools', School], ['Approve tutors', '/admin/tutors', GraduationCap],
                ['Study abroad', '/admin/applications', Globe], ['Bookings', '/admin/bookings', CalendarCheck],
                ['Write a post', '/admin/blog', FileText], ['Coupons', '/admin/coupons', Ticket],
                ['Tutor payroll', '/admin/payroll', DollarSign], ['Messages', '/admin/messages', MessageSquare],
              ].map(([label, to, Icon]) => (
                <li key={to} className="border-b border-gray-900/15">
                  <Link to={to} className="group flex items-center gap-3 min-h-12 py-2 pr-3 text-[14px] text-gray-900 hover:text-green-700">
                    <Icon size={16} className="text-gray-500 group-hover:text-green-700" aria-hidden="true" />
                    <span className="flex-1">{label}</span>
                    <ArrowRight size={14} className="opacity-40 group-hover:opacity-100" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
