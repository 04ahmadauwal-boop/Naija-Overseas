import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, ExternalLink } from 'lucide-react';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import AdminPage from '../../components/dashboard/AdminPage';
import { Panel, Empty, Loading, Status, Modal, input, label, btn, link, linkDanger, box } from '../../components/dashboard/ui';

const CATEGORIES = ['Parent Review', 'Principal Interview', 'School Review', 'Study Abroad', 'General'];

const EMPTY_FORM = { title: '', school: '', category: 'General', videoUrl: '', thumbnail: '', duration: '', description: '', isPublished: true };

function getYoutubeThumbnail(url) {
  try {
    let id = null;
    if (url.includes('youtu.be/')) id = url.split('youtu.be/')[1]?.split('?')[0];
    else if (url.includes('youtube.com/embed/')) id = url.split('youtube.com/embed/')[1]?.split('?')[0];
    else if (url.includes('youtube.com/watch')) id = new URL(url).searchParams.get('v');
    if (id) return `https://img.youtube.com/vi/${id}/hqdefault.jpg`;
  } catch { /* invalid URL */ }
  return null;
}

export default function ManageVideos() {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState(null);

  const fetchVideos = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/videos/admin/all');
      setVideos(data.videos);
    } catch {
      toast.error('We couldn’t load videos.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchVideos(); }, []);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.videoUrl.trim()) {
      toast.error('Add a title and the video link.');
      return;
    }
    setSaving(true);
    try {
      await api.post('/videos', form);
      toast.success(form.isPublished ? 'Video added and live' : 'Video saved as a draft');
      setForm(EMPTY_FORM);
      setShowForm(false);
      fetchVideos();
    } catch (err) {
      toast.error(err.response?.data?.message || 'We couldn’t add that video.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/videos/${id}`);
      toast.success('Video deleted');
      setVideos((prev) => prev.filter((v) => v._id !== id));
      setDeleteId(null);
    } catch {
      toast.error('We couldn’t delete that video.');
    }
  };

  const togglePublish = async (video) => {
    try {
      await api.put(`/videos/${video._id}`, { isPublished: !video.isPublished });
      setVideos((prev) => prev.map((v) => v._id === video._id ? { ...v, isPublished: !v.isPublished } : v));
      toast.success(video.isPublished ? 'Hidden from the site' : 'Live on the site');
    } catch {
      toast.error('That didn’t work. Please try again.');
    }
  };

  const autoThumb = getYoutubeThumbnail(form.videoUrl);
  const live = videos.filter((v) => v.isPublished).length;

  return (
    <AdminPage
      title="Videos"
      subtitle={`${videos.length} videos, ${live} live on the Videos page.`}
      actions={(
        <>
          <Link to="/videos" target="_blank" className={link}>Videos page <ExternalLink size={13} aria-hidden="true" /></Link>
          {!showForm && <button type="button" onClick={() => setShowForm(true)} className={btn}><Plus size={15} aria-hidden="true" /> Add a video</button>}
        </>
      )}
    >
      <div className="space-y-8 max-w-5xl">
        {showForm && (
          <Panel title="Add a video" action={<button type="button" onClick={() => { setShowForm(false); setForm(EMPTY_FORM); }} className={link}>Cancel</button>}>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div><label htmlFor="v-title" className={label}>Title</label><input id="v-title" type="text" value={form.title} onChange={set('title')} placeholder="A parent on Corona School, Lagos" className={input} required /></div>
                <div><label htmlFor="v-school" className={label}>School <span className="font-normal text-gray-600">optional</span></label><input id="v-school" type="text" value={form.school} onChange={set('school')} className={input} /></div>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="v-url" className={label}>Video link</label>
                  <input id="v-url" type="url" value={form.videoUrl} onChange={set('videoUrl')} placeholder="https://www.youtube.com/watch?v=…" className={input} required />
                  {autoThumb && <p className="mt-1 text-[12.5px] text-gray-700">We’ll use the YouTube thumbnail.</p>}
                </div>
                <div>
                  <label htmlFor="v-cat" className={label}>Kind of video</label>
                  <select id="v-cat" value={form.category} onChange={set('category')} className={input}>
                    {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div><label htmlFor="v-dur" className={label}>Length <span className="font-normal text-gray-600">e.g. 6:42</span></label><input id="v-dur" type="text" value={form.duration} onChange={set('duration')} className={input} /></div>
                <div><label htmlFor="v-thumb" className={label}>Thumbnail link <span className="font-normal text-gray-600">optional</span></label><input id="v-thumb" type="url" value={form.thumbnail} onChange={set('thumbnail')} placeholder="Leave empty for YouTube’s" className={input} /></div>
              </div>
              <div><label htmlFor="v-desc" className={label}>Description <span className="font-normal text-gray-600">optional</span></label><textarea id="v-desc" value={form.description} onChange={set('description')} rows={2} className={`${input} resize-none`} /></div>
              <label className="flex items-center gap-2 text-[14px] text-gray-800">
                <input type="checkbox" checked={form.isPublished} onChange={(e) => setForm({ ...form, isPublished: e.target.checked })} className="w-4 h-4 accent-gray-900" />
                Put it live straight away
              </label>
              <button type="submit" disabled={saving} className={btn}>{saving ? 'Saving…' : 'Add video'}</button>
            </form>
          </Panel>
        )}

        {loading ? <Loading>Loading videos…</Loading> : videos.length === 0 ? (
          <Empty title="No videos yet.">Parent stories and principal interviews do a lot to build trust.</Empty>
        ) : (
          <ul className={box}>
            {videos.map((video) => {
              const thumb = video.thumbnail || getYoutubeThumbnail(video.videoUrl);
              return (
                <li key={video._id} className="flex items-center gap-4 px-4 py-3 border-b border-gray-900/10 last:border-0">
                  <div className="w-28 sm:w-36 aspect-video bg-gray-950 overflow-hidden shrink-0">
                    {thumb && <img src={thumb} alt="" className="w-full h-full object-cover" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[15px] font-semibold text-gray-900 truncate">{video.title}</p>
                    <p className="text-[13px] text-gray-600 truncate">{[video.category, video.school, video.duration].filter(Boolean).join(' · ')}</p>
                    <Status tone={video.isPublished ? 'success' : 'neutral'} className="mt-1">{video.isPublished ? 'Live' : 'Draft'}</Status>
                  </div>
                  <div className="flex flex-col sm:flex-row items-end sm:items-center gap-2 sm:gap-4 shrink-0">
                    <button type="button" onClick={() => togglePublish(video)} className={link}>{video.isPublished ? 'Hide' : 'Put live'}</button>
                    <button type="button" onClick={() => setDeleteId(video._id)} className={linkDanger}>Delete</button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {deleteId && (
        <Modal title="Delete this video?" onClose={() => setDeleteId(null)} width="max-w-sm">
          <p className="text-[14px] text-gray-800">It will disappear from the site. This can’t be undone.</p>
          <div className="mt-5 flex items-center gap-5">
            <button type="button" onClick={() => handleDelete(deleteId)} className="inline-flex items-center min-h-9 px-4 rounded-full bg-red-700 text-white text-[13px] font-semibold hover:bg-red-800 transition-colors">Delete video</button>
            <button type="button" onClick={() => setDeleteId(null)} className={link}>Keep it</button>
          </div>
        </Modal>
      )}
    </AdminPage>
  );
}
