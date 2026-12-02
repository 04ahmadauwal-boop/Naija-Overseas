import { useState, useEffect } from 'react';
import {
  getClassStatus, getMsUntil, isSessionToday, parseSessionDateTime,
} from '../utils/classSchedule';
import api from '../utils/api';
import toast from 'react-hot-toast';

const pill = 'inline-flex items-center justify-center gap-1.5 rounded-full font-semibold transition-colors shrink-0 whitespace-nowrap';
const size = (lg) => (lg ? 'w-full min-h-12 px-6 text-[15px]' : 'min-h-9 px-4 text-[13px]');
const ink = 'bg-gray-900 text-white hover:bg-green-700';
const marigold = 'bg-yellow-400 text-gray-900 hover:bg-yellow-300';
const quiet = 'text-gray-600 cursor-default';

const LiveDot = () => <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" aria-hidden="true" />;

/* ── ClassCountdown ────────────────────────────────────────────────────────── */
export function ClassCountdown({ date, timeSlot }) {
  const [, setTick] = useState(0);
  const status = getClassStatus(date, timeSlot);

  useEffect(() => {
    if (!['upcoming', 'soon', 'live'].includes(status)) return undefined;
    const ms = status === 'upcoming' ? 60_000 : 1_000;
    const id = setInterval(() => setTick((t) => t + 1), ms);
    return () => clearInterval(id);
  }, [status]);

  if (status === 'live') return (
    <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-gray-900"><LiveDot /> Happening now</span>
  );
  if (status === 'ended') return <span className="text-[13px] text-gray-600">Finished</span>;

  const ms = getMsUntil(date, timeSlot);
  if (!ms || ms < 0) return null;
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const text = h > 0 ? `${h} h ${m} min` : m > 0 ? `${m} min ${s} s` : `${s} s`;

  return (
    <span className={`text-[13px] tabular-nums ${status === 'soon' ? 'font-semibold text-gray-900' : 'text-gray-600'}`}>
      Starts in {text}
    </span>
  );
}

/* ── ClassJoinButton (student) ─────────────────────────────────────────────── */
export function ClassJoinButton({ callLink, date, timeSlot, size: sz = 'sm' }) {
  const status = getClassStatus(date, timeSlot);
  const lg = sz === 'lg';
  const base = `${pill} ${size(lg)}`;

  if (!callLink) return <span className={`${base} ${quiet}`}>Link coming soon</span>;
  if (status === 'ended') return (
    <a href={callLink} target="_blank" rel="noreferrer" className={`${base} border border-gray-900/30 text-gray-900 hover:border-gray-900`}>Open the recording</a>
  );
  if (status === 'live') return (
    <a href={callLink} target="_blank" rel="noreferrer" className={`${base} ${marigold}`}><LiveDot /> Join now</a>
  );
  return (
    <a href={callLink} target="_blank" rel="noreferrer" className={`${base} ${status === 'soon' ? marigold : ink}`}>Join class</a>
  );
}

/* ── ClassStartButton (tutor) ─────────────────────────────────────────────── */
// onJoin: optional callback fired when the tutor opens the link (used to notify student)
export function ClassStartButton({ callLink, date, timeSlot, size: sz = 'sm', onJoin }) {
  const status = getClassStatus(date, timeSlot);
  const lg = sz === 'lg';
  const base = `${pill} ${size(lg)}`;

  if (!callLink) return <span className={`${base} ${quiet}`}>No link yet</span>;
  if (status === 'upcoming') return (
    <span className={`${base} border border-gray-900/15 text-gray-600 cursor-not-allowed`} title="The classroom opens 15 minutes before the start time">
      Opens 15 min before
    </span>
  );
  if (status === 'ended') return <span className={`${base} ${quiet}`}>Finished</span>;

  const handleClick = () => { if (onJoin) onJoin(); };
  return (
    <a href={callLink} target="_blank" rel="noreferrer" onClick={handleClick} className={`${base} ${status === 'live' ? marigold : ink}`}>
      {status === 'live' && <LiveDot />} {status === 'live' ? 'Start class' : 'Open classroom'}
    </a>
  );
}

/* ── TodayScheduleBanner ─────────────────────────────────────────────────── */
// sessions: booking objects
// role: 'student' | 'tutor'
// onTutorJoin: (bookingId) => void   — called when tutor opens a session link
export function TodayScheduleBanner({ sessions = [], role = 'student', onTutorJoin }) {
  const [notified, setNotified] = useState({}); // bookingId → true (throttle)

  const today = sessions
    .filter((s) => s.status === 'confirmed' && isSessionToday(s.date))
    .sort((a, b) => {
      const ta = parseSessionDateTime(a.date, a.timeSlot)?.getTime() ?? 0;
      const tb = parseSessionDateTime(b.date, b.timeSlot)?.getTime() ?? 0;
      return ta - tb;
    });

  if (today.length === 0) return null;

  const liveNow   = today.some((s) => getClassStatus(s.date, s.timeSlot) === 'live');
  const startSoon = !liveNow && today.some((s) => getClassStatus(s.date, s.timeSlot) === 'soon');
  const heading = liveNow ? 'A class is happening now' : startSoon ? 'Your next class starts soon' : 'Today’s classes';

  // Tutor opens a session: open link + notify student (once per session per page load)
  const handleTutorOpen = (s) => {
    if (!s.callLink) return;
    window.open(s.callLink, '_blank', 'noopener,noreferrer');
    if (onTutorJoin) onTutorJoin(s._id);
    if (notified[s._id]) return;
    setNotified((prev) => ({ ...prev, [s._id]: true }));
    api.post(`/bookings/${s._id}/notify-student`)
      .then(() => toast.success('We’ve emailed the student the link.'))
      .catch(() => {}); // silent — the class still opens
  };

  return (
    <section aria-label={heading} className={`bg-white border border-gray-900/10 ${liveNow || startSoon ? 'border-l-[3px] border-l-yellow-400' : ''}`}>
      <div className="flex items-baseline justify-between gap-3 px-5 py-4 border-b border-gray-900/10">
        <h2 className="font-display text-[1.35rem] leading-tight text-gray-900">{heading}</h2>
        <span className="text-[13px] text-gray-600 shrink-0">{today.length} {today.length === 1 ? 'session' : 'sessions'} today</span>
      </div>

      <ul>
        {today.map((s) => {
          const subject     = s.notes?.match(/Subject: ([^|]+)/)?.[1]?.trim() || s.notes?.slice(0, 50) || 'Tutoring session';
          const tutorName   = s.notes?.match(/Tutor: ([^|]+)/)?.[1]?.trim();
          const studentName = s.user?.name || s.name || 'Student';
          const sessionStatus = getClassStatus(s.date, s.timeSlot);
          const who = role === 'student' ? (tutorName ? `with ${tutorName}` : '') : `with ${studentName}`;

          return (
            <li key={s._id} className="flex items-center gap-4 px-5 py-3.5 border-b border-gray-900/10 last:border-0">
              <span className="w-20 shrink-0 text-[15px] font-semibold text-gray-900 tabular-nums">{s.timeSlot}</span>
              <div className="flex-1 min-w-0">
                <p className="text-[14px] font-semibold text-gray-900 truncate">{subject} <span className="font-normal text-gray-700">{who}</span></p>
                <ClassCountdown date={s.date} timeSlot={s.timeSlot} />
              </div>
              {role === 'student' ? (
                <ClassJoinButton callLink={s.callLink} date={s.date} timeSlot={s.timeSlot} />
              ) : !s.callLink ? (
                <span className="text-[13px] font-semibold text-gray-900">Add a meeting link</span>
              ) : sessionStatus === 'upcoming' || sessionStatus === 'ended' ? (
                <ClassStartButton callLink={s.callLink} date={s.date} timeSlot={s.timeSlot} />
              ) : (
                <button type="button" onClick={() => handleTutorOpen(s)} className={`${pill} ${size(false)} ${sessionStatus === 'live' ? marigold : ink}`}>
                  {sessionStatus === 'live' && <LiveDot />} {sessionStatus === 'live' ? 'Start class' : 'Open classroom'}
                </button>
              )}
            </li>
          );
        })}
      </ul>

      {role === 'tutor' && today.some((s) => s.callLink && getClassStatus(s.date, s.timeSlot) !== 'upcoming') && (
        <p className="px-5 py-2.5 border-t border-gray-900/10 text-[12.5px] text-gray-600">
          When you open a class, we email the student the link straight away.
        </p>
      )}
    </section>
  );
}
