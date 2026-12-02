import { useState, useEffect, useRef } from 'react';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { Plus, Search, Star, ChevronDown } from 'lucide-react';
import AdminPage, { th, td, thead, tr } from '../../components/dashboard/AdminPage';
import { Panel, Empty, Loading, Status, Toggle, Modal, FilterTabs, input, label, btn, btnSmOutline, link, linkDanger, box, eyebrow } from '../../components/dashboard/ui';

const CATEGORIES = ['Study Tips', 'School Reviews', 'Study Abroad', 'Visa Guides', 'News'];

const BLANK = {
  title: '', excerpt: '', content: '', category: 'News',
  coverImage: '', tags: '', isPublished: false,
  metaDescription: '', metaKeywords: '',
};

const wordCount = (text) => text.replace(/<[^>]*>/g, '').split(/\s+/).filter(Boolean).length;
const calcReadTime = (text) => Math.max(1, Math.ceil(wordCount(text) / 200));
const fmtDate = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

const FORMAT_BUTTONS = [
  ['Bold', '<strong>$</strong>'],
  ['Italic', '<em>$</em>'],
  ['Heading', '<h2>$</h2>'],
  ['Subheading', '<h3>$</h3>'],
  ['Bullets', '<ul>\n  <li>$</li>\n</ul>'],
  ['Numbered', '<ol>\n  <li>$</li>\n</ol>'],
  ['Quote', '<blockquote>$</blockquote>'],
];

export default function ManageBlog() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(BLANK);
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [view, setView] = useState('write');
  const [seoOpen, setSeoOpen] = useState(false);
  const [showSchoolPicker, setShowSchoolPicker] = useState(false);
  const [schoolSearch, setSchoolSearch] = useState('');
  const [schoolResults, setSchoolResults] = useState([]);
  const [schoolSearching, setSchoolSearching] = useState(false);
  const fileRef = useRef();

  const fetchPosts = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/blog/admin/all');
      setPosts(data.posts);
    } catch { toast.error('We couldn’t load posts.'); }
    finally { setLoading(false); }
  };

  const toggleFeatured = async (post) => {
    try {
      await api.post(`/blog/${post._id}/feature`);
      toast.success(post.isFeatured ? 'No longer featured' : `“${post.title}” is now featured on the home page`);
      fetchPosts();
    } catch { toast.error('That didn’t work. Please try again.'); }
  };

  useEffect(() => { fetchPosts(); }, []);

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) { toast.error('That image is over 10 MB.'); return; }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const { data } = await api.post('/blog/upload-image', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setForm((f) => ({ ...f, coverImage: data.url }));
      toast.success('Image uploaded');
    } catch {
      toast.error('That upload didn’t work.');
    } finally {
      setUploading(false);
    }
  };

  const closeForm = () => { setShowForm(false); setEditing(null); setForm(BLANK); setView('write'); };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      ...form,
      tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean),
      metaKeywords: form.metaKeywords.split(',').map((t) => t.trim()).filter(Boolean),
    };
    try {
      if (editing) await api.put(`/blog/${editing}`, payload);
      else await api.post('/blog', payload);
      toast.success(form.isPublished ? (editing ? 'Changes are live' : 'Published') : 'Saved as a draft');
      closeForm();
      fetchPosts();
    } catch (err) { toast.error(err.response?.data?.message || 'We couldn’t save the post.'); }
    finally { setSaving(false); }
  };

  const deletePost = async (id) => {
    if (!confirm('Delete this post for good?')) return;
    try { await api.delete(`/blog/${id}`); toast.success('Post deleted'); fetchPosts(); }
    catch { toast.error('We couldn’t delete that post.'); }
  };

  const editPost = (post) => {
    setForm({
      ...post,
      tags: post.tags?.join(', ') || '',
      metaKeywords: post.metaKeywords?.join(', ') || '',
      metaDescription: post.metaDescription || '',
    });
    setEditing(post._id);
    setShowForm(true);
    setView('write');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const searchSchools = async (q) => {
    setSchoolSearch(q);
    if (!q.trim()) { setSchoolResults([]); return; }
    setSchoolSearching(true);
    try {
      const { data } = await api.get(`/schools?search=${encodeURIComponent(q)}&limit=8`);
      setSchoolResults(data.schools || []);
    } catch { setSchoolResults([]); }
    finally { setSchoolSearching(false); }
  };

  const insertSchool = (school) => {
    const ta = document.getElementById('blog-content');
    const start = ta?.selectionStart ?? form.content.length;
    const num = (form.content.match(/class="school-embed"/g) || []).length + 1;
    const img = school.images?.[0] || '';
    const rawDesc = school.description || '';
    const desc = rawDesc.length > 220 ? `${rawDesc.slice(0, 220)}…` : rawDesc;
    const tags = [school.type, school.curriculum, school.state].filter(Boolean).map((t) => `<span>${t}</span>`).join('');
    const lines = [
      '\n<div class="school-embed">',
      img ? `  <img src="${img}" alt="${school.name}" class="school-embed-img"/>` : null,
      '  <div class="school-embed-body">',
      `    <h3 class="school-embed-title"><span class="school-embed-num">${num}</span> ${school.name}</h3>`,
      tags ? `    <div class="school-embed-tags">${tags}</div>` : null,
      desc ? `    <p class="school-embed-desc">${desc}</p>` : null,
      '    <div class="school-embed-actions">',
      `      <a href="/schools/${school.slug}">View School →</a>`,
      `      <a href="/schools/${school.slug}#reviews">View Reviews</a>`,
      `      <a href="/schools/${school.slug}#admission">Get Admission</a>`,
      '    </div>',
      '  </div>',
      '</div>\n',
    ].filter((l) => l !== null);
    const newContent = form.content.slice(0, start) + lines.join('\n') + form.content.slice(start);
    setForm((f) => ({ ...f, content: newContent }));
    setShowSchoolPicker(false);
    setSchoolSearch('');
    setSchoolResults([]);
    setTimeout(() => { ta?.focus(); }, 10);
  };

  const wrapSelection = (wrap) => {
    const ta = document.getElementById('blog-content');
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const inserted = wrap.replace('$', form.content.slice(start, end) || 'text');
    setForm({ ...form, content: form.content.slice(0, start) + inserted + form.content.slice(end) });
    setTimeout(() => { ta.focus(); ta.setSelectionRange(start + inserted.length, start + inserted.length); }, 10);
  };

  const readTime = calcReadTime(form.content);
  const published = posts.filter((p) => p.isPublished).length;
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <AdminPage
      title="Journal"
      subtitle={`${posts.length} posts, ${published} published.`}
      actions={!showForm && <button type="button" onClick={() => { setForm(BLANK); setEditing(null); setShowForm(true); }} className={btn}><Plus size={15} aria-hidden="true" /> New post</button>}
    >
      <div className="space-y-8">
        {showForm && (
          <Panel title={editing ? 'Edit post' : 'New post'} action={(
            <span className="flex items-center gap-5">
              <FilterTabs value={view} onChange={setView} label="Mode" options={[['write', 'Write'], ['preview', 'Preview']]} />
              <button type="button" onClick={closeForm} className={link}>Close</button>
            </span>
          )}>
            {view === 'preview' ? (
              <article className="max-w-3xl">
                {form.coverImage && <img src={form.coverImage} alt="" className="w-full h-64 object-cover mb-6" />}
                <p className={eyebrow}>{form.category} · {readTime} min read</p>
                <h1 className="mt-2 font-display text-[2.2rem] leading-tight text-gray-900">{form.title || 'Untitled'}</h1>
                {form.excerpt && <p className="mt-2 text-[17px] text-gray-700">{form.excerpt}</p>}
                <div className="mt-6 pt-6 border-t border-gray-900/10 prose max-w-none" dangerouslySetInnerHTML={{ __html: form.content.replace(/\n/g, '<br/>') }} />
                {form.metaDescription && <p className="mt-8 text-[13px] text-gray-600"><span className="font-semibold">Search engine description:</span> {form.metaDescription}</p>}
              </article>
            ) : (
              <form onSubmit={save} className="space-y-5 max-w-4xl">
                <div>
                  <label htmlFor="p-title" className={label}>Title</label>
                  <input id="p-title" required value={form.title} onChange={set('title')} className={`${input} text-[17px]`} />
                </div>
                <div>
                  <label htmlFor="p-excerpt" className={label}>Summary <span className="font-normal text-gray-600">one or two sentences shown on the journal page</span></label>
                  <textarea id="p-excerpt" value={form.excerpt} onChange={set('excerpt')} className={`${input} resize-none`} rows={2} />
                </div>

                <div>
                  <label htmlFor="p-cover" className={label}>Cover image</label>
                  <div className="flex gap-2">
                    <input id="p-cover" placeholder="Paste a link, or upload" value={form.coverImage} onChange={set('coverImage')} className={`${input} flex-1`} />
                    <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading} className={btnSmOutline}>{uploading ? 'Uploading…' : 'Upload'}</button>
                    <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleImageUpload} aria-label="Upload a cover image" />
                  </div>
                  {form.coverImage && (
                    <div className="mt-3">
                      <img src={form.coverImage} alt="Cover preview" className="w-full max-w-xl h-40 object-cover border border-gray-900/10" />
                      <button type="button" onClick={() => setForm({ ...form, coverImage: '' })} className={`${linkDanger} mt-1`}>Remove image</button>
                    </div>
                  )}
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="p-cat" className={label}>Section</label>
                    <select id="p-cat" value={form.category} onChange={set('category')} className={input}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
                  </div>
                  <div>
                    <label htmlFor="p-tags" className={label}>Tags <span className="font-normal text-gray-600">separate with commas</span></label>
                    <input id="p-tags" placeholder="JAMB, study tips, UK" value={form.tags} onChange={set('tags')} className={input} />
                  </div>
                </div>

                <div>
                  <div className="flex items-baseline justify-between mb-1.5">
                    <label htmlFor="blog-content" className="text-[13px] font-semibold text-gray-800">Article</label>
                    <span className="text-[12.5px] text-gray-600 tabular-nums">{wordCount(form.content)} words · {readTime} min read</span>
                  </div>
                  <div className="border border-gray-900/20 focus-within:border-gray-900">
                    <div className="flex flex-wrap items-center gap-1 px-2 py-1.5 border-b border-gray-900/10 bg-paper">
                      {FORMAT_BUTTONS.map(([l, wrap]) => (
                        <button key={l} type="button" onClick={() => wrapSelection(wrap)} className="min-h-8 px-2.5 text-[12.5px] text-gray-800 hover:bg-white">{l}</button>
                      ))}
                      <button type="button" onClick={() => { setShowSchoolPicker(true); setSchoolSearch(''); setSchoolResults([]); }}
                        className="ml-auto min-h-8 px-2.5 text-[12.5px] font-semibold text-gray-900 underline underline-offset-4">Insert a school</button>
                    </div>
                    <textarea id="blog-content" required value={form.content} onChange={set('content')}
                      placeholder="Write here. Select text and use the buttons above for headings, lists and quotes."
                      className="w-full px-4 py-3 text-[14px] leading-relaxed focus:outline-none resize-y font-mono bg-white" rows={18} />
                  </div>
                </div>

                <div className="border-t border-gray-900/10 pt-4">
                  <button type="button" onClick={() => setSeoOpen(!seoOpen)} aria-expanded={seoOpen} className="flex items-center gap-1.5 text-[14px] font-semibold text-gray-900">
                    Search engine settings <ChevronDown size={15} className={`transition-transform ${seoOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
                  </button>
                  {seoOpen && (
                    <div className="mt-3 space-y-4">
                      <div>
                        <label htmlFor="p-meta" className={label}>Description for Google <span className="font-normal text-gray-600">about 155 characters</span></label>
                        <textarea id="p-meta" value={form.metaDescription} onChange={set('metaDescription')} className={`${input} resize-none`} rows={2} maxLength={200} />
                        <p className="mt-1 text-[12.5px] text-gray-600 tabular-nums">{form.metaDescription.length} of 200</p>
                      </div>
                      <div>
                        <label htmlFor="p-keys" className={label}>Keywords <span className="font-normal text-gray-600">separate with commas</span></label>
                        <input id="p-keys" placeholder="best schools Lagos, JAMB tips" value={form.metaKeywords} onChange={set('metaKeywords')} className={input} />
                      </div>
                    </div>
                  )}
                </div>

                <div className="border-t border-gray-900/10 pt-4">
                  <Toggle on={form.isPublished} onChange={(v) => setForm({ ...form, isPublished: v })}
                    hint={form.isPublished ? 'Anyone can read it on the journal.' : 'Only admins can see it.'}>
                    Published
                  </Toggle>
                </div>

                <div className="flex items-center gap-5">
                  <button type="submit" disabled={saving} className={btn}>
                    {saving ? 'Saving…' : form.isPublished ? (editing ? 'Save and update' : 'Publish') : 'Save draft'}
                  </button>
                  <button type="button" onClick={closeForm} className={link}>Cancel</button>
                </div>
              </form>
            )}
          </Panel>
        )}

        {loading ? <Loading>Loading posts…</Loading> : posts.length === 0 ? (
          <Empty title="No posts yet." action={!showForm && <button type="button" onClick={() => setShowForm(true)} className={btn}>Write the first one</button>}>
            Guides and honest school write-ups bring parents to the site from Google.
          </Empty>
        ) : (
          <div className={`${box} overflow-x-auto`}>
            <table className="w-full min-w-225">
              <thead className={thead}>
                <tr>{['Post', 'Section', 'Reads', 'Status', 'Date', 'Featured', ''].map((h) => <th key={h} className={th}>{h}</th>)}</tr>
              </thead>
              <tbody>
                {posts.map((post) => (
                  <tr key={post._id} className={tr}>
                    <td className={`${td} max-w-sm`}>
                      <div className="flex items-start gap-3">
                        {post.coverImage ? <img src={post.coverImage} alt="" className="w-14 h-10 object-cover shrink-0" /> : <div className="w-14 h-10 bg-paper-deep shrink-0" aria-hidden="true" />}
                        <div className="min-w-0">
                          <p className="font-semibold text-gray-900 line-clamp-1">{post.title}</p>
                          <p className="text-[13px] text-gray-600">{post.readTime || '—'} min read</p>
                        </div>
                      </div>
                    </td>
                    <td className={td}>{post.category}</td>
                    <td className={`${td} tabular-nums`}>{(post.views || 0).toLocaleString()}</td>
                    <td className={td}><Status tone={post.isPublished ? 'success' : 'neutral'}>{post.isPublished ? 'Published' : 'Draft'}</Status></td>
                    <td className={`${td} whitespace-nowrap`}>{fmtDate(post.createdAt)}</td>
                    <td className={td}>
                      <button type="button" onClick={() => toggleFeatured(post)} aria-pressed={!!post.isFeatured}
                        aria-label={post.isFeatured ? `Stop featuring ${post.title}` : `Feature ${post.title} on the home page`}
                        className={`w-9 h-9 flex items-center justify-center ${post.isFeatured ? 'text-yellow-500' : 'text-gray-400 hover:text-gray-900'}`}>
                        <Star size={16} fill={post.isFeatured ? 'currentColor' : 'none'} aria-hidden="true" />
                      </button>
                    </td>
                    <td className={`${td} text-right whitespace-nowrap`}>
                      <span className="inline-flex items-center gap-4">
                        <button type="button" onClick={() => editPost(post)} className={link}>Edit</button>
                        <button type="button" onClick={() => deletePost(post._id)} className={linkDanger}>Delete</button>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showSchoolPicker && (
        <Modal title="Insert a school" onClose={() => setShowSchoolPicker(false)}>
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" aria-hidden="true" />
            <input autoFocus type="search" placeholder="School name" aria-label="Search schools" value={schoolSearch} onChange={(e) => searchSchools(e.target.value)} className={`${input} pl-9`} />
          </div>
          <p className="mt-1.5 text-[12.5px] text-gray-600">A card with the school’s photo, details and links goes where your cursor is.</p>
          <div className="mt-4 max-h-[50vh] overflow-y-auto">
            {schoolSearching ? <p className="text-[14px] text-gray-600">Searching…</p>
              : schoolResults.length === 0 ? <p className="text-[14px] text-gray-700">{schoolSearch.trim() ? `No schools called “${schoolSearch}”.` : 'Start typing a name.'}</p>
              : (
                <ul className="border-t border-gray-900/10">
                  {schoolResults.map((school) => (
                    <li key={school._id} className="border-b border-gray-900/10">
                      <button type="button" onClick={() => insertSchool(school)} className="group w-full flex items-center gap-3 py-3 text-left">
                        {school.images?.[0] ? <img src={school.images[0]} alt="" className="w-12 h-12 object-cover shrink-0" /> : <div className="w-12 h-12 bg-paper-deep shrink-0" aria-hidden="true" />}
                        <span className="min-w-0 flex-1">
                          <span className="block text-[14px] font-semibold text-gray-900 truncate group-hover:underline">{school.name}</span>
                          <span className="block text-[12.5px] text-gray-600">{[school.state, school.type, school.curriculum].filter(Boolean).join(' · ')}</span>
                        </span>
                        <span className="text-[13px] font-semibold text-gray-900 shrink-0">Insert</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
          </div>
        </Modal>
      )}
    </AdminPage>
  );
}
