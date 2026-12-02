import { useState, useEffect } from 'react';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { ChevronLeft } from 'lucide-react';
import AdminPage from '../../components/dashboard/AdminPage';
import { FilterTabs, Loading, Facts, btn, link, box } from '../../components/dashboard/ui';

const shortDate = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
const longDate = (d) => new Date(d).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

export default function ManageMessages() {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [filter, setFilter] = useState('all');
  const [mobileView, setMobileView] = useState('list'); // 'list' | 'detail'

  const fetchMessages = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/contact');
      setMessages(data.messages);
    } catch { toast.error('We couldn’t load messages.'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchMessages(); }, []);

  const markRead = async (id) => {
    try {
      await api.patch(`/contact/${id}/read`);
      fetchMessages();
    } catch { /* silent */ }
  };

  const open = (msg) => {
    setSelected(msg);
    if (!msg.isRead) markRead(msg._id);
    setMobileView('detail');
  };

  const unreadCount = messages.filter((m) => !m.isRead).length;
  const filtered = filter === 'unread' ? messages.filter((m) => !m.isRead) : messages;

  return (
    <AdminPage
      title="Messages"
      subtitle={unreadCount ? `${unreadCount} unread from the contact form.` : 'Everything sent through the contact form.'}
      toolbar={<FilterTabs value={filter} onChange={setFilter} label="Filter messages" options={[['all', 'All', messages.length], ['unread', 'Unread', unreadCount]]} />}
    >
      {loading ? <Loading>Loading messages…</Loading> : (
        <div className="flex flex-col md:flex-row gap-5 items-start">
          <ul className={`${mobileView === 'detail' ? 'hidden md:block' : 'block'} w-full md:w-80 shrink-0 ${box} max-h-[75vh] overflow-y-auto`}>
            {filtered.length === 0 ? (
              <li className="px-5 py-8 text-[14px] text-gray-700">{filter === 'unread' ? 'You’re all caught up.' : 'No messages yet.'}</li>
            ) : filtered.map((msg) => (
              <li key={msg._id} className="border-b border-gray-900/10 last:border-0">
                <button type="button" onClick={() => open(msg)} aria-current={selected?._id === msg._id ? 'true' : undefined}
                  className={`w-full text-left px-5 py-3.5 transition-colors ${selected?._id === msg._id ? 'bg-paper shadow-[inset_3px_0_0_var(--color-gray-900)]' : 'hover:bg-paper'}`}>
                  <span className="flex items-baseline justify-between gap-2">
                    <span className={`text-[14px] truncate ${msg.isRead ? 'text-gray-800' : 'font-semibold text-gray-900'}`}>
                      {!msg.isRead && <span className="inline-block w-2 h-2 rounded-full bg-yellow-400 mr-1.5 align-middle" aria-label="Unread" />}
                      {msg.name}
                    </span>
                    <span className="text-[12px] text-gray-600 shrink-0">{shortDate(msg.createdAt)}</span>
                  </span>
                  <span className="block text-[13px] text-gray-800 truncate">{msg.subject || 'No subject'}</span>
                  <span className="block text-[13px] text-gray-600 truncate">{msg.message}</span>
                </button>
              </li>
            ))}
          </ul>

          <div className={`${mobileView === 'list' ? 'hidden md:block' : 'block'} flex-1 min-w-0 w-full`}>
            {selected ? (
              <article className={`${box} p-6 max-w-2xl`}>
                <button type="button" className={`md:hidden mb-4 ${link}`} onClick={() => setMobileView('list')}>
                  <ChevronLeft size={15} aria-hidden="true" /> All messages
                </button>
                <h2 className="font-display text-[1.6rem] leading-tight text-gray-900">{selected.subject || 'No subject'}</h2>
                <div className="mt-3">
                  <Facts rows={[
                    ['From', selected.name],
                    ['Email', selected.email],
                    ['Phone', selected.phone || 'Not given'],
                    ['Sent', longDate(selected.createdAt)],
                  ]} />
                </div>
                <p className="mt-5 text-[15px] text-gray-900 leading-relaxed whitespace-pre-wrap">{selected.message}</p>
                <div className="mt-6 flex flex-wrap items-center gap-5">
                  <a href={`mailto:${selected.email}?subject=Re: ${selected.subject || 'Your enquiry'}`} className={btn}>Reply by email</a>
                  {!selected.isRead && <button type="button" onClick={() => markRead(selected._id)} className={link}>Mark as read</button>}
                </div>
              </article>
            ) : (
              <p className="hidden md:block py-10 text-[14px] text-gray-700">Choose a message to read it.</p>
            )}
          </div>
        </div>
      )}
    </AdminPage>
  );
}
