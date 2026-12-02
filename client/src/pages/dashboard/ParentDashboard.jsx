import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Search, Heart, BarChart3, CalendarCheck,
  Users, X, Trash2, Plus, ChevronDown, Pencil, ArrowRight, Settings, ClipboardList,
} from 'lucide-react';
import ChangePasswordSection from '../../components/ChangePasswordSection';
import toast from 'react-hot-toast';
import api from '../../utils/api';
import { schoolCover } from '../../utils/schoolImage';
import { useAuth } from '../../context/AuthContext';
import DashboardShell from '../../components/dashboard/DashboardShell';
import TutorApplicationBanner from '../../components/TutorApplicationBanner';
import { ParentAnalytics } from '../../components/dashboard/RoleAnalytics';
import useTabParam from '../../components/dashboard/useTabParam';
import {
  SectionTitle, Panel, Empty, Loading, StatusText, Figures, Facts, Note,
  input, label, btn, btnOutline, btnSm, btnSmOutline, link, linkDanger, box,
} from '../../components/dashboard/ui';

const NIGERIAN_STATES = [
  'Abia','Adamawa','Akwa Ibom','Anambra','Bauchi','Bayelsa','Benue','Borno',
  'Cross River','Delta','Ebonyi','Edo','Ekiti','Enugu','FCT','Gombe','Imo',
  'Jigawa','Kaduna','Kano','Katsina','Kebbi','Kogi','Kwara','Lagos',
  'Nasarawa','Niger','Ogun','Ondo','Osun','Oyo','Plateau','Rivers',
  'Sokoto','Taraba','Yobe','Zamfara',
];

const SCHOOL_TYPES = ['Government', 'Private', 'Federal', 'International', 'Mission'];
const CURRICULA = ['WAEC', 'NECO', 'IB', 'Cambridge', 'Montessori', 'American'];

const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'find', label: 'Find schools', icon: Search },
  { id: 'saved', label: 'Saved schools', icon: Heart },
  { id: 'compare', label: 'Compare', icon: BarChart3 },
  { id: 'visits', label: 'School visits', icon: CalendarCheck },
  { id: 'admissions', label: 'Applications', icon: ClipboardList },
  { id: 'children', label: 'My children', icon: Users },
  { id: 'settings', label: 'Settings', icon: Settings },
];

function formatFee(amount) {
  if (!amount) return 'Fees on request';
  return `₦${Number(amount).toLocaleString()} a year`;
}

const place = (s) => [s.city, s.state].filter(Boolean).join(', ');
const typeLabel = (t) => (t ? `${t.charAt(0).toUpperCase()}${t.slice(1)}` : '');
/** "Ikeja, Lagos · Private · Secondary" */
const schoolMeta = (s) => [place(s), typeLabel(s.type), s.level && typeLabel(s.level)].filter(Boolean).join(' · ');
const isUpcoming = (v) => v.status !== 'cancelled' && new Date(v.date) >= new Date(new Date().toDateString());

function SkeletonCard() {
  return (
    <div className={`${box} p-4`}>
      <div className="h-36 skeleton-shimmer mb-3" />
      <div className="h-4 skeleton-shimmer w-3/4 mb-2" />
      <div className="h-3 skeleton-shimmer w-1/2 mb-3" />
      <div className="h-8 skeleton-shimmer" />
    </div>
  );
}

function Select({ value, onChange, children, className = '', ...rest }) {
  return (
    <div className={`relative ${className}`}>
      <select value={value} onChange={onChange} className={`${input} appearance-none pr-9`} {...rest}>{children}</select>
      <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" aria-hidden="true" />
    </div>
  );
}

export default function ParentDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('overview');
  useTabParam(TABS.map((t) => t.id), setActiveTab);

  // Saved schools
  const [savedSchools, setSavedSchools] = useState(() => {
    try {
      const stored = localStorage.getItem('savedSchools');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  // School notes
  const [schoolNotes, setSchoolNotes] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('schoolNotes') || '{}');
    } catch {
      return {};
    }
  });

  // Find Schools state
  const [searchQuery, setSearchQuery] = useState('');
  const [filterState, setFilterState] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterCurriculum, setFilterCurriculum] = useState('');
  const [schoolResults, setSchoolResults] = useState([]);
  const [schoolsLoading, setSchoolsLoading] = useState(false);
  const [schoolsFetched, setSchoolsFetched] = useState(false);
  const [selectedForCompare, setSelectedForCompare] = useState([]);

  // School visits
  const [visits, setVisits] = useState([]);
  const [visitsLoading, setVisitsLoading] = useState(false);

  // My children
  const [children, setChildren] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('myChildren') || '[]');
    } catch {
      return [];
    }
  });
  const [showAddChild, setShowAddChild] = useState(false);
  const [editingChild, setEditingChild] = useState(null);
  const [childForm, setChildForm] = useState({ name: '', age: '', grade: '', preferences: '' });

  // Quick search (overview)
  const [quickState, setQuickState] = useState('');
  const [quickType, setQuickType] = useState('');

  useEffect(() => {
    localStorage.setItem('savedSchools', JSON.stringify(savedSchools));
  }, [savedSchools]);

  useEffect(() => {
    localStorage.setItem('schoolNotes', JSON.stringify(schoolNotes));
  }, [schoolNotes]);

  useEffect(() => {
    localStorage.setItem('myChildren', JSON.stringify(children));
  }, [children]);

  const fetchVisits = useCallback(async () => {
    setVisitsLoading(true);
    try {
      const { data } = await api.get('/bookings/my', { params: { service: 'school-visit' } });
      setVisits(data.bookings || []);
    } catch {
      setVisits([]);
    } finally {
      setVisitsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab !== 'visits') return;
    fetchVisits();
  }, [activeTab, fetchVisits]);

  const fetchSchools = useCallback(async () => {
    setSchoolsLoading(true);
    setSchoolsFetched(false);
    try {
      const params = {};
      if (searchQuery.trim()) params.search = searchQuery.trim();
      if (filterState) params.state = filterState;
      if (filterType) params.type = filterType.toLowerCase();
      if (filterCurriculum) params.curriculum = filterCurriculum;
      const { data } = await api.get('/schools', { params });
      setSchoolResults(data.schools || []);
    } catch {
      setSchoolResults([]);
      toast.error('We couldn’t load schools. Please try again.');
    } finally {
      setSchoolsLoading(false);
      setSchoolsFetched(true);
    }
  }, [searchQuery, filterState, filterType, filterCurriculum]);

  useEffect(() => {
    if (activeTab === 'find') {
      fetchSchools();
    }
  }, [activeTab, fetchSchools]);

  const toggleSaveSchool = (school) => {
    const exists = savedSchools.find((s) => s._id === school._id);
    if (exists) {
      setSavedSchools((prev) => prev.filter((s) => s._id !== school._id));
      toast('Removed from your saved schools');
    } else {
      setSavedSchools((prev) => [...prev, school]);
      toast.success('Saved');
    }
  };

  const isSaved = (id) => savedSchools.some((s) => s._id === id);

  const toggleCompare = (school) => {
    const exists = selectedForCompare.find((s) => s._id === school._id);
    if (exists) {
      setSelectedForCompare((prev) => prev.filter((s) => s._id !== school._id));
    } else {
      if (selectedForCompare.length >= 3) {
        toast.error('You can compare up to three schools at a time.');
        return;
      }
      setSelectedForCompare((prev) => [...prev, school]);
      toast.success('Added to your comparison');
    }
  };

  const isSelectedForCompare = (id) => selectedForCompare.some((s) => s._id === id);

  const handleCompareNavigate = () => {
    if (selectedForCompare.length < 2) {
      toast.error('Pick at least two schools to compare.');
      return;
    }
    navigate('/compare', { state: { schools: selectedForCompare } });
  };

  const handleCancelVisit = async (visitId) => {
    try {
      await api.patch(`/bookings/${visitId}/cancel`);
      setVisits((prev) => prev.map((v) => v._id === visitId ? { ...v, status: 'cancelled' } : v));
      toast.success('Visit cancelled');
    } catch {
      toast.error('We couldn’t cancel that visit. Please try again.');
    }
  };

  const handleSaveChild = () => {
    if (!childForm.name.trim()) {
      toast.error('Please add your child’s name.');
      return;
    }
    if (editingChild !== null) {
      setChildren((prev) => prev.map((c, i) => i === editingChild ? { ...childForm } : c));
      toast.success('Changes saved');
    } else {
      setChildren((prev) => [...prev, { ...childForm }]);
      toast.success(`${childForm.name.trim().split(' ')[0]} added`);
    }
    setChildForm({ name: '', age: '', grade: '', preferences: '' });
    setShowAddChild(false);
    setEditingChild(null);
  };

  const handleEditChild = (idx) => {
    setChildForm({ ...children[idx] });
    setEditingChild(idx);
    setShowAddChild(true);
  };

  const handleDeleteChild = (idx) => {
    setChildren((prev) => prev.filter((_, i) => i !== idx));
    toast('Removed');
  };

  const handleQuickSearch = () => {
    const params = new URLSearchParams();
    if (quickState) params.set('state', quickState);
    if (quickType) params.set('type', quickType.toLowerCase());
    navigate(`/?${params.toString()}`);
  };

  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
  };

  const firstName = user?.name?.split(' ')[0] || 'there';
  const byId = Object.fromEntries(TABS.map((t) => [t.id, t]));
  const upcomingVisits = visits.filter(isUpcoming).length;
  const sections = [
    { items: [byId.overview] },
    { label: 'School search', items: [byId.find, byId.saved, byId.compare] },
    { label: 'Your family', items: [{ ...byId.visits, badge: upcomingVisits }, byId.admissions, byId.children] },
    { label: 'Account', items: [byId.settings, { label: 'Back to the site', icon: ArrowRight, to: '/' }] },
  ];
  const SUBTITLES = {
    overview: 'Your shortlist, your visits and what to do next.',
    find: 'Search verified schools by state, type and curriculum.',
    saved: 'Schools you have shortlisted, with your own notes.',
    compare: 'Put up to three schools side by side.',
    visits: 'Book a visit and keep track of the ones you have planned.',
    admissions: 'Admission forms you have sent to schools.',
    children: 'Who you are choosing a school for.',
    settings: 'Your account and password.',
  };
  const BOTTOM = [byId.overview, byId.find, byId.saved, byId.visits, byId.children]
    .map((t) => ({ ...t, label: { overview: 'Home', find: 'Find', saved: 'Saved', visits: 'Visits', children: 'Children' }[t.id] }));

  return (
    <DashboardShell
      portal="Parent"
      sections={sections}
      activeId={activeTab}
      onSelect={handleTabChange}
      user={user}
      onLogout={() => { logout(); navigate('/login'); }}
      title={activeTab === 'overview' ? `Hello, ${firstName}` : byId[activeTab]?.label}
      subtitle={SUBTITLES[activeTab]}
      bottomTabs={BOTTOM}
      banner={<TutorApplicationBanner variant="inset" />}
    >
      {activeTab === 'overview' && (
        <OverviewTab
          savedSchools={savedSchools}
          visits={visits}
          childCount={children.length}
          quickState={quickState}
          setQuickState={setQuickState}
          quickType={quickType}
          setQuickType={setQuickType}
          handleQuickSearch={handleQuickSearch}
          onRemoveSaved={(id) => setSavedSchools((prev) => prev.filter((s) => s._id !== id))}
          onNavigate={handleTabChange}
        />
      )}
      {activeTab === 'find' && (
        <FindSchoolsTab
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          filterState={filterState}
          setFilterState={setFilterState}
          filterType={filterType}
          setFilterType={setFilterType}
          filterCurriculum={filterCurriculum}
          setFilterCurriculum={setFilterCurriculum}
          schools={schoolResults}
          loading={schoolsLoading}
          fetched={schoolsFetched}
          isSaved={isSaved}
          toggleSaveSchool={toggleSaveSchool}
          isSelectedForCompare={isSelectedForCompare}
          toggleCompare={toggleCompare}
          selectedForCompare={selectedForCompare}
          handleCompareNavigate={handleCompareNavigate}
          fetchSchools={fetchSchools}
        />
      )}
      {activeTab === 'saved' && (
        <SavedSchoolsTab
          savedSchools={savedSchools}
          setSavedSchools={setSavedSchools}
          schoolNotes={schoolNotes}
          setSchoolNotes={setSchoolNotes}
          onNavigate={handleTabChange}
          selectedForCompare={selectedForCompare}
          toggleCompare={toggleCompare}
        />
      )}
      {activeTab === 'compare' && (
        <CompareTab
          selectedForCompare={selectedForCompare}
          setSelectedForCompare={setSelectedForCompare}
          handleCompareNavigate={handleCompareNavigate}
          onNavigate={handleTabChange}
        />
      )}
      {activeTab === 'visits' && (
        <VisitsTab
          visits={visits}
          loading={visitsLoading}
          onCancel={handleCancelVisit}
          user={user}
          onBookingCreated={fetchVisits}
          savedSchools={savedSchools}
        />
      )}
      {activeTab === 'admissions' && <ParentAdmissionsTab />}
      {activeTab === 'children' && (
        <ChildrenTab
          children={children}
          showAddChild={showAddChild}
          setShowAddChild={setShowAddChild}
          childForm={childForm}
          setChildForm={setChildForm}
          editingChild={editingChild}
          setEditingChild={setEditingChild}
          handleSaveChild={handleSaveChild}
          handleEditChild={handleEditChild}
          handleDeleteChild={handleDeleteChild}
        />
      )}
      {activeTab === 'settings' && (
        <div className="space-y-8 max-w-2xl">
          <Panel title="Your account">
            <Facts rows={[['Name', user?.name || '—'], ['Email', user?.email || '—'], ['Account type', 'Parent']]} />
          </Panel>
          <ChangePasswordSection />
        </div>
      )}
    </DashboardShell>
  );
}

// ─── Overview Tab ────────────────────────────────────────────────────────────

function OverviewTab({
  savedSchools, visits, childCount, quickState, setQuickState,
  quickType, setQuickType, handleQuickSearch, onRemoveSaved, onNavigate,
}) {
  const upcoming = visits.filter(isUpcoming);
  return (
    <div className="space-y-10 max-w-6xl">
      <Figures items={[
        { label: 'Saved schools', value: savedSchools.length, onClick: () => onNavigate('saved') },
        { label: 'Upcoming visits', value: upcoming.length, onClick: () => onNavigate('visits') },
        { label: childCount === 1 ? 'Child added' : 'Children added', value: childCount, onClick: () => onNavigate('children') },
      ]} />

      <ParentAnalytics visits={visits} />

      <div className="grid lg:grid-cols-2 gap-5">
        <Panel title="Your shortlist" bodyClass="" action={
          <button type="button" onClick={() => onNavigate('saved')} className={link}>See all <ArrowRight size={13} aria-hidden="true" /></button>
        }>
          {savedSchools.length === 0 ? (
            <p className="px-5 py-6 text-[14px] text-gray-700">
              Nothing saved yet. <button type="button" onClick={() => onNavigate('find')} className={link}>Find schools</button>
            </p>
          ) : (
            <ul>
              {savedSchools.slice(0, 4).map((school) => (
                <li key={school._id} className="flex items-center gap-3 px-5 py-3 border-b border-gray-900/10 last:border-0">
                  <div className="flex-1 min-w-0">
                    <p className="text-[14px] font-semibold text-gray-900 truncate">{school.name}</p>
                    <p className="text-[12.5px] text-gray-600 truncate">{schoolMeta(school)} · {formatFee(school.fees?.tuition)}</p>
                  </div>
                  <button type="button" onClick={() => onRemoveSaved(school._id)} aria-label={`Remove ${school.name}`}
                    className="w-9 h-9 flex items-center justify-center text-gray-500 hover:text-red-700 shrink-0">
                    <Trash2 size={15} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Coming up" bodyClass="" action={
          <button type="button" onClick={() => onNavigate('visits')} className={link}>All visits <ArrowRight size={13} aria-hidden="true" /></button>
        }>
          {upcoming.length === 0 ? (
            <p className="px-5 py-6 text-[14px] text-gray-700">
              No visits booked. <button type="button" onClick={() => onNavigate('visits')} className={link}>Book a visit</button>
            </p>
          ) : (
            <ul>
              {upcoming.slice(0, 4).map((visit) => (
                <li key={visit._id} className="flex items-center gap-3 px-5 py-3 border-b border-gray-900/10 last:border-0">
                  <div className="flex-1 min-w-0">
                    <p className="text-[14px] font-semibold text-gray-900 truncate">{visit.name || visit.notes || 'School visit'}</p>
                    <p className="text-[12.5px] text-gray-600">{[visit.date, visit.timeSlot || visit.time].filter(Boolean).join(' · ')}</p>
                  </div>
                  <StatusText status={visit.status} />
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <section>
        <SectionTitle note="Jump straight to the school list with your filters applied.">Quick search</SectionTitle>
        <form onSubmit={(e) => { e.preventDefault(); handleQuickSearch(); }} className="flex flex-col sm:flex-row gap-3 max-w-3xl">
          <Select value={quickState} onChange={(e) => setQuickState(e.target.value)} className="flex-1" aria-label="State">
            <option value="">Any state</option>
            {NIGERIAN_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
          </Select>
          <Select value={quickType} onChange={(e) => setQuickType(e.target.value)} className="flex-1" aria-label="School type">
            <option value="">Any type</option>
            {SCHOOL_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </Select>
          <button type="submit" className={btn}>Search</button>
        </form>
      </section>
    </div>
  );
}

// ─── Find Schools Tab ─────────────────────────────────────────────────────────
function FindSchoolsTab({
  searchQuery, setSearchQuery, filterState, setFilterState,
  filterType, setFilterType, filterCurriculum, setFilterCurriculum,
  schools, loading, fetched, isSaved, toggleSaveSchool,
  isSelectedForCompare, toggleCompare, selectedForCompare,
  handleCompareNavigate, fetchSchools,
}) {
  return (
    <div className="space-y-8">
      <form onSubmit={(e) => { e.preventDefault(); fetchSchools(); }} className="space-y-3 max-w-4xl">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" aria-hidden="true" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="School name"
            aria-label="Search schools by name"
            className={`${input} pl-9`}
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_1fr_auto] gap-3">
          {[
            { value: filterState, setter: setFilterState, name: 'state', options: NIGERIAN_STATES },
            { value: filterType, setter: setFilterType, name: 'type', options: SCHOOL_TYPES },
            { value: filterCurriculum, setter: setFilterCurriculum, name: 'curriculum', options: CURRICULA },
          ].map(({ value, setter, name, options }) => (
            <Select key={name} value={value} onChange={(e) => setter(e.target.value)} aria-label={`Filter by ${name}`}>
              <option value="">Any {name}</option>
              {options.map((o) => <option key={o} value={o}>{o}</option>)}
            </Select>
          ))}
          <button type="submit" className={btn}>Search</button>
        </div>
      </form>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : fetched && schools.length === 0 ? (
        <Empty title="No schools match those filters.">Try a nearby state or remove one of the filters.</Empty>
      ) : (
        <>
          {fetched && <p className="text-[13px] text-gray-600">{schools.length} {schools.length === 1 ? 'school' : 'schools'}</p>}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {schools.map((school) => (
              <FindSchoolCard
                key={school._id}
                school={school}
                isSaved={isSaved(school._id)}
                toggleSaveSchool={toggleSaveSchool}
                isCompareSelected={isSelectedForCompare(school._id)}
                toggleCompare={toggleCompare}
              />
            ))}
          </div>
        </>
      )}

      {selectedForCompare.length >= 2 && (
        <div className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-30">
          <button type="button" onClick={handleCompareNavigate} className={`${btn} shadow-xl`}>
            Compare {selectedForCompare.length} schools <ArrowRight size={15} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}

function FindSchoolCard({ school, isSaved, toggleSaveSchool, isCompareSelected, toggleCompare }) {
  const c = schoolCover(school, 480);
  return (
    <article className={`${box} flex flex-col ${isCompareSelected ? 'outline outline-2 outline-gray-900 -outline-offset-1' : ''}`}>
      <div className="relative h-40 bg-paper-deep overflow-hidden">
        <img src={c.src} alt={c.illustrative ? '' : school.name} className="w-full h-full object-cover" />
        {c.illustrative && <span className="absolute left-2 bottom-2 bg-black/60 text-white text-[11px] px-1.5 py-0.5">Illustrative photo</span>}
        <button
          type="button"
          onClick={() => toggleSaveSchool(school)}
          aria-pressed={isSaved}
          aria-label={isSaved ? `Remove ${school.name} from saved` : `Save ${school.name}`}
          className={`absolute top-2.5 right-2.5 w-9 h-9 flex items-center justify-center transition-colors ${isSaved ? 'bg-gray-900 text-yellow-400' : 'bg-white text-gray-700 hover:text-gray-900'}`}
        >
          <Heart size={16} fill={isSaved ? 'currentColor' : 'none'} aria-hidden="true" />
        </button>
      </div>
      <div className="p-4 flex flex-col gap-1.5 flex-1">
        <h3 className="text-[15px] font-semibold text-gray-900 leading-snug">{school.name}</h3>
        <p className="text-[13px] text-gray-600">{schoolMeta(school)}</p>
        <p className="text-[14px] text-gray-900 pt-2 mt-1 border-t border-gray-900/10">{formatFee(school.fees?.tuition)}</p>
        <div className="mt-auto pt-3">
          <button type="button" onClick={() => toggleCompare(school)} aria-pressed={isCompareSelected}
            className={isCompareSelected ? btnSm : btnSmOutline}>
            {isCompareSelected ? 'In your comparison' : 'Add to compare'}
          </button>
        </div>
      </div>
    </article>
  );
}

// ─── Saved Schools Tab ────────────────────────────────────────────────────────
function SavedSchoolsTab({ savedSchools, setSavedSchools, schoolNotes, setSchoolNotes, onNavigate, selectedForCompare, toggleCompare }) {
  return (
    <div className="space-y-6 max-w-3xl">
      <SectionTitle action={<button type="button" onClick={() => onNavigate('find')} className={btnSm}><Search size={14} aria-hidden="true" /> Find more</button>}>
        {savedSchools.length} saved
      </SectionTitle>

      {savedSchools.length === 0 ? (
        <Empty title="You haven’t saved any schools yet."
          action={<button type="button" onClick={() => onNavigate('find')} className={btn}>Find schools</button>}>
          Tap the heart on any school to keep it here. You can add private notes and compare up to three at once.
        </Empty>
      ) : (
        <ul className={box}>
          {savedSchools.map((school) => (
            <SavedSchoolRow
              key={school._id}
              school={school}
              note={schoolNotes[school._id] || ''}
              onNoteChange={(val) => setSchoolNotes((prev) => ({ ...prev, [school._id]: val }))}
              onRemove={() => setSavedSchools((prev) => prev.filter((s) => s._id !== school._id))}
              isCompareSelected={selectedForCompare.some((s) => s._id === school._id)}
              toggleCompare={toggleCompare}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

function SavedSchoolRow({ school, note, onNoteChange, onRemove, isCompareSelected, toggleCompare }) {
  const [showNote, setShowNote] = useState(false);

  return (
    <li className="px-5 py-4 border-b border-gray-900/10 last:border-0">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
        <div className="min-w-0">
          <h3 className="text-[15px] font-semibold text-gray-900">{school.name}</h3>
          <p className="text-[13px] text-gray-600">{schoolMeta(school)} · {formatFee(school.fees?.tuition)}</p>
        </div>
        <button type="button" onClick={() => toggleCompare(school)} aria-pressed={isCompareSelected}
          className={isCompareSelected ? btnSm : btnSmOutline}>
          {isCompareSelected ? 'In comparison' : 'Compare'}
        </button>
      </div>

      {note && !showNote && <p className="mt-2 text-[14px] text-gray-700 whitespace-pre-wrap">{note}</p>}
      {showNote && (
        <textarea
          value={note}
          onChange={(e) => onNoteChange(e.target.value)}
          placeholder="Fees you were quoted, what you liked, questions to ask…"
          rows={3}
          aria-label={`Your notes on ${school.name}`}
          className={`${input} mt-3 resize-none`}
        />
      )}

      <div className="mt-2 flex items-center gap-5">
        <button type="button" onClick={() => setShowNote((v) => !v)} className={link}>
          <Pencil size={12} aria-hidden="true" /> {showNote ? 'Done' : note ? 'Edit note' : 'Add a note'}
        </button>
        <button type="button" onClick={onRemove} className={linkDanger}>Remove</button>
      </div>
    </li>
  );
}

// ─── Compare Tab ──────────────────────────────────────────────────────────────
function CompareTab({ selectedForCompare, setSelectedForCompare, handleCompareNavigate, onNavigate }) {
  return (
    <div className="space-y-6 max-w-3xl">
      <SectionTitle note="Pick two or three schools from Find schools or your shortlist.">
        {selectedForCompare.length} of 3 chosen
      </SectionTitle>

      {selectedForCompare.length === 0 ? (
        <Empty title="No schools chosen yet."
          action={<button type="button" onClick={() => onNavigate('saved')} className={btnOutline}>Open my shortlist</button>}>
          Press “Add to compare” on a school and it will appear here.
        </Empty>
      ) : (
        <>
          <ol className={box}>
            {selectedForCompare.map((school, i) => (
              <li key={school._id} className="flex items-center gap-4 px-5 py-3.5 border-b border-gray-900/10 last:border-0">
                <span className="font-display text-[1.4rem] leading-none text-gray-500 w-5 tabular-nums" aria-hidden="true">{i + 1}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-[14px] font-semibold text-gray-900 truncate">{school.name}</p>
                  <p className="text-[12.5px] text-gray-600 truncate">{schoolMeta(school)}</p>
                </div>
                <button type="button" onClick={() => setSelectedForCompare((prev) => prev.filter((s) => s._id !== school._id))}
                  aria-label={`Take ${school.name} out of the comparison`}
                  className="w-9 h-9 flex items-center justify-center text-gray-500 hover:text-gray-900">
                  <X size={16} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ol>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <button type="button" onClick={handleCompareNavigate} disabled={selectedForCompare.length < 2} className={btn}>
              See them side by side <ArrowRight size={15} aria-hidden="true" />
            </button>
            {selectedForCompare.length < 3 && (
              <button type="button" onClick={() => onNavigate('find')} className={link}>
                {selectedForCompare.length < 2 ? 'Add one more school' : 'Add a third school'}
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}

// ─── Visits Tab ───────────────────────────────────────────────────────────────
const EMPTY_BOOKING_FORM = { schoolName: '', date: '', timeSlot: '', notes: '' };

function VisitsTab({ visits, loading, onCancel, user, onBookingCreated, savedSchools = [] }) {
  const [form, setForm] = useState(EMPTY_BOOKING_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [selectedSchoolId, setSelectedSchoolId] = useState(null);

  const handleSelectSavedSchool = (school) => {
    if (selectedSchoolId === school._id) {
      setSelectedSchoolId(null);
      setForm((p) => ({ ...p, schoolName: '' }));
    } else {
      setSelectedSchoolId(school._id);
      setForm((p) => ({ ...p, schoolName: school.name }));
    }
  };

  const handleBookVisit = async (e) => {
    e.preventDefault();
    if (!form.schoolName.trim()) { toast.error('Which school would you like to visit?'); return; }
    if (!form.date) { toast.error('Please choose a date.'); return; }
    if (!form.timeSlot) { toast.error('Please choose a time of day.'); return; }
    setSubmitting(true);
    try {
      await api.post('/bookings', {
        name: user?.name || '',
        email: user?.email || '',
        service: 'school-visit',
        date: form.date,
        timeSlot: form.timeSlot,
        notes: form.schoolName + (form.notes ? ` — ${form.notes}` : ''),
        ...(selectedSchoolId ? { schoolId: selectedSchoolId } : {}),
      });
      toast.success('Visit requested. We’ll confirm it by email.');
      setForm(EMPTY_BOOKING_FORM);
      setSelectedSchoolId(null);
      onBookingCreated();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'We couldn’t book that visit. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] gap-8 items-start max-w-6xl">
      <Panel title="Book a school visit">
        <form onSubmit={handleBookVisit} className="space-y-4">
          {savedSchools.length > 0 && (
            <fieldset>
              <legend className={label}>From your shortlist</legend>
              <div className="flex flex-wrap gap-2">
                {savedSchools.map((school) => (
                  <button
                    key={school._id}
                    type="button"
                    onClick={() => handleSelectSavedSchool(school)}
                    aria-pressed={selectedSchoolId === school._id}
                    className={selectedSchoolId === school._id ? btnSm : btnSmOutline}
                  >
                    <span className="max-w-[180px] truncate">{school.name}</span>
                  </button>
                ))}
              </div>
            </fieldset>
          )}
          <div>
            <label htmlFor="visit-school" className={label}>School</label>
            <input
              id="visit-school"
              type="text"
              value={form.schoolName}
              onChange={(e) => { setForm((p) => ({ ...p, schoolName: e.target.value })); setSelectedSchoolId(null); }}
              className={input}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="visit-date" className={label}>Date</label>
              <input
                id="visit-date"
                type="date"
                value={form.date}
                onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))}
                min={new Date().toISOString().split('T')[0]}
                className={input}
              />
            </div>
            <div>
              <label htmlFor="visit-time" className={label}>Time of day</label>
              <Select id="visit-time" value={form.timeSlot} onChange={(e) => setForm((p) => ({ ...p, timeSlot: e.target.value }))}>
                <option value="">Choose…</option>
                <option value="Morning">Morning</option>
                <option value="Afternoon">Afternoon</option>
                <option value="Evening">Evening</option>
              </Select>
            </div>
          </div>
          <div>
            <label htmlFor="visit-notes" className={label}>Anything the school should know <span className="font-normal text-gray-600">(optional)</span></label>
            <textarea
              id="visit-notes"
              value={form.notes}
              onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
              rows={3}
              className={`${input} resize-none`}
            />
          </div>
          <button type="submit" disabled={submitting} className={btn}>
            {submitting ? 'Booking…' : 'Request this visit'}
          </button>
        </form>
      </Panel>

      <section>
        <SectionTitle note={`${visits.filter((v) => v.status !== 'cancelled').length} active`}>Your visits</SectionTitle>
        {loading ? (
          <Loading>Loading your visits…</Loading>
        ) : visits.length === 0 ? (
          <Empty title="No visits yet.">Seeing a school in person is the best way to decide. Use the form to request your first visit.</Empty>
        ) : (
          <ul className={box}>
            {visits.map((visit) => (
              <li key={visit._id} className={`px-5 py-4 border-b border-gray-900/10 last:border-0 ${visit.status === 'cancelled' ? 'opacity-60' : ''}`}>
                <div className="flex items-start justify-between gap-3">
                  <p className="text-[14px] font-semibold text-gray-900">{visit.name || visit.notes || 'School visit'}</p>
                  <StatusText status={visit.status} />
                </div>
                <p className="mt-0.5 text-[13px] text-gray-600">{[visit.date, visit.timeSlot || visit.time].filter(Boolean).join(' · ')}</p>
                {visit.notes && visit.name && <p className="mt-1 text-[13px] text-gray-700 truncate">{visit.notes}</p>}
                {visit.status !== 'cancelled' && (
                  <button type="button" onClick={() => onCancel(visit._id)} className={`${linkDanger} mt-2`}>Cancel visit</button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

// ─── Parent Admissions Tab ────────────────────────────────────────────────────
const APP_STATUS_LABEL = { pending: 'Waiting for the school', under_review: 'Being reviewed', admitted: 'Admitted', rejected: 'Not successful' };

function ParentAdmissionsTab() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/admission/my')
      .then(({ data }) => setApplications(data.applications || []))
      .catch(() => toast.error('We couldn’t load your applications.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loading>Loading your applications…</Loading>;

  return (
    <div className="space-y-6 max-w-3xl">
      {applications.length === 0 ? (
        <Empty title="No applications yet.">When you apply for admission from a school’s page, you can follow its progress here.</Empty>
      ) : (
        <ul className={box}>
          {applications.map((app) => {
            const school = app.school;
            return (
              <li key={app._id} className="px-5 py-5 border-b border-gray-900/10 last:border-0">
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div className="min-w-0">
                    <p className="text-[16px] font-semibold text-gray-900 leading-tight">{app.childFirstName} {app.childLastName}</p>
                    <p className="mt-0.5 text-[13px] text-gray-600">
                      {[school && `${school.name}${school.state ? `, ${school.state}` : ''}`, app.className, app.session].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                  <StatusText status={app.status} label={APP_STATUS_LABEL[app.status]} />
                </div>
                {app.schoolNote && <Note from="From the school" className="mt-3">{app.schoolNote}</Note>}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[13px] text-gray-600">
                  <span>
                    Applied {new Date(app.createdAt).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })}
                    {app.amount ? ` · Form fee ₦${app.amount.toLocaleString()}` : ''}
                  </span>
                  {school?.slug && <a href={`/schools/${school.slug}`} className={link}>View school</a>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

// ─── My Children Tab ──────────────────────────────────────────────────────────
function ChildrenTab({
  children, showAddChild, setShowAddChild, childForm, setChildForm,
  editingChild, setEditingChild, handleSaveChild, handleEditChild, handleDeleteChild,
}) {
  const openNew = () => { setShowAddChild(true); setEditingChild(null); setChildForm({ name: '', age: '', grade: '', preferences: '' }); };
  return (
    <div className="space-y-6 max-w-3xl">
      {children.length > 0 && !showAddChild && (
        <SectionTitle action={<button type="button" onClick={openNew} className={btnSm}><Plus size={14} aria-hidden="true" /> Add a child</button>}>
          {children.length} {children.length === 1 ? 'child' : 'children'}
        </SectionTitle>
      )}

      {showAddChild && (
        <Panel title={editingChild !== null ? `Edit ${childForm.name || 'child'}` : 'Add a child'}>
          <form onSubmit={(e) => { e.preventDefault(); handleSaveChild(); }} className="space-y-4">
            <div>
              <label htmlFor="child-name" className={label}>Name</label>
              <input id="child-name" type="text" value={childForm.name}
                onChange={(e) => setChildForm((p) => ({ ...p, name: e.target.value }))} className={input} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="child-age" className={label}>Age</label>
                <input id="child-age" type="number" value={childForm.age} min={2} max={20}
                  onChange={(e) => setChildForm((p) => ({ ...p, age: e.target.value }))} className={input} />
              </div>
              <div>
                <label htmlFor="child-grade" className={label}>Current class</label>
                <input id="child-grade" type="text" value={childForm.grade} placeholder="e.g. JSS 1"
                  onChange={(e) => setChildForm((p) => ({ ...p, grade: e.target.value }))} className={input} />
              </div>
            </div>
            <div>
              <label htmlFor="child-prefs" className={label}>What you’re looking for</label>
              <textarea id="child-prefs" value={childForm.preferences} rows={3}
                placeholder="Boarding, strong in sciences, near Ikeja, under ₦800,000…"
                onChange={(e) => setChildForm((p) => ({ ...p, preferences: e.target.value }))} className={`${input} resize-none`} />
              <p className="mt-1 text-[12.5px] text-gray-600">Separate each wish with a comma.</p>
            </div>
            <div className="flex items-center gap-5">
              <button type="submit" className={btn}>{editingChild !== null ? 'Save changes' : 'Add child'}</button>
              <button type="button" onClick={() => { setShowAddChild(false); setEditingChild(null); }} className={link}>Cancel</button>
            </div>
          </form>
        </Panel>
      )}

      {children.length === 0 && !showAddChild ? (
        <Empty title="Tell us who you’re choosing for."
          action={<button type="button" onClick={() => setShowAddChild(true)} className={btn}><Plus size={15} aria-hidden="true" /> Add a child</button>}>
          Add each child’s age, class and what matters to you, so you can keep their needs in mind while you compare schools.
        </Empty>
      ) : children.length > 0 && (
        <ul className={box}>
          {children.map((child, idx) => {
            const prefs = (child.preferences || '').split(',').map((p) => p.trim()).filter(Boolean);
            return (
              <li key={idx} className="flex items-start gap-4 px-5 py-4 border-b border-gray-900/10 last:border-0">
                <div className="flex-1 min-w-0">
                  <p className="text-[15px] font-semibold text-gray-900">{child.name}</p>
                  <p className="text-[13px] text-gray-600">{[child.age && `${child.age} years old`, child.grade].filter(Boolean).join(' · ') || 'No details yet'}</p>
                  {prefs.length > 0 && (
                    <ul className="mt-2 flex flex-wrap gap-1.5">
                      {prefs.map((pref, i) => (
                        <li key={i} className="border border-gray-900/15 px-2 py-0.5 text-[12.5px] text-gray-700">{pref}</li>
                      ))}
                    </ul>
                  )}
                </div>
                <div className="flex items-center gap-4 shrink-0 pt-0.5">
                  <button type="button" onClick={() => handleEditChild(idx)} className={link}>Edit</button>
                  <button type="button" onClick={() => handleDeleteChild(idx)} className={linkDanger}>Remove</button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
