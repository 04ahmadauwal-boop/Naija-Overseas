import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import {
  BookOpen, ClipboardList, MessageSquare, TrendingUp, Plus, Send,
  FileText, LayoutDashboard, ChevronLeft, Users, ArrowRight, Radio, Download,
} from 'lucide-react';
import LiveWhiteboard from '../../components/LiveWhiteboard';
import { ClassCountdown, TodayScheduleBanner } from '../../components/ClassSchedule';
import { ChartCard, ColumnChart, columnTable, StatTile, Meter } from '../../components/charts/Charts';
import DashboardShell from '../../components/dashboard/DashboardShell';
import {
  SectionTitle, Panel, Empty as EmptyBox, Loading, StatusText, Figures, Facts, Note, FilterTabs,
  eyebrow, input, label, btn, btnOutline, btnSm, btnSmOutline, link, linkDanger, box,
} from '../../components/dashboard/ui';

const pctFmt = (v) => `${v}%`;

/** Progress at a glance: score trend, attendance and totals (from /learning/stats). */
function ProgressCharts({ stats }) {
  const attempts = stats.recentAttempts || [];
  const att = stats.attendance || {};
  const buckets = attempts.map((x) => ({
    id: x._id,
    label: new Date(x.submittedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
    long: `${x.title}${x.subject ? ` · ${x.subject}` : ''} — ${new Date(x.submittedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`,
    values: { score: x.score },
  }));
  const series = [{ key: 'score', label: 'Score' }];
  return (
    <section aria-label="Progress at a glance" className="space-y-4">
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        <StatTile label="Average quiz score" value={stats.avgScore ?? 0}
          format={(v) => (stats.avgScore == null ? '—' : pctFmt(v))}
          note={stats.quizzesAttempted ? 'Across all quizzes' : 'No quizzes taken yet'}
          trend={attempts.map((x) => x.score)} />
        <StatTile label="Quizzes taken" value={stats.quizzesAttempted || 0} note="All time" />
        <StatTile label="Notes available" value={stats.notesCount || 0} note="Shared by the tutor" />
        <StatTile label="Sessions attended" value={att.present || 0} note={att.total ? `of ${att.total} recorded` : 'From progress reports'} />
      </div>
      <div className="grid xl:grid-cols-3 gap-4">
        <ChartCard className="xl:col-span-2" title="Quiz scores" subtitle="Latest attempts, oldest first" empty={!attempts.length}
          emptyText="No quiz attempts yet. Scores appear here after the first quiz." table={columnTable(buckets, series, pctFmt)}>
          <ColumnChart buckets={buckets} series={series} format={pctFmt} axisFormat={pctFmt} label="Quiz scores" />
        </ChartCard>
        <ChartCard title="Attendance" subtitle="From progress reports" empty={!att.total} emptyText="No attendance recorded yet.">
          <Meter label="Sessions attended" value={att.total ? (att.present / att.total) * 100 : 0} />
          <dl className="mt-5 text-[13px]">
            {[['Present', att.present || 0], ['Absent', att.absent || 0], ['Recorded', att.total || 0]].map(([k, v]) => (
              <div key={k} className="flex justify-between py-2 border-b border-gray-900/10 last:border-0">
                <dt className="text-gray-700">{k}</dt><dd className="font-semibold text-gray-900 tabular-nums">{v}</dd>
              </div>
            ))}
          </dl>
          {stats.avgScore != null && <div className="mt-5"><Meter label="Average quiz score" value={stats.avgScore} /></div>}
        </ChartCard>
      </div>
    </section>
  );
}

// ── helpers ──────────────────────────────────────────────────────────────────
const pct = (n) => (n == null ? '—' : `${n}%`);
const fmt = (d) => (d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

function Spinner() { return <Loading />; }
function Empty({ text, children }) { return <EmptyBox title={text}>{children}</EmptyBox>; }

/** Field with a visible label. */
function Field({ id, text, children, hint }) {
  return (
    <div>
      <label htmlFor={id} className={label}>{text}</label>
      {children}
      {hint && <p className="mt-1 text-[12.5px] text-gray-600">{hint}</p>}
    </div>
  );
}

// ── tab definitions ──────────────────────────────────────────────────────────
const STUDENT_TABS = [
  { id: 'overview',   label: 'Overview',          icon: LayoutDashboard },
  { id: 'liveclass',  label: 'Live class',        icon: Radio           },
  { id: 'notes',      label: 'Notes',             icon: BookOpen        },
  { id: 'quizzes',    label: 'Practice quizzes',  icon: ClipboardList   },
  { id: 'chat',       label: 'Chat with tutor',   icon: MessageSquare   },
  { id: 'progress',   label: 'My progress',       icon: TrendingUp      },
];

const TUTOR_TABS = [
  { id: 'overview',   label: 'Overview',  icon: LayoutDashboard },
  { id: 'liveclass',  label: 'Live class', icon: Radio          },
  { id: 'notes',      label: 'Notes',     icon: BookOpen        },
  { id: 'quizzes',    label: 'Quizzes',   icon: ClipboardList   },
  { id: 'chat',       label: 'Chat',      icon: MessageSquare   },
  { id: 'progress',   label: 'Progress',  icon: TrendingUp      },
  { id: 'reports',    label: 'Reports',   icon: FileText        },
];

const PARENT_TABS = [
  { id: 'overview',  label: 'Overview',          icon: LayoutDashboard },
  { id: 'progress',  label: 'Your child’s progress', icon: TrendingUp  },
  { id: 'reports',   label: 'Reports',           icon: FileText        },
  { id: 'notes',     label: 'Notes',             icon: BookOpen        },
  { id: 'quizzes',   label: 'Quizzes',           icon: ClipboardList   },
];

// ─────────────────────────────────────────────────────────────────────────────
// QUIZ BUILDER (shared by the single and bulk quiz forms)
// ─────────────────────────────────────────────────────────────────────────────
const BLANK_Q = () => ({ q: '', options: ['', '', '', ''], answer: 0 });

function QuestionsEditor({ questions, onChange, idPrefix }) {
  const update = (qi, field, value) => {
    const qs = [...questions];
    if (field === 'q' || field === 'answer') qs[qi] = { ...qs[qi], [field]: field === 'answer' ? Number(value) : value };
    else { const opts = [...qs[qi].options]; opts[Number(field)] = value; qs[qi] = { ...qs[qi], options: opts }; }
    onChange(qs);
  };
  return (
    <div className="space-y-4">
      {questions.map((q, qi) => (
        <fieldset key={qi} className="pt-4 border-t border-gray-900/15 space-y-2">
          <legend className="text-[13px] font-semibold text-gray-900">Question {qi + 1}</legend>
          <input className={input} aria-label={`Question ${qi + 1}`} placeholder="Write the question" value={q.q} onChange={(e) => update(qi, 'q', e.target.value)} />
          <div className="grid sm:grid-cols-2 gap-2">
            {q.options.map((opt, oi) => (
              <label key={oi} className={`flex items-center gap-2 border px-2.5 ${q.answer === oi ? 'border-gray-900 bg-paper' : 'border-gray-900/20'}`}>
                <input type="radio" name={`${idPrefix}-q${qi}`} checked={q.answer === oi} onChange={() => update(qi, 'answer', oi)}
                  className="accent-gray-900 shrink-0" aria-label={`Answer ${oi + 1} is right`} />
                <input className="flex-1 min-h-10 bg-transparent text-[14px] text-gray-900 placeholder:text-gray-500 focus:outline-none"
                  placeholder={`Answer ${oi + 1}`} value={opt} onChange={(e) => update(qi, oi, e.target.value)} />
              </label>
            ))}
          </div>
          <p className="text-[12.5px] text-gray-600">Select the circle next to the right answer.</p>
        </fieldset>
      ))}
    </div>
  );
}

function QuizForm({ title, to, saving, submitLabel, onSubmit, onCancel, idPrefix }) {
  const [form, setForm] = useState({ title: '', subject: '', dueDate: '', questions: [BLANK_Q()] });
  const submit = (e) => {
    e.preventDefault();
    if (!form.title || form.questions.some((q) => !q.q)) return toast.error('Give the quiz a title and fill in every question.');
    onSubmit(form, () => setForm({ title: '', subject: '', dueDate: '', questions: [BLANK_Q()] }));
  };
  return (
    <Panel title={title} action={onCancel && <button type="button" onClick={onCancel} className={link}>Cancel</button>}>
      {to && <p className="-mt-1 mb-4 text-[13px] text-gray-600">To {to}</p>}
      <form onSubmit={submit} className="space-y-4">
        <div className="grid sm:grid-cols-3 gap-3">
          <Field id={`${idPrefix}-title`} text="Title"><input id={`${idPrefix}-title`} className={input} value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} /></Field>
          <Field id={`${idPrefix}-subject`} text="Subject (optional)"><input id={`${idPrefix}-subject`} className={input} value={form.subject} onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))} /></Field>
          <Field id={`${idPrefix}-due`} text="Due (optional)"><input id={`${idPrefix}-due`} type="date" className={input} value={form.dueDate} onChange={(e) => setForm((p) => ({ ...p, dueDate: e.target.value }))} /></Field>
        </div>
        <QuestionsEditor idPrefix={idPrefix} questions={form.questions} onChange={(questions) => setForm((p) => ({ ...p, questions }))} />
        <div className="flex flex-wrap items-center gap-5">
          <button type="submit" disabled={saving} className={btn}>{submitLabel}</button>
          <button type="button" onClick={() => setForm((p) => ({ ...p, questions: [...p.questions, BLANK_Q()] }))} className={link}>
            <Plus size={13} aria-hidden="true" /> Another question
          </button>
        </div>
      </form>
    </Panel>
  );
}

function NoteForm({ title, to, saving, submitLabel, onSubmit, onCancel, idPrefix }) {
  const [form, setForm] = useState({ title: '', subject: '', body: '' });
  const submit = (e) => {
    e.preventDefault();
    if (!form.title) return toast.error('Give the note a title.');
    onSubmit(form, () => setForm({ title: '', subject: '', body: '' }));
  };
  return (
    <Panel title={title} action={onCancel && <button type="button" onClick={onCancel} className={link}>Cancel</button>}>
      {to && <p className="-mt-1 mb-4 text-[13px] text-gray-600">To {to}</p>}
      <form onSubmit={submit} className="space-y-3">
        <div className="grid sm:grid-cols-2 gap-3">
          <Field id={`${idPrefix}-title`} text="Title"><input id={`${idPrefix}-title`} className={input} value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} /></Field>
          <Field id={`${idPrefix}-subject`} text="Subject (optional)"><input id={`${idPrefix}-subject`} className={input} value={form.subject} onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))} /></Field>
        </div>
        <Field id={`${idPrefix}-body`} text="Note">
          <textarea id={`${idPrefix}-body`} className={`${input} min-h-28`} value={form.body} onChange={(e) => setForm((p) => ({ ...p, body: e.target.value }))} />
        </Field>
        <button type="submit" disabled={saving} className={btn}>{submitLabel}</button>
      </form>
    </Panel>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// STUDENT PICKER (tutor only)
// ─────────────────────────────────────────────────────────────────────────────
function BulkNoteForm({ studentIds, studentNames, onDone }) {
  const [saving, setSaving] = useState(false);
  const submit = async (form) => {
    setSaving(true);
    try {
      await api.post('/learning/notes', { ...form, studentIds });
      toast.success(`Note sent to ${plural(studentIds.length, 'student')}`);
      onDone();
    } catch { toast.error('We couldn’t send that note.'); }
    finally { setSaving(false); }
  };
  return <NoteForm idPrefix="bn" title="Send a note" to={studentNames.join(', ')} saving={saving}
    submitLabel={saving ? 'Sending…' : `Send to ${plural(studentIds.length, 'student')}`} onSubmit={submit} onCancel={onDone} />;
}

function BulkQuizForm({ studentIds, studentNames, onDone }) {
  const [saving, setSaving] = useState(false);
  const submit = async (form) => {
    setSaving(true);
    try {
      await api.post('/learning/quizzes', { ...form, studentIds });
      toast.success(`Quiz sent to ${plural(studentIds.length, 'student')}`);
      onDone();
    } catch { toast.error('We couldn’t send that quiz.'); }
    finally { setSaving(false); }
  };
  return <QuizForm idPrefix="bq" title="Send a quiz" to={studentNames.join(', ')} saving={saving}
    submitLabel={saving ? 'Sending…' : `Send to ${plural(studentIds.length, 'student')}`} onSubmit={submit} onCancel={onDone} />;
}

function StudentPicker({ onSelect }) {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [checked, setChecked] = useState(new Set());
  const [bulkMode, setBulkMode] = useState(null); // 'note' | 'quiz' | null

  useEffect(() => {
    api.get('/learning/my-students')
      .then((r) => setStudents(r.data))
      .catch(() => toast.error('We couldn’t load your students.'))
      .finally(() => setLoading(false));
  }, []);

  const toggleCheck = (id) => setChecked((prev) => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });
  const toggleAll = () => setChecked((prev) => (prev.size === students.length ? new Set() : new Set(students.map((s) => s._id))));

  const selectedStudents = students.filter((s) => checked.has(s._id));
  const selectedIds   = selectedStudents.map((s) => s._id);
  const selectedNames = selectedStudents.map((s) => s.name);
  const reset = () => { setBulkMode(null); setChecked(new Set()); };

  if (loading) return <Spinner />;

  if (students.length === 0) {
    return <Empty text="No students yet.">Students appear here after they book a session with you.</Empty>;
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <p className="text-[15px] text-gray-700 max-w-[62ch]">
        Open a student to see their notes, quizzes and progress. Or tick a few to send them all the same note or quiz.
      </p>

      {checked.size > 0 && !bulkMode && (
        <div className="sticky top-16 lg:top-4 z-20 bg-gray-950 text-white px-5 py-3 flex flex-wrap items-center gap-x-5 gap-y-2 shadow-lg">
          <span className="text-[14px] font-semibold flex-1">{plural(checked.size, 'student')} selected</span>
          <button type="button" onClick={() => setBulkMode('note')} className="min-h-9 px-4 rounded-full bg-yellow-400 text-gray-900 text-[13px] font-semibold hover:bg-white">Send a note</button>
          <button type="button" onClick={() => setBulkMode('quiz')} className="min-h-9 px-4 rounded-full bg-yellow-400 text-gray-900 text-[13px] font-semibold hover:bg-white">Send a quiz</button>
          <button type="button" onClick={() => setChecked(new Set())} className="text-[13px] text-white/80 underline underline-offset-4 hover:text-white">Clear</button>
        </div>
      )}

      {bulkMode === 'note' && <BulkNoteForm studentIds={selectedIds} studentNames={selectedNames} onDone={reset} />}
      {bulkMode === 'quiz' && <BulkQuizForm studentIds={selectedIds} studentNames={selectedNames} onDone={reset} />}

      <div>
        <div className="flex items-center justify-between mb-2">
          <p className="text-[13px] text-gray-600">{plural(students.length, 'student')}</p>
          <button type="button" onClick={toggleAll} className={link}>{checked.size === students.length ? 'Untick all' : 'Tick all'}</button>
        </div>
        <ul className={box}>
          {students.map((s) => {
            const isChecked = checked.has(s._id);
            return (
              <li key={s._id} className={`flex items-center gap-4 px-5 py-3 border-b border-gray-900/10 last:border-0 ${isChecked ? 'bg-paper' : ''}`}>
                <input type="checkbox" checked={isChecked} onChange={() => toggleCheck(s._id)} aria-label={`Select ${s.name}`} className="w-4 h-4 accent-gray-900 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-[15px] font-semibold text-gray-900 truncate">{s.name}</p>
                  <p className="text-[13px] text-gray-600 truncate">{s.email}</p>
                </div>
                <button type="button" onClick={() => onSelect(s)} className={btnSmOutline}>Open <ArrowRight size={13} aria-hidden="true" /></button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// NOTES TAB
// ─────────────────────────────────────────────────────────────────────────────
function NotesTab({ role, studentId }) {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    const url = studentId ? `/learning/notes?student=${studentId}` : '/learning/notes';
    api.get(url)
      .then((r) => {
        const list = Array.isArray(r.data) ? r.data : [];
        setNotes(studentId ? list.filter((n) => !n.student || String(n.student?._id || n.student) === String(studentId)) : list);
      })
      .catch(() => toast.error('We couldn’t load the notes.'))
      .finally(() => setLoading(false));
  }, [studentId]);

  const handleCreate = async (form, reset) => {
    setCreating(true);
    try {
      const { data } = await api.post('/learning/notes', { ...form, student: studentId || null });
      setNotes((prev) => [data, ...prev]);
      reset();
      toast.success('Note shared');
    } catch { toast.error('We couldn’t save that note.'); }
    finally { setCreating(false); }
  };

  const handleDelete = async (id) => {
    await api.delete(`/learning/notes/${id}`);
    setNotes((prev) => prev.filter((n) => n._id !== id));
    toast.success('Deleted');
  };

  if (loading) return <Spinner />;

  return (
    <div className="space-y-8 max-w-3xl">
      {role === 'tutor' && <NoteForm idPrefix="n" title="Write a note" saving={creating} submitLabel={creating ? 'Saving…' : 'Share note'} onSubmit={handleCreate} />}

      {notes.length === 0 ? (
        <Empty text="No notes yet.">{role === 'tutor' ? 'Notes you write appear here for your student.' : 'When your tutor shares notes, you can read them here any time.'}</Empty>
      ) : (
        <ul>
          {notes.map((note) => (
            <li key={note._id} className="py-5 border-b border-gray-900/15">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="font-display text-[1.3rem] leading-tight text-gray-900">{note.title}</h3>
                  <p className="mt-0.5 text-[13px] text-gray-600">{[note.subject, note.tutor && `from ${note.tutor.name}`, fmt(note.createdAt)].filter(Boolean).join(' · ')}</p>
                </div>
                {role === 'tutor' && <button type="button" onClick={() => handleDelete(note._id)} className={linkDanger}>Delete</button>}
              </div>
              {note.body && <p className="mt-3 text-[15px] text-gray-800 whitespace-pre-wrap leading-relaxed max-w-[68ch]">{note.body}</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// QUIZZES TAB
// ─────────────────────────────────────────────────────────────────────────────
function QuizzesTab({ role, studentId }) {
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [result, setResult] = useState(null);
  const [attempts, setAttempts] = useState({});

  useEffect(() => {
    api.get('/learning/quizzes')
      .then((r) => setQuizzes(studentId ? r.data.filter((q) => !q.student || String(q.student?._id || q.student) === String(studentId)) : r.data))
      .catch(() => toast.error('We couldn’t load the quizzes.'))
      .finally(() => setLoading(false));
  }, [studentId]);

  const handleCreate = async (form, reset) => {
    setCreating(true);
    try {
      const { data } = await api.post('/learning/quizzes', { ...form, student: studentId || null });
      setQuizzes((prev) => [data, ...prev]);
      reset();
      toast.success('Quiz created');
    } catch { toast.error('We couldn’t create that quiz.'); }
    finally { setCreating(false); }
  };

  const handleDelete = async (id) => {
    await api.delete(`/learning/quizzes/${id}`);
    setQuizzes((prev) => prev.filter((q) => q._id !== id));
    toast.success('Deleted');
  };

  const loadAttempts = async (quizId) => {
    const { data } = await api.get(`/learning/quizzes/${quizId}/attempts`);
    setAttempts((prev) => ({ ...prev, [quizId]: data }));
  };

  const submitQuiz = async () => {
    const { data } = await api.post(`/learning/quizzes/${activeQuiz._id}/submit`, { answers });
    setResult(data);
  };

  if (loading) return <Spinner />;

  if (activeQuiz && !result) {
    const answered = answers.filter((a) => a != null).length;
    return (
      <div className="max-w-2xl space-y-8">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-[13px] text-gray-600">{answered} of {activeQuiz.questions.length} answered</p>
            <h2 className="font-display text-[1.8rem] leading-tight text-gray-900">{activeQuiz.title}</h2>
          </div>
          <button type="button" onClick={() => setActiveQuiz(null)} className={link}>Stop</button>
        </div>
        {activeQuiz.questions.map((q, i) => (
          <fieldset key={i} className="pt-4 border-t border-gray-900/15">
            <legend className="text-[16px] font-semibold text-gray-900">{i + 1}. {q.q}</legend>
            <div className="mt-3 space-y-2">
              {q.options.map((opt, oi) => (
                <label key={oi} className={`flex items-center gap-3 min-h-11 px-3 border cursor-pointer transition-colors ${answers[i] === oi ? 'border-gray-900 bg-paper' : 'border-gray-900/15 hover:border-gray-900/40'}`}>
                  <input type="radio" name={`q${i}`} checked={answers[i] === oi}
                    onChange={() => setAnswers((prev) => { const a = [...prev]; a[i] = oi; return a; })} className="accent-gray-900" />
                  <span className="text-[15px] text-gray-900">{opt}</span>
                </label>
              ))}
            </div>
          </fieldset>
        ))}
        <button type="button" onClick={submitQuiz} disabled={answered < activeQuiz.questions.length} className={btn}>
          {answered < activeQuiz.questions.length ? `Answer all ${activeQuiz.questions.length} to finish` : 'Finish and see my score'}
        </button>
      </div>
    );
  }

  if (result) {
    const good = result.score >= 50;
    return (
      <div className="max-w-xl">
        <p className={eyebrow}>Your score</p>
        <p className="mt-2 font-display text-[4rem] leading-none tracking-[-0.04em] text-gray-900">{result.score}%</p>
        <p className="mt-2 text-[16px] text-gray-800">{result.correct} of {result.total} right. {good ? 'Nicely done.' : 'Worth another go once you’ve read the notes.'}</p>
        <button type="button" onClick={() => { setActiveQuiz(null); setResult(null); setAnswers([]); }} className={`${btnOutline} mt-6`}>Back to quizzes</button>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-3xl">
      {role === 'tutor' && <QuizForm idPrefix="q" title="Write a quiz" saving={creating} submitLabel={creating ? 'Creating…' : 'Create quiz'} onSubmit={handleCreate} />}

      {quizzes.length === 0 ? (
        <Empty text="No quizzes yet.">{role === 'tutor' ? 'Short quizzes after a lesson show you what stuck.' : 'Your tutor’s practice quizzes will appear here.'}</Empty>
      ) : (
        <ul className={box}>
          {quizzes.map((quiz) => (
            <li key={quiz._id} className="px-5 py-4 border-b border-gray-900/10 last:border-0">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[15px] font-semibold text-gray-900">{quiz.title}</p>
                  <p className="text-[13px] text-gray-600">
                    {[quiz.subject, plural(quiz.questions?.length || 0, 'question'), quiz.dueDate && `due ${fmt(quiz.dueDate)}`].filter(Boolean).join(' · ')}
                  </p>
                </div>
                <div className="flex items-center gap-4 shrink-0">
                  {role === 'student' && <button type="button" onClick={() => { setActiveQuiz(quiz); setAnswers([]); }} className={btnSm}>Start</button>}
                  {role === 'tutor' && (
                    <>
                      <button type="button" onClick={() => loadAttempts(quiz._id)} className={link}>Results</button>
                      <button type="button" onClick={() => handleDelete(quiz._id)} className={linkDanger}>Delete</button>
                    </>
                  )}
                </div>
              </div>
              {attempts[quiz._id] && (
                <div className="mt-3 pt-3 border-t border-gray-900/10">
                  {attempts[quiz._id].length === 0
                    ? <p className="text-[13px] text-gray-600">Nobody has taken it yet.</p>
                    : <Facts rows={attempts[quiz._id].map((a) => [a.student?.name || 'Student', `${a.score}%`])} />}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// CHAT TAB
// ─────────────────────────────────────────────────────────────────────────────
const initial = (name) => name?.charAt(0)?.toUpperCase() || '·';

function ChatTab({ role, userId, fixedContact }) {
  const [contacts, setContacts] = useState([]);
  const [active, setActive] = useState(fixedContact || null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [mobilePage, setMobilePage] = useState('list'); // 'list' | 'chat'
  const bottomRef = useRef(null);

  useEffect(() => {
    if (fixedContact) setActive(fixedContact);
    else api.get('/learning/chat-contacts').then((r) => setContacts(r.data)).catch(() => {});
  }, [fixedContact]);

  useEffect(() => {
    if (!active) return;
    api.get(`/learning/chat/${active._id}`).then((r) => setMessages(r.data)).catch(() => {});
  }, [active]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const send = async (e) => {
    e.preventDefault();
    if (!text.trim() || !active) return;
    try {
      const { data } = await api.post(`/learning/chat/${active._id}`, { text: text.trim() });
      setMessages((prev) => [...prev, data]);
      setText('');
    } catch { toast.error('That message didn’t send. Please try again.'); }
  };

  const selectContact = (c) => { setActive(c); setMobilePage('chat'); };

  const chatPanel = (
    <div className={`flex-1 ${box} flex flex-col overflow-hidden`} style={{ minHeight: 440 }}>
      {!active ? (
        <div className="flex-1 flex items-center justify-center text-[14px] text-gray-700 p-8 text-center">
          Choose someone on the left to see your conversation.
        </div>
      ) : (
        <>
          <div className="px-4 py-3 border-b border-gray-900/10 flex items-center gap-2.5">
            {!fixedContact && (
              <button type="button" aria-label="Back to conversations" className="md:hidden w-9 h-9 -ml-2 flex items-center justify-center text-gray-700"
                onClick={() => setMobilePage('list')}>
                <ChevronLeft size={18} aria-hidden="true" />
              </button>
            )}
            <span className="w-8 h-8 rounded-full bg-paper-deep flex items-center justify-center text-gray-900 text-[13px] font-semibold shrink-0" aria-hidden="true">{initial(active.name)}</span>
            <span className="font-semibold text-gray-900 text-[15px]">{active.name}</span>
          </div>
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-2.5" aria-live="polite">
            {messages.length === 0 && <p className="text-[14px] text-gray-600">No messages yet. Say hello.</p>}
            {messages.map((m) => {
              const mine = String(m.sender?._id || m.sender) === String(userId);
              return (
                <div key={m._id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] px-3.5 py-2 text-[14.5px] leading-relaxed ${mine ? 'bg-gray-900 text-white' : 'bg-paper text-gray-900 border border-gray-900/10'}`}>
                    {m.text}
                  </div>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>
          <form onSubmit={send} className="p-3 border-t border-gray-900/10 flex gap-2">
            <label htmlFor="chat-text" className="sr-only">Message</label>
            <input id="chat-text" className={`${input} flex-1`} placeholder={`Message ${active.name?.split(' ')[0] || ''}`} value={text} onChange={(e) => setText(e.target.value)} />
            <button type="submit" disabled={!text.trim()} aria-label="Send"
              className="w-11 h-11 bg-gray-900 rounded-full flex items-center justify-center text-white hover:bg-green-700 transition-colors disabled:opacity-40 shrink-0">
              <Send size={15} aria-hidden="true" />
            </button>
          </form>
        </>
      )}
    </div>
  );

  if (fixedContact) return <div className="max-w-3xl">{chatPanel}</div>;

  return (
    <div className="flex flex-col md:flex-row gap-4 max-w-5xl" style={{ minHeight: 480 }}>
      <div className={`${mobilePage === 'chat' ? 'hidden md:flex' : 'flex'} flex-col md:w-60 md:shrink-0 ${box} overflow-y-auto`}>
        <p className={`${eyebrow} px-4 pt-4 pb-2`}>{role === 'tutor' ? 'Students' : 'Tutors'}</p>
        {contacts.length === 0 && <p className="text-[13px] text-gray-600 px-4 pb-4">No conversations yet.</p>}
        {contacts.map((c) => (
          <button key={c._id} type="button" onClick={() => selectContact(c)} aria-current={active?._id === c._id ? 'true' : undefined}
            className={`w-full text-left px-4 py-3 flex items-center gap-2.5 border-t border-gray-900/10 transition-colors ${active?._id === c._id ? 'bg-paper' : 'hover:bg-paper'}`}>
            <span className="w-8 h-8 rounded-full bg-paper-deep flex items-center justify-center text-gray-900 text-[13px] font-semibold shrink-0" aria-hidden="true">{initial(c.name)}</span>
            <span className="text-[14px] font-semibold text-gray-900 truncate">{c.name}</span>
          </button>
        ))}
      </div>
      <div className={`${mobilePage === 'list' ? 'hidden md:flex' : 'flex'} flex-1 flex-col`}>{chatPanel}</div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// PROGRESS + REPORTS
// ─────────────────────────────────────────────────────────────────────────────
function ReportItem({ r, role }) {
  return (
    <li className="py-5 border-b border-gray-900/15">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="font-display text-[1.3rem] leading-tight text-gray-900">{r.period}{r.subject ? `, ${r.subject}` : ''}</h3>
          <p className="text-[13px] text-gray-600">
            {[role === 'tutor' && r.student && r.student.name, r.tutor && `from ${r.tutor.name}`,
              r.attendance && `attended ${r.attendance.present} of ${r.attendance.total}`].filter(Boolean).join(' · ')}
          </p>
        </div>
        {r.avgScore != null && <span className="font-display text-[1.8rem] leading-none text-gray-900 tabular-nums">{r.avgScore}%</span>}
      </div>
      {r.summary && <p className="mt-3 text-[15px] text-gray-800 leading-relaxed max-w-[68ch]">{r.summary}</p>}
      {(r.strengths?.length > 0 || r.improvements?.length > 0) && (
        <div className="mt-4 grid sm:grid-cols-2 gap-x-8 gap-y-4">
          {r.strengths?.length > 0 && (
            <div>
              <p className={eyebrow}>Going well</p>
              <ul className="mt-1.5 list-disc pl-5 text-[14px] text-gray-800 space-y-0.5">{r.strengths.map((s, i) => <li key={i}>{s}</li>)}</ul>
            </div>
          )}
          {r.improvements?.length > 0 && (
            <div>
              <p className={eyebrow}>To work on</p>
              <ul className="mt-1.5 list-disc pl-5 text-[14px] text-gray-800 space-y-0.5">{r.improvements.map((s, i) => <li key={i}>{s}</li>)}</ul>
            </div>
          )}
        </div>
      )}
    </li>
  );
}

function ProgressTab({ role, userId, studentId }) {
  const targetId = studentId || userId;
  const [stats, setStats] = useState(null);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get(`/learning/stats/${targetId}`), api.get('/learning/reports')])
      .then(([s, r]) => {
        setStats(s.data);
        setReports(studentId ? r.data.filter((rep) => String(rep.student?._id || rep.student) === String(studentId)) : r.data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [targetId, studentId]);

  if (loading) return <Spinner />;

  return (
    <div className="space-y-10">
      {stats && <ProgressCharts stats={stats} />}
      <section className="max-w-3xl">
        <SectionTitle>Reports from the tutor</SectionTitle>
        {reports.length === 0 ? <p className="text-[14px] text-gray-700">No reports written yet.</p> : (
          <ul>{reports.map((r) => <ReportItem key={r._id} r={r} role={role} />)}</ul>
        )}
      </section>
    </div>
  );
}

const BLANK_REPORT = { subject: '', period: '', summary: '', avgScore: '', present: '', absent: '', total: '', strengths: '', improvements: '' };

function ReportsTab({ studentId, studentName }) {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(BLANK_REPORT);
  const [creating, setCreating] = useState(false);
  const set = (k) => (e) => setForm((p) => ({ ...p, [k]: e.target.value }));

  useEffect(() => {
    api.get('/learning/reports')
      .then((r) => setReports(r.data.filter((rep) => String(rep.student?._id || rep.student) === String(studentId))))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [studentId]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.period) return toast.error('Say which period the report covers.');
    setCreating(true);
    try {
      const payload = {
        student: studentId,
        subject: form.subject || undefined,
        period: form.period,
        summary: form.summary || undefined,
        avgScore: form.avgScore ? Number(form.avgScore) : undefined,
        attendance: (form.present || form.absent || form.total) ? {
          present: Number(form.present) || 0,
          absent:  Number(form.absent)  || 0,
          total:   Number(form.total)   || 0,
        } : undefined,
        strengths:    form.strengths    ? form.strengths.split('\n').filter(Boolean)    : undefined,
        improvements: form.improvements ? form.improvements.split('\n').filter(Boolean) : undefined,
      };
      const { data } = await api.post('/learning/reports', payload);
      setReports((prev) => [data, ...prev]);
      setForm(BLANK_REPORT);
      toast.success('Report saved. The family can see it now.');
    } catch { toast.error('We couldn’t save that report.'); }
    finally { setCreating(false); }
  };

  if (loading) return <Spinner />;

  return (
    <div className="space-y-10 max-w-3xl">
      <Panel title={`New report for ${studentName}`}>
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid sm:grid-cols-3 gap-3">
            <Field id="r-period" text="Period"><input id="r-period" className={input} placeholder="May 2026" value={form.period} onChange={set('period')} /></Field>
            <Field id="r-subject" text="Subject (optional)"><input id="r-subject" className={input} value={form.subject} onChange={set('subject')} /></Field>
            <Field id="r-score" text="Average score (%)"><input id="r-score" className={input} type="number" min="0" max="100" value={form.avgScore} onChange={set('avgScore')} /></Field>
          </div>
          <fieldset>
            <legend className={label}>Attendance</legend>
            <div className="grid grid-cols-3 gap-3">
              <input className={input} type="number" placeholder="Came" aria-label="Sessions attended" value={form.present} onChange={set('present')} />
              <input className={input} type="number" placeholder="Missed" aria-label="Sessions missed" value={form.absent} onChange={set('absent')} />
              <input className={input} type="number" placeholder="Total" aria-label="Total sessions" value={form.total} onChange={set('total')} />
            </div>
          </fieldset>
          <Field id="r-summary" text="How it’s going"><textarea id="r-summary" className={`${input} min-h-24`} value={form.summary} onChange={set('summary')} /></Field>
          <div className="grid sm:grid-cols-2 gap-3">
            <Field id="r-strengths" text="Going well" hint="One per line."><textarea id="r-strengths" className={`${input} min-h-20`} value={form.strengths} onChange={set('strengths')} /></Field>
            <Field id="r-improve" text="To work on" hint="One per line."><textarea id="r-improve" className={`${input} min-h-20`} value={form.improvements} onChange={set('improvements')} /></Field>
          </div>
          <button type="submit" disabled={creating} className={btn}>{creating ? 'Saving…' : 'Save report'}</button>
        </form>
      </Panel>

      <section>
        <SectionTitle>Earlier reports</SectionTitle>
        {reports.length === 0 ? <p className="text-[14px] text-gray-700">None yet for {studentName}.</p> : (
          <ul>{reports.map((r) => <ReportItem key={r._id} r={r} role="tutor" />)}</ul>
        )}
      </section>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// OVERVIEW TAB
// ─────────────────────────────────────────────────────────────────────────────
function OverviewTab({ role, userId, studentId, setTab }) {
  const targetId = studentId || userId;
  const [stats, setStats] = useState(null);
  const [notes, setNotes] = useState([]);
  const [quizzes, setQuizzes] = useState([]);

  useEffect(() => {
    api.get('/learning/notes').then((r) => {
      const list = Array.isArray(r.data) ? r.data : [];
      setNotes((studentId ? list.filter((n) => !n.student || String(n.student?._id || n.student) === String(studentId)) : list).slice(0, 4));
    }).catch(() => {});
    api.get('/learning/quizzes').then((r) => {
      setQuizzes((studentId ? r.data.filter((q) => !q.student || String(q.student?._id || q.student) === String(studentId)) : r.data).slice(0, 4));
    }).catch(() => {});
    if (targetId) api.get(`/learning/stats/${targetId}`).then((r) => setStats(r.data)).catch(() => {});
  }, [targetId, studentId]);

  const list = (items, empty, render, tabId, title) => (
    <Panel title={title} bodyClass="" action={<button type="button" onClick={() => setTab(tabId)} className={link}>See all <ArrowRight size={13} aria-hidden="true" /></button>}>
      {items.length === 0 ? <p className="px-5 py-6 text-[14px] text-gray-700">{empty}</p> : (
        <ul>{items.map((x) => <li key={x._id} className="px-5 py-3 border-b border-gray-900/10 last:border-0">{render(x)}</li>)}</ul>
      )}
    </Panel>
  );

  return (
    <div className="space-y-10">
      {stats && (
        <Figures items={[
          { label: 'Average quiz score', value: pct(stats.avgScore), onClick: () => setTab('progress') },
          { label: 'Quizzes taken', value: stats.quizzesAttempted || 0, onClick: () => setTab('quizzes') },
          { label: 'Notes shared', value: stats.notesCount || 0, onClick: () => setTab('notes') },
          { label: 'Sessions attended', value: stats.attendance?.total ? `${stats.attendance.present} of ${stats.attendance.total}` : '—' },
        ]} />
      )}

      <div className="grid lg:grid-cols-2 gap-5 items-start">
        {list(notes, role === 'tutor' ? 'No notes yet. Write one after your next lesson.' : 'No notes yet.',
          (n) => (<><p className="text-[14px] font-semibold text-gray-900">{n.title}</p>{n.subject && <p className="text-[12.5px] text-gray-600">{n.subject}</p>}</>),
          'notes', 'Latest notes')}
        {list(quizzes, 'No quizzes yet.',
          (q) => (<><p className="text-[14px] font-semibold text-gray-900">{q.title}</p><p className="text-[12.5px] text-gray-600">{plural(q.questions?.length || 0, 'question')}</p></>),
          'quizzes', 'Latest quizzes')}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// LIVE CLASS TAB
// ─────────────────────────────────────────────────────────────────────────────

// Extract roomId from a callLink (supports /learning?session= and legacy /classroom/)
function extractRoomId(callLink) {
  if (!callLink) return null;
  const s = callLink.match(/[?&]session=([^&]+)/);
  if (s) return s[1];
  const c = callLink.match(/\/classroom\/([^?#]+)/);
  if (c) return c[1];
  return null;
}

const fileKind = (name = '') => {
  const ext = name.split('.').pop().toLowerCase();
  if (ext === 'pdf') return 'PDF';
  if (['doc', 'docx'].includes(ext)) return 'Word';
  if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext)) return 'Image';
  if (['mp4', 'mov', 'avi'].includes(ext)) return 'Video';
  return ext.toUpperCase() || 'File';
};

function LiveFilesPanel({ roomId, role }) {
  const [files, setFiles]       = useState([]);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef(null);

  useEffect(() => {
    if (!roomId) return;
    api.get(`/classroom/${roomId}`).then(({ data }) => setFiles(data.room?.sharedFiles || [])).catch(() => {});
  }, [roomId]);

  const handleUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    try {
      const form = new FormData();
      form.append('file', file);
      const { data } = await api.post(`/classroom/${roomId}/files`, form, { headers: { 'Content-Type': 'multipart/form-data' } });
      setFiles(data.room?.sharedFiles || []);
      toast.success('Shared with the class');
    } catch { toast.error('That upload didn’t work.'); }
    finally { setUploading(false); }
  };

  return (
    <div className="flex flex-col h-full">
      {role === 'tutor' && (
        <div className="shrink-0 pb-3 border-b border-gray-900/10">
          <input type="file" ref={fileRef} className="hidden" onChange={handleUpload} aria-label="Share a file" />
          <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading} className={`${btnSm} w-full`}>
            {uploading ? 'Uploading…' : 'Share a file with the class'}
          </button>
        </div>
      )}
      <ul className="flex-1 overflow-y-auto pt-2">
        {files.length === 0 ? (
          <li className="text-[14px] text-gray-700 py-6">Nothing shared yet.</li>
        ) : files.map((f, i) => (
          <li key={i} className="border-b border-gray-900/10">
            <a href={f.fileUrl} target="_blank" rel="noreferrer" className="group flex items-center gap-3 py-2.5">
              <span className="w-12 text-[11px] font-semibold uppercase tracking-[0.08em] text-gray-600 shrink-0">{fileKind(f.name)}</span>
              <span className="flex-1 min-w-0">
                <span className="block text-[14px] font-semibold text-gray-900 truncate group-hover:underline">{f.name}</span>
                {f.uploadedBy && <span className="block text-[12px] text-gray-600">{f.uploadedBy}</span>}
              </span>
              <Download size={14} className="text-gray-500 group-hover:text-gray-900 shrink-0" aria-hidden="true" />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

function LiveHomeworkPanel({ roomId, role, userId }) {
  const [homeworks, setHomeworks]   = useState([]);
  const [loading, setLoading]       = useState(true);
  const [creating, setCreating]     = useState(false);
  const [form, setForm]             = useState({ title: '', description: '', dueDate: '' });

  const load = useCallback(async () => {
    if (!roomId) return;
    setLoading(true);
    try {
      const { data } = await api.get(`/homework?roomId=${roomId}`);
      setHomeworks(data.homeworks || []);
    } catch { /* silent */ }
    finally { setLoading(false); }
  }, [roomId]);

  useEffect(() => { load(); }, [load]);

  const createHw = async (e) => {
    e.preventDefault();
    if (!form.title) return toast.error('Give the homework a title.');
    setCreating(true);
    try {
      await api.post('/homework', { ...form, roomId });
      setForm({ title: '', description: '', dueDate: '' });
      toast.success('Homework set');
      load();
    } catch { toast.error('We couldn’t set that homework.'); }
    finally { setCreating(false); }
  };

  const submitHw = async (hwId, text) => {
    try {
      await api.patch(`/homework/${hwId}/submit`, { submission: { text } });
      toast.success('Handed in');
      load();
    } catch { toast.error('That didn’t send. Please try again.'); }
  };

  const gradeHw = async (hwId, score, feedback) => {
    try {
      await api.patch(`/homework/${hwId}/grade`, { grade: { score, feedback } });
      toast.success('Marked');
      load();
    } catch { toast.error('We couldn’t save that mark.'); }
  };

  if (loading) return <Loading />;

  return (
    <div className="flex flex-col gap-4 h-full overflow-y-auto">
      {role === 'tutor' && (
        <form onSubmit={createHw} className="space-y-2 pb-4 border-b border-gray-900/10 shrink-0">
          <p className="text-[13px] font-semibold text-gray-900">Set homework</p>
          <input className={input} placeholder="Title" aria-label="Homework title" value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} />
          <textarea rows={2} className={`${input} resize-none`} placeholder="Instructions (optional)" aria-label="Instructions" value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} />
          <input type="date" className={input} aria-label="Due date" value={form.dueDate} onChange={(e) => setForm((p) => ({ ...p, dueDate: e.target.value }))} />
          <button type="submit" disabled={creating} className={`${btnSm} w-full`}>{creating ? 'Setting…' : 'Set homework'}</button>
        </form>
      )}
      {homeworks.length === 0 && <p className="text-[14px] text-gray-700">No homework yet.</p>}
      <ul className="space-y-3">
        {homeworks.map((hw) => <HwCard key={hw._id} hw={hw} role={role} userId={userId} onSubmit={submitHw} onGrade={gradeHw} />)}
      </ul>
    </div>
  );
}

const HW_STATUS = { assigned: { status: 'pending', label: 'To do' }, submitted: { status: 'in-review', label: 'Handed in' }, graded: { status: 'completed', label: 'Marked' } };

function HwCard({ hw, role, onSubmit, onGrade }) {
  const [submitting, setSubmitting] = useState(false);
  const [grading, setGrading]       = useState(false);
  const [text, setText]             = useState('');
  const [score, setScore]           = useState('');
  const [feedback, setFeedback]     = useState('');
  const st = HW_STATUS[hw.status] || { status: hw.status, label: hw.status };

  return (
    <li className="border border-gray-900/10 p-3.5 space-y-2">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[14px] font-semibold text-gray-900">{hw.title}</p>
        <StatusText status={st.status} label={st.label} />
      </div>
      {hw.description && <p className="text-[13px] text-gray-700">{hw.description}</p>}
      {hw.dueDate && <p className="text-[12.5px] text-gray-600">Due {fmt(hw.dueDate)}</p>}

      {role === 'student' && hw.status === 'assigned' && (
        <div className="space-y-2 pt-1">
          <textarea rows={2} className={`${input} resize-none`} placeholder="Your answer" aria-label="Your answer" value={text} onChange={(e) => setText(e.target.value)} />
          <button type="button" disabled={submitting || !text} onClick={async () => { setSubmitting(true); await onSubmit(hw._id, text); setSubmitting(false); }} className={`${btnSm} w-full`}>
            {submitting ? 'Handing in…' : 'Hand in'}
          </button>
        </div>
      )}

      {hw.submission?.text && <Note from="Answer">{hw.submission.text}</Note>}

      {role === 'tutor' && hw.status === 'submitted' && (
        <div className="space-y-2 pt-1">
          <input type="number" min={0} max={100} placeholder="Mark out of 100" aria-label="Mark out of 100" className={input} value={score} onChange={(e) => setScore(e.target.value)} />
          <input placeholder="Comment (optional)" aria-label="Comment" className={input} value={feedback} onChange={(e) => setFeedback(e.target.value)} />
          <button type="button" disabled={grading || !score} onClick={async () => { setGrading(true); await onGrade(hw._id, Number(score), feedback); setGrading(false); }} className={`${btnSm} w-full`}>
            {grading ? 'Saving…' : 'Save mark'}
          </button>
        </div>
      )}

      {hw.grade?.score != null && (
        <p className="text-[14px] text-gray-900"><span className="font-semibold">{hw.grade.score}/100</span>{hw.grade.feedback && <span className="text-gray-700"> · {hw.grade.feedback}</span>}</p>
      )}
    </li>
  );
}

function LiveSessionView({ session, role, roomId, onLeave }) {
  const [panel, setPanel] = useState('board');

  const subject     = session.notes?.match(/Subject: ([^|]+)/)?.[1]?.trim() || session.notes?.slice(0, 50) || 'Live class';
  const tutorName   = session.notes?.match(/Tutor: ([^|]+)/)?.[1]?.trim();
  const studentName = session.user?.name || session.name || 'Student';
  const counterpart = role === 'student' ? tutorName : studentName;

  const jitsiRoom = `NaijaOverseas-${roomId.replace(/[^a-zA-Z0-9]/g, '-')}`;
  const jitsiUrl  = `https://meet.jit.si/${jitsiRoom}`;

  return (
    <div className="flex flex-col gap-4 h-full">
      <div className="flex items-center gap-4 bg-gray-950 text-white px-5 py-3 flex-wrap">
        <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse shrink-0" aria-hidden="true" />
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-[15px] truncate">{subject}</p>
          {counterpart && <p className="text-white/70 text-[13px] truncate">with {counterpart}{session.timeSlot ? ` · ${session.timeSlot}` : ''}</p>}
        </div>
        <span className="text-white/80 [&_span]:text-white/80"><ClassCountdown date={session.date} timeSlot={session.timeSlot} /></span>
        <button type="button" onClick={onLeave} className="min-h-9 px-4 rounded-full border border-white/40 text-white text-[13px] font-semibold hover:bg-white hover:text-gray-900 transition-colors shrink-0">
          Leave class
        </button>
      </div>

      <div className="flex flex-col xl:flex-row gap-4 flex-1 min-h-0">
        <div className="xl:flex-1 min-w-0">
          <div className="relative bg-gray-950 overflow-hidden" style={{ paddingBottom: '56.25%' }}>
            <iframe src={jitsiUrl} allow="camera; microphone; fullscreen; display-capture; autoplay" className="absolute inset-0 w-full h-full border-0" title="Live class video" />
          </div>
          <p className="text-[12px] text-gray-600 mt-1.5">Video by Jitsi Meet · room {jitsiRoom}</p>
        </div>

        <div className="xl:w-80 flex flex-col min-h-0">
          <div className="mb-3 shrink-0">
            <FilterTabs value={panel} onChange={setPanel} label="Class tools" options={[['board', 'Whiteboard'], ['files', 'Files'], ['homework', 'Homework']]} />
          </div>
          <div className={`flex-1 min-h-0 ${box} overflow-hidden`} style={{ height: '420px' }}>
            {panel === 'board' && <LiveWhiteboard roomId={roomId} isTutor={role === 'tutor'} />}
            {panel === 'files' && <div className="p-4 h-full overflow-y-auto"><LiveFilesPanel roomId={roomId} role={role} /></div>}
            {panel === 'homework' && <div className="p-4 h-full overflow-y-auto"><LiveHomeworkPanel roomId={roomId} role={role} /></div>}
          </div>
        </div>
      </div>
    </div>
  );
}

function SessionScheduleView({ sessions, role, onEnterSession }) {
  const upcoming = sessions
    .filter((s) => s.status === 'confirmed')
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .slice(0, 5);

  return (
    <div className="space-y-10 max-w-5xl">
      <TodayScheduleBanner sessions={sessions} role={role} />

      <div className="grid lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] gap-8 items-start">
        <section>
          <SectionTitle>Coming up</SectionTitle>
          {upcoming.length === 0 ? (
            <Empty text="No confirmed classes yet.">{role === 'student' ? 'Classes show up here once your tutor confirms them.' : 'Classes show up here once you confirm a booking.'}</Empty>
          ) : (
            <ul className={box}>
              {upcoming.map((s) => {
                const subject = s.notes?.match(/Subject: ([^|]+)/)?.[1]?.trim() || s.notes?.slice(0, 40) || 'Tutoring session';
                const tutorName = s.notes?.match(/Tutor: ([^|]+)/)?.[1]?.trim();
                const counterpart = role === 'student' ? tutorName : (s.user?.name || s.name || 'Student');
                const roomId = extractRoomId(s.callLink);
                const d = new Date(s.date);
                return (
                  <li key={s._id} className="px-5 py-4 flex items-center gap-4 border-b border-gray-900/10 last:border-0">
                    <div className="w-12 shrink-0 text-center">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-gray-600">{d.toLocaleDateString('en-GB', { month: 'short' })}</p>
                      <p className="font-display text-[1.7rem] leading-none text-gray-900">{d.getDate()}</p>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[14px] font-semibold text-gray-900 truncate">{subject}{counterpart ? <span className="font-normal text-gray-700"> with {counterpart}</span> : null}</p>
                      <p className="text-[13px] text-gray-600">{s.timeSlot} · <ClassCountdown date={s.date} timeSlot={s.timeSlot} /></p>
                    </div>
                    {roomId && <button type="button" onClick={() => onEnterSession(s, roomId)} className={btnSm}>Go in</button>}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section>
          <h2 className={eyebrow}>How live classes work</h2>
          <ol className="mt-3 border-t border-gray-900">
            {[
              'Book a session with a tutor.',
              'Once it’s confirmed, it shows up here.',
              'Come in up to 10 minutes before the start time.',
              'Video, whiteboard, files and homework are all in the one room.',
            ].map((t, i) => (
              <li key={t} className="flex gap-3 py-3 border-b border-gray-900/15 text-[14px] text-gray-800">
                <span className="font-display text-[1.2rem] leading-none text-gray-500 w-4 tabular-nums">{i + 1}</span>{t}
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}

function LiveClassTab({ role }) {
  const [searchParams] = useSearchParams();
  const sessionParam   = searchParams.get('session');

  const [sessions,      setSessions]      = useState([]);
  const [loading,       setLoading]       = useState(true);
  const [activeSession, setActiveSession] = useState(null);
  const [activeRoomId,  setActiveRoomId]  = useState(null);

  useEffect(() => {
    const endpoint = role === 'tutor' ? '/tutors/me/bookings' : '/bookings/my?service=tutoring-session';
    api.get(endpoint)
      .then(({ data }) => {
        const all = (data.bookings || []).filter((b) => b.status === 'confirmed');
        setSessions(all);
        // Auto-enter session if ?session= param is present in URL
        if (sessionParam) {
          const match = all.find((b) => extractRoomId(b.callLink) === sessionParam);
          if (match) setActiveSession(match);
          setActiveRoomId(sessionParam); // no matching booking = ad-hoc room
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [role, sessionParam]);

  if (loading) return <Spinner />;

  if (activeRoomId) {
    return (
      <LiveSessionView
        session={activeSession || { date: new Date().toISOString(), timeSlot: '', notes: 'Open class', name: '' }}
        role={role}
        roomId={activeRoomId}
        onLeave={() => { setActiveSession(null); setActiveRoomId(null); }}
      />
    );
  }

  return <SessionScheduleView sessions={sessions} role={role} onEnterSession={(s, id) => { setActiveSession(s); setActiveRoomId(id); }} />;
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN COMPONENT
// ─────────────────────────────────────────────────────────────────────────────
export default function LearningDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState('overview');
  const [selectedStudent, setSelectedStudent] = useState(null); // tutor only
  const [searchParams] = useSearchParams();

  const role = user?.role || 'student';
  const userId = user?._id || user?.id;
  const tabs = role === 'tutor' ? TUTOR_TABS : role === 'parent' ? PARENT_TABS : STUDENT_TABS;
  const isTutorWithStudent = role === 'tutor' && selectedStudent;

  // Auto-switch to Live Class tab when ?session= param is in the URL
  useEffect(() => {
    if (searchParams.get('session')) setTab('liveclass');
  }, [searchParams]);

  const handleLogout = () => { logout(); navigate('/'); };

  const renderTab = () => {
    const sid = selectedStudent?._id;
    const sname = selectedStudent?.name;
    switch (tab) {
      case 'overview':   return <OverviewTab role={role} userId={userId} studentId={sid} setTab={setTab} />;
      case 'liveclass':  return <LiveClassTab role={role} />;
      case 'notes':      return <NotesTab role={role} studentId={sid} />;
      case 'quizzes':    return <QuizzesTab role={role} studentId={sid} />;
      case 'chat':       return <ChatTab role={role} userId={userId} fixedContact={isTutorWithStudent ? selectedStudent : undefined} />;
      case 'progress':   return <ProgressTab role={role} userId={userId} studentId={sid} />;
      case 'reports':    return isTutorWithStudent ? <ReportsTab studentId={sid} studentName={sname} /> : null;
      default:           return null;
    }
  };

  const dashLink = role === 'tutor' ? '/dashboard/tutor' : role === 'parent' ? '/dashboard/parent' : '/dashboard/student';

  const pick = (id) => {
    if (id === '__students') { setSelectedStudent(null); setTab('overview'); return; }
    setTab(id);
  };
  const live = tabs.find((t) => t.id === 'liveclass') || { id: 'liveclass', label: 'Live class', icon: Radio };
  const studyTabs = tabs.filter((t) => t.id !== 'liveclass');
  const sections = [
    { items: [{ ...live, label: 'Live class' }] },
    role === 'tutor'
      ? { label: isTutorWithStudent ? selectedStudent.name : 'Students', items: [
          { id: '__students', label: isTutorWithStudent ? 'All students' : 'Choose a student', icon: Users },
          ...(isTutorWithStudent ? studyTabs : []),
        ] }
      : { label: 'Learning', items: studyTabs },
    { label: 'Account', items: [
      { label: 'Back to my dashboard', icon: LayoutDashboard, to: dashLink },
      { label: 'Back to the site', icon: ArrowRight, to: '/' },
    ] },
  ];
  const pickingStudent = role === 'tutor' && !selectedStudent && tab !== 'liveclass';
  const activeId = pickingStudent ? '__students' : tab;
  const tabLabel = tabs.find((t) => t.id === tab)?.label || 'Learning hub';
  const title = pickingStudent ? 'Your students'
    : isTutorWithStudent && tab === 'overview' ? selectedStudent.name
    : tab === 'overview' ? 'Learning hub'
    : tabLabel;
  const subtitle = pickingStudent
    ? 'Notes, quizzes, chat and progress for each student you teach.'
    : isTutorWithStudent ? `Working with ${selectedStudent.name}.`
    : tab === 'liveclass' ? 'Your video classroom, whiteboard and homework.'
    : role === 'parent' ? 'Notes, quizzes and reports from your child’s tutor.'
    : 'Notes, practice quizzes and messages from your tutor.';

  return (
    <DashboardShell
      portal="Learning hub"
      sections={sections}
      activeId={activeId}
      onSelect={pick}
      user={user}
      onLogout={handleLogout}
      title={title}
      subtitle={subtitle}
      actions={isTutorWithStudent && (
        <button type="button" onClick={() => pick('__students')} className="inline-flex items-center gap-1 min-h-10 text-[14px] font-semibold text-gray-900 underline underline-offset-4 decoration-1">
          <ChevronLeft size={15} aria-hidden="true" /> All students
        </button>
      )}
      wide={tab === 'liveclass'}
    >
      {pickingStudent ? <StudentPicker onSelect={(s) => { setSelectedStudent(s); setTab('overview'); }} /> : renderTab()}
    </DashboardShell>
  );
}
