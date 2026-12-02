import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Star, Search, ChevronLeft, ChevronRight, ExternalLink } from 'lucide-react';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import AdminPage, { th, td, thead, tr } from '../../components/dashboard/AdminPage';
import { Empty, Loading, input, btnSmOutline, link, linkDanger, box } from '../../components/dashboard/ui';

function StarRow({ rating }) {
  return (
    <span className="inline-flex gap-px" role="img" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((s) => <Star key={s} size={12} aria-hidden="true" className={s <= rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300 fill-gray-300'} />)}
    </span>
  );
}

const fmtDate = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

export default function ManageReviews() {
  const [reviews, setReviews] = useState([]);
  const [total, setTotal]     = useState(0);
  const [page, setPage]       = useState(1);
  const [pages, setPages]     = useState(1);
  const [loading, setLoading] = useState(true);
  const [search, setSearch]   = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [sort, setSort]       = useState('newest');
  const [deleting, setDeleting] = useState(null);
  const [seeding, setSeeding]   = useState(false);

  const fetchReviews = useCallback(async (pg = 1, q = search, s = sort) => {
    setLoading(true);
    try {
      const params = { page: pg, limit: 15, sort: s };
      if (q) params.search = q;
      const { data } = await api.get('/reviews/admin', { params });
      setReviews(data.reviews);
      setTotal(data.total);
      setPage(data.page);
      setPages(data.pages);
    } catch {
      toast.error('We couldn’t load reviews.');
    } finally {
      setLoading(false);
    }
  }, [search, sort]);

  useEffect(() => {
    fetchReviews(1, search, sort);
  }, [sort]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSearch = (e) => {
    e.preventDefault();
    setSearch(searchInput);
    fetchReviews(1, searchInput, sort);
  };

  const handleSeed = async () => {
    if (!window.confirm('Add two or three sample reviews to every approved school? You can remove them later with “Remove sample reviews”.')) return;
    setSeeding(true);
    try {
      const { data } = await api.post('/reviews/seed-demo');
      toast.success(`Added ${data.created} sample reviews across ${data.schools} schools`);
      fetchReviews(1, search, sort);
    } catch (err) {
      toast.error(err.response?.data?.message || 'We couldn’t add sample reviews.');
    } finally {
      setSeeding(false);
    }
  };

  const handleDeleteDemo = async () => {
    if (!window.confirm('Remove every sample review? Real reviews from parents and students stay.')) return;
    setSeeding(true);
    try {
      const { data } = await api.delete('/reviews/seed-demo');
      toast.success(`Removed ${data.deleted} sample reviews`);
      fetchReviews(1, search, sort);
    } catch (err) {
      toast.error(err.response?.data?.message || 'We couldn’t remove the sample reviews.');
    } finally {
      setSeeding(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this review? This can’t be undone.')) return;
    setDeleting(id);
    try {
      await api.delete(`/reviews/${id}`);
      toast.success('Review deleted');
      fetchReviews(page, search, sort);
    } catch {
      toast.error('We couldn’t delete that review.');
    } finally {
      setDeleting(null);
    }
  };

  const who = (r) => (r.isAnonymous ? 'Anonymous' : (r.user?.name || r.authorName || '—'));

  return (
    <AdminPage
      title="Reviews"
      subtitle={`${total.toLocaleString()} school ${total === 1 ? 'review' : 'reviews'} from parents and students.`}
      actions={(
        <>
          <Link to="/reviews" target="_blank" className={link}>Public reviews page <ExternalLink size={13} aria-hidden="true" /></Link>
          <button type="button" onClick={handleSeed} disabled={seeding} className={btnSmOutline}>{seeding ? 'Working…' : 'Add sample reviews'}</button>
          <button type="button" onClick={handleDeleteDemo} disabled={seeding} className={linkDanger}>Remove sample reviews</button>
        </>
      )}
      toolbar={(
        <div className="flex flex-col sm:flex-row gap-3 max-w-2xl">
          <form onSubmit={handleSearch} className="flex-1 relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" aria-hidden="true" />
            <input type="search" placeholder="Search reviews" aria-label="Search reviews" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} className={`${input} pl-9`} />
          </form>
          <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort" className={`${input} sm:w-44`}>
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </select>
        </div>
      )}
    >
      {loading ? <Loading>Loading reviews…</Loading> : reviews.length === 0 ? (
        <Empty title="No reviews found." />
      ) : (
        <div className={`${box} overflow-x-auto`}>
          <table className="w-full min-w-200">
            <thead className={thead}>
              <tr>{['Review', 'School', 'By', 'Date', ''].map((h) => <th key={h} className={th}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {reviews.map((r) => (
                <tr key={r._id} className={tr}>
                  <td className={`${td} max-w-md`}>
                    <span className="flex items-center gap-2"><StarRow rating={r.rating} /><span className="text-[12.5px] text-gray-600">{r.category}</span></span>
                    {r.title && <p className="mt-1 font-semibold text-gray-900">{r.title}</p>}
                    <p className="text-[13.5px] text-gray-700 line-clamp-2">{r.text}</p>
                  </td>
                  <td className={td}>
                    {r.school ? (
                      <Link to={`/schools/${r.school.slug || r.school._id}`} target="_blank" className="font-semibold text-gray-900 hover:underline underline-offset-4">
                        {r.school.name}
                      </Link>
                    ) : '—'}
                    {r.school?.state && <p className="text-[13px] text-gray-600">{r.school.state}</p>}
                  </td>
                  <td className={td}>
                    {who(r)}
                    <p className="text-[12.5px] text-gray-600">{r.user?.email || (r.authorName ? 'Sample review' : '')}</p>
                  </td>
                  <td className={`${td} whitespace-nowrap`}>{fmtDate(r.createdAt)}</td>
                  <td className={`${td} text-right`}>
                    <button type="button" onClick={() => handleDelete(r._id)} disabled={deleting === r._id} className={linkDanger}>
                      {deleting === r._id ? 'Deleting…' : 'Delete'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pages > 1 && (
        <nav aria-label="Review pages" className="mt-5 flex items-center gap-3">
          <button type="button" disabled={page === 1} onClick={() => fetchReviews(page - 1)} aria-label="Previous page"
            className="w-10 h-10 flex items-center justify-center border border-gray-900/20 bg-white disabled:opacity-40 hover:border-gray-900"><ChevronLeft size={15} aria-hidden="true" /></button>
          <span className="text-[14px] text-gray-700">Page {page} of {pages}</span>
          <button type="button" disabled={page === pages} onClick={() => fetchReviews(page + 1)} aria-label="Next page"
            className="w-10 h-10 flex items-center justify-center border border-gray-900/20 bg-white disabled:opacity-40 hover:border-gray-900"><ChevronRight size={15} aria-hidden="true" /></button>
        </nav>
      )}
    </AdminPage>
  );
}
