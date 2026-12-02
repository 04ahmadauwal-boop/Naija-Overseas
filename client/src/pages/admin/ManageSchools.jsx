import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { Star, ExternalLink } from 'lucide-react';
import AdminPage, { th, td, thead, tr } from '../../components/dashboard/AdminPage';
import { FilterTabs, Empty, Loading, StatusText, btnSm, link, linkDanger, box } from '../../components/dashboard/ui';

const STATUS_TABS = [
  ['pending', 'Waiting for review'],
  ['approved', 'Live'],
  ['rejected', 'Rejected'],
  ['', 'All'],
];
const SCHOOL_LABEL = { pending: 'Waiting', approved: 'Live', rejected: 'Rejected' };
const CLAIM_LABEL = { pending: 'Waiting', approved: 'Approved', rejected: 'Rejected' };
const fmtDate = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const place = (s) => [s?.city, s?.state].filter(Boolean).join(', ');

function DataChanges({ updatedData }) {
  const skip = ['ownerName', 'ownerEmail', 'ownerPhone'];
  const entries = Object.entries(updatedData || {}).filter(([k]) => !skip.includes(k));
  if (entries.length === 0) return <p className="text-[13px] text-gray-600">No changes to the listing were suggested.</p>;
  return (
    <dl className="text-[13px]">
      {entries.map(([k, v]) => (
        <div key={k} className="grid grid-cols-[8rem_minmax(0,1fr)] gap-3 py-1.5 border-b border-gray-900/10 last:border-0">
          <dt className="text-gray-600 capitalize">{k.replace(/([A-Z])/g, ' $1').trim()}</dt>
          <dd className="text-gray-900 break-words">{typeof v === 'object' ? JSON.stringify(v) : String(v)}</dd>
        </div>
      ))}
    </dl>
  );
}

function ClaimsView() {
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [claimFilter, setClaimFilter] = useState('pending');
  const [expanded, setExpanded] = useState({});

  const fetchClaims = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/schools/admin/claims', { params: { status: claimFilter || undefined } });
      setClaims(data.claims);
    } catch { toast.error('We couldn’t load claims.'); }
    finally { setLoading(false); }
  }, [claimFilter]);

  // Only refetch when the filter changes (previously this ran after every render).
  useEffect(() => { fetchClaims(); }, [fetchClaims]);

  const handleClaim = async (claimId, action) => {
    try {
      await api.patch(`/schools/admin/claims/${claimId}`, { action });
      toast.success(action === 'approved' ? 'Claim approved. The listing is theirs now.' : 'Claim rejected');
      fetchClaims();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'That didn’t work. Please try again.');
    }
  };

  return (
    <div className="space-y-5">
      <p className="text-[14px] text-gray-700 max-w-[65ch]">Owners asking to take over a listing that’s already on the site, often with corrections.</p>
      <FilterTabs value={claimFilter} onChange={setClaimFilter} label="Filter claims" options={STATUS_TABS.map(([v, l]) => [v, v === 'approved' ? 'Approved' : l])} />
      {loading ? <Loading>Loading claims…</Loading> : claims.length === 0 ? (
        <Empty title="No claims here." />
      ) : (
        <ul className={box}>
          {claims.map((claim) => (
            <li key={claim._id} className="px-5 py-4 border-b border-gray-900/10 last:border-0">
              <div className="grid md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-x-6 gap-y-2">
                <div className="min-w-0">
                  <p className="text-[15px] font-semibold text-gray-900">{claim.school?.name || 'Unknown school'}</p>
                  <p className="text-[13px] text-gray-600">{place(claim.school)}</p>
                  {claim.school?.slug && <Link to={`/schools/${claim.school.slug}`} target="_blank" className={`${link} text-[13px]`}>Listing <ExternalLink size={12} aria-hidden="true" /></Link>}
                </div>
                <div className="min-w-0 text-[13px]">
                  <p className="font-semibold text-gray-900">{claim.claimantName || '—'}</p>
                  <p className="text-gray-600 truncate">{[claim.claimantEmail, claim.claimantPhone].filter(Boolean).join(' · ')}</p>
                  <p className="text-gray-600">Sent {fmtDate(claim.createdAt)}</p>
                </div>
                <div className="flex flex-col md:items-end gap-2">
                  <StatusText status={claim.status} label={CLAIM_LABEL[claim.status]} />
                  {claim.status === 'pending' && (
                    <span className="flex items-center gap-4">
                      <button type="button" onClick={() => handleClaim(claim._id, 'approved')} className={btnSm}>Approve</button>
                      <button type="button" onClick={() => handleClaim(claim._id, 'rejected')} className={linkDanger}>Reject</button>
                    </span>
                  )}
                </div>
              </div>
              {claim.adminNote && <p className="mt-2 text-[13px] text-gray-700"><span className="font-semibold">Note:</span> {claim.adminNote}</p>}
              <button type="button" onClick={() => setExpanded((p) => ({ ...p, [claim._id]: !p[claim._id] }))} aria-expanded={!!expanded[claim._id]} className={`${link} mt-2 text-[13px]`}>
                {expanded[claim._id] ? 'Hide suggested changes' : 'Suggested changes'}
              </button>
              {expanded[claim._id] && <div className="mt-2 max-w-2xl"><DataChanges updatedData={claim.updatedData} /></div>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function ManageSchools() {
  const [schools,       setSchools]       = useState([]);
  const [loading,       setLoading]       = useState(true);
  const [filter,        setFilter]        = useState('pending');
  const [viewMode,      setViewMode]      = useState('schools');
  const [featuredCount, setFeaturedCount] = useState(0);

  const fetchSchools = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/schools/admin/all', { params: { status: filter || undefined } });
      setSchools(data.schools);
      setFeaturedCount((data.schools || []).filter((s) => s.isFeatured).length);
    } catch { toast.error('We couldn’t load schools.'); }
    finally { setLoading(false); }
  }, [filter]);

  // Only refetch when the view or filter changes (previously this ran after every render).
  useEffect(() => {
    if (viewMode === 'schools') fetchSchools();
  }, [viewMode, fetchSchools]);

  const approve = async (id, status) => {
    try {
      await api.patch(`/schools/${id}/approve`, { status });
      toast.success(status === 'approved' ? 'Approved. It’s live now.' : 'Rejected');
      fetchSchools();
    } catch { toast.error('That didn’t work. Please try again.'); }
  };

  const toggleFeature = async (id) => {
    try {
      const { data } = await api.patch(`/schools/${id}/feature`);
      setFeaturedCount(data.featuredCount ?? featuredCount);
      toast.success(data.school.isFeatured ? 'Added to Popular schools on the home page' : 'Removed from Popular schools');
      fetchSchools();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'That didn’t work. Please try again.');
    }
  };

  const deleteSchool = async (id) => {
    if (!confirm('Delete this school listing for good?')) return;
    try {
      await api.delete(`/schools/${id}`);
      toast.success('Listing deleted');
      fetchSchools();
    } catch { toast.error('We couldn’t delete that listing.'); }
  };

  const actions = (school) => (
    <span className="flex flex-wrap items-center gap-x-4 gap-y-2">
      {school.status !== 'approved' && <button type="button" onClick={() => approve(school._id, 'approved')} className={btnSm}>Approve</button>}
      {school.status === 'pending' && <button type="button" onClick={() => approve(school._id, 'rejected')} className={linkDanger}>Reject</button>}
      {school.status === 'approved' && (
        <button type="button" onClick={() => toggleFeature(school._id)} aria-pressed={!!school.isFeatured}
          disabled={!school.isFeatured && featuredCount >= 4}
          title={!school.isFeatured && featuredCount >= 4 ? 'Popular schools is full (4 of 4)' : undefined}
          className={`${link} disabled:opacity-40 disabled:no-underline`}>
          <Star size={13} fill={school.isFeatured ? 'currentColor' : 'none'} className={school.isFeatured ? 'text-yellow-500' : ''} aria-hidden="true" />
          {school.isFeatured ? 'Unfeature' : 'Feature'}
        </button>
      )}
      <Link to={`/schools/${school.slug || school._id}`} target="_blank" className={link}>View</Link>
      <button type="button" onClick={() => deleteSchool(school._id)} className={linkDanger}>Delete</button>
    </span>
  );

  return (
    <AdminPage
      title="Schools"
      subtitle={`Approve new listings and choose the four Popular schools on the home page (${featuredCount} of 4 chosen).`}
      toolbar={(
        <>
          <FilterTabs value={viewMode} onChange={setViewMode} label="View" options={[['schools', 'Listings'], ['claims', 'Ownership claims']]} />
          {viewMode === 'schools' && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px]">
              <span className="text-gray-600">Show:</span>
              {STATUS_TABS.map(([v, l]) => (
                <button key={l} type="button" onClick={() => setFilter(v)} aria-pressed={filter === v}
                  className={filter === v ? 'font-semibold text-gray-900 underline underline-offset-4 decoration-2' : 'text-gray-700 hover:text-gray-900'}>
                  {l}
                </button>
              ))}
            </div>
          )}
        </>
      )}
    >
      {viewMode === 'claims' ? <ClaimsView /> : loading ? <Loading>Loading schools…</Loading> : schools.length === 0 ? (
        <Empty title={filter === 'pending' ? 'Nothing waiting for review.' : 'No schools here.'} />
      ) : (
        <>
          <ul className={`md:hidden ${box}`}>
            {schools.map((school) => (
              <li key={school._id} className="px-4 py-4 border-b border-gray-900/10 last:border-0">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[15px] font-semibold text-gray-900">{school.name}{school.isFeatured && <Star size={12} className="inline ml-1.5 text-yellow-500 fill-yellow-500" aria-label="Featured" />}</p>
                    <p className="text-[13px] text-gray-600">{[place(school), school.type].filter(Boolean).join(' · ')}</p>
                    {school.owner?.email && <p className="text-[13px] text-gray-600 truncate">{school.owner.email}</p>}
                  </div>
                  <StatusText status={school.status} label={SCHOOL_LABEL[school.status]} />
                </div>
                <div className="mt-3">{actions(school)}</div>
              </li>
            ))}
          </ul>

          <div className={`hidden md:block ${box} overflow-x-auto`}>
            <table className="w-full min-w-200">
              <thead className={thead}>
                <tr>{['School', 'Owner', 'Status', ''].map((h) => <th key={h} className={th}>{h}</th>)}</tr>
              </thead>
              <tbody>
                {schools.map((school) => (
                  <tr key={school._id} className={tr}>
                    <td className={td}>
                      <p className="font-semibold text-gray-900">{school.name}{school.isFeatured && <Star size={12} className="inline ml-1.5 text-yellow-500 fill-yellow-500" aria-label="Featured" />}</p>
                      <p className="text-[13px] text-gray-600 capitalize">{[place(school), school.type].filter(Boolean).join(' · ')}</p>
                    </td>
                    <td className={td}>{school.owner?.email || '—'}</td>
                    <td className={td}><StatusText status={school.status} label={SCHOOL_LABEL[school.status]} /></td>
                    <td className={td}>{actions(school)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </AdminPage>
  );
}
