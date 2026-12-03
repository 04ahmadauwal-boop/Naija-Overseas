import { useState, useEffect, useRef } from 'react';
import { Search, X, Play, Filter } from 'lucide-react';
import api from '../utils/api';
import Pagination from '../components/Pagination';
import VideoTile from '../components/VideoTile';
import toast from 'react-hot-toast';

const CATEGORIES = ['All', 'Parent Review', 'Principal Interview', 'School Review', 'Study Abroad', 'General'];

const BADGE_COLOR = {
  'Parent Review':       'bg-green-600 text-white',
  'Principal Interview': 'bg-emerald-800 text-white',
  'School Review':       'bg-green-200 text-green-900',
  'Study Abroad':        'bg-blue-600 text-white',
  'General':             'bg-gray-600 text-white',
};

function VideoModal({ video, onClose }) {
  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" onClick={onClose}>
      <div className="w-full max-w-3xl bg-gray-950 rounded-2xl overflow-hidden shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <VideoTile url={video.videoUrl} thumbnail={video.thumbnail} title={video.title} playing />
        <div className="p-4 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-sm ${BADGE_COLOR[video.category] || 'bg-gray-600 text-white'}`}>
              {video.category}
            </span>
            <h3 className="font-bold text-white text-sm sm:text-base mt-2 leading-snug">{video.title}</h3>
            {video.school && <p className="text-gray-400 text-xs mt-1">{video.school}</p>}
            {video.description && <p className="text-gray-500 text-xs mt-2 leading-relaxed">{video.description}</p>}
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-white transition shrink-0 mt-1">
            <X size={20} />
          </button>
        </div>
      </div>
    </div>
  );
}

function VideoCard({ video, onClick }) {
  return (
    <div className="group bg-white rounded-2xl border border-gray-100 hover:border-gray-900 transition-colors duration-200 overflow-hidden">
      {/* Thumbnail — hover for a muted preview, click to play with sound */}
      <VideoTile
        url={video.videoUrl}
        thumbnail={video.thumbnail}
        title={video.title}
        duration={video.duration}
        onPlay={() => onClick(video)}
        playSize="sm"
      />

      {/* Info */}
      <div className="p-4 max-md:p-2 cursor-pointer" onClick={() => onClick(video)}>
        <h3 className="font-bold text-gray-900 text-sm leading-snug line-clamp-2 group-hover:text-green-700 transition mb-1.5 max-md:mb-0.5 max-md:leading-[1.3]">
          {video.title}
        </h3>
        {video.school && (
          <p className="text-xs text-gray-400 truncate">{video.school}</p>
        )}
        <div className="mt-3 max-md:mt-1 flex items-center justify-between">
          <span className="text-xs text-gray-300 max-md:text-gray-500">{new Date(video.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
          <span className="ph-hide flex items-center gap-1 text-xs font-semibold text-green-700 bg-green-50 px-2.5 py-1 rounded-sm group-hover:bg-green-100 transition">
            <Play size={10} fill="currentColor" /> Watch Now
          </span>
        </div>
      </div>
    </div>
  );
}

export default function Videos() {
  const [videos, setVideos] = useState([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [activeVideo, setActiveVideo] = useState(null);
  const searchRef = useRef(null);

  const fetchVideos = async (page = 1, q = search, cat = activeCategory) => {
    setLoading(true);
    try {
      const params = { page, limit: 12 };
      if (q) params.search = q;
      if (cat !== 'All') params.category = cat;
      const { data } = await api.get('/videos', { params });
      setVideos(data.videos);
      setTotal(data.total);
      setPages(data.pages);
      setCurrentPage(page);
    } catch {
      toast.error('Failed to load videos');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchVideos(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSearch = (e) => {
    e.preventDefault();
    fetchVideos(1, search, activeCategory);
  };

  const handleCategory = (cat) => {
    setActiveCategory(cat);
    fetchVideos(1, search, cat);
  };

  return (
    <div className="min-h-screen bg-white">

      {/* ── HEADER ───────────────────────────────────────── */}
      <div className="border-b border-gray-100 bg-white sticky top-0 z-30 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-4 flex flex-col sm:flex-row sm:items-center gap-3">
          <div>
            <h1 className="font-medium text-gray-900 text-lg sm:text-xl">
              Education Naija &amp; Overseas <span className="italic font-normal">Videos</span>
            </h1>
          </div>

          {/* Search */}
          <form onSubmit={handleSearch} className="flex-1 flex items-center gap-2 sm:max-w-md sm:mx-auto">
            <div className="flex-1 flex items-center border border-gray-200 rounded-full overflow-hidden bg-gray-50 hover:border-green-400 focus-within:border-green-500 focus-within:ring-2 focus-within:ring-green-100 transition">
              <Search size={15} className="text-gray-400 ml-4 shrink-0" />
              <input
                ref={searchRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search By School Name..."
                className="flex-1 px-3 py-2.5 bg-transparent text-sm text-gray-700 placeholder-gray-400 border-0 focus:outline-none"
              />
              {search && (
                <button type="button" onClick={() => { setSearch(''); fetchVideos(1, '', activeCategory); }} className="mr-2 text-gray-400 hover:text-gray-600">
                  <X size={14} />
                </button>
              )}
            </div>
            <button type="submit" className="w-9 h-9 flex items-center justify-center rounded-full bg-green-600 hover:bg-green-500 text-white shrink-0 transition shadow-sm">
              <Search size={15} />
            </button>
          </form>

          {/* Filter pill */}
          <div className="flex items-center gap-2 shrink-0">
            <Filter size={14} className="text-gray-400" />
            <span className="text-sm text-gray-500 font-medium hidden sm:inline">Filter</span>
          </div>
        </div>

        {/* Category tabs */}
        <div className="max-w-7xl mx-auto px-4 pb-3 flex gap-2 overflow-x-auto scrollbar-hide">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => handleCategory(cat)}
              className={`shrink-0 px-4 py-1.5 rounded-sm text-xs font-semibold border transition ${
                activeCategory === cat
                  ? 'bg-green-600 border-green-600 text-white shadow-sm'
                  : 'border-gray-200 text-gray-600 bg-white hover:border-green-400 hover:text-green-700'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* ── GRID ─────────────────────────────────────────── */}
      <div className="max-w-7xl mx-auto px-4 py-8 max-md:py-4">
        {loading ? (
          <div className="ph-grid2 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="bg-gray-100 rounded-2xl h-64 max-md:h-40 animate-pulse" />
            ))}
          </div>
        ) : videos.length === 0 ? (
          <div className="text-center py-24 text-gray-400">
            <Play size={44} className="mx-auto mb-4 opacity-30" />
            <p className="font-semibold text-gray-600 text-lg">No videos found</p>
            <p className="text-sm mt-1">Try a different search or category.</p>
          </div>
        ) : (
          <>
            <p className="text-gray-400 max-md:text-gray-600 text-sm mb-6">
              Showing <span className="font-semibold text-gray-700">{videos.length}</span> of <span className="font-semibold text-gray-700">{total}</span> videos
            </p>
            <div className="ph-grid2 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {videos.map((v) => (
                <VideoCard key={v._id} video={v} onClick={setActiveVideo} />
              ))}
            </div>

            {/* Pagination */}
            <Pagination page={currentPage} pages={pages} onPage={fetchVideos} />
          </>
        )}
      </div>

      {/* ── VIDEO MODAL ──────────────────────────────────── */}
      {activeVideo && <VideoModal video={activeVideo} onClose={() => setActiveVideo(null)} />}
    </div>
  );
}
