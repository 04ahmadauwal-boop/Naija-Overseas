import { useState, useEffect, useCallback } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { initializePaystack } from '../../utils/paystack';
import { ChevronLeft, ChevronRight, CheckCircle, ArrowRight } from 'lucide-react';
import { pillPrimary, pillOutline, textLink } from '../../components/Editorial';
import {
  CheckoutShell, TutorSummary, CheckoutSteps, StepHead, StatusScreen,
  choice, primaryBtn, eyebrow,
} from '../../components/Checkout';

const OPTION_LABELS = ['A', 'B', 'C', 'D', 'E'];

const DAYS   = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June',
                'July', 'August', 'September', 'October', 'November', 'December'];

// Steps: 1=date · 2=time · 3=quiz · 4=confirm+pay · 5=success

export default function BookSession() {
  const { tutorId } = useParams();
  const [searchParams] = useSearchParams();
  const { user, loading: authLoading } = useAuth();
  const studentTz = Intl.DateTimeFormat().resolvedOptions().timeZone;

  const [tutor,  setTutor]  = useState(null);
  const [avail,  setAvail]  = useState(null);
  const [step,   setStep]   = useState(1);

  // Calendar navigation
  const now = new Date();
  const [viewYear,  setViewYear]  = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth() + 1);

  // Availability
  const [availDates,   setAvailDates]   = useState(new Set());
  const [datesLoading, setDatesLoading] = useState(false);

  // Selected date & slots
  const [selectedDate, setSelectedDate] = useState(null);
  const [slots,        setSlots]        = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState(null);

  // Quiz state
  const [selectedSubject, setSelectedSubject] = useState(''); // subject student picks before quiz starts
  const [apiQuestions,    setApiQuestions]    = useState([]);  // fetched from server, no correctIndex
  const [quizLoading,     setQuizLoading]     = useState(false);
  const [currentQIdx,     setCurrentQIdx]     = useState(0);
  const [answers,         setAnswers]         = useState({});  // { [questionId]: chosenIndex }
  const [quizAnswers,     setQuizAnswers]      = useState([]); // [{questionId, chosenIndex}] built on complete

  // Booking state
  const [notes,      setNotes]      = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [hasExistingTrial, setHasExistingTrial] = useState(false);
  const [trialCheckDone,   setTrialCheckDone]   = useState(false);

  useEffect(() => {
    api.get(`/tutors/${tutorId}`)
      .then(({ data }) => setTutor(data.tutor || data.profile))
      .catch(() => {});
    api.get(`/schedule/availability/${tutorId}`)
      .then(({ data }) => setAvail(data.availability))
      .catch(() => {});
  }, [tutorId]);

  // Check for existing discounted session
  useEffect(() => {
    if (!user) return;
    api.get('/bookings/my?service=tutoring-session')
      .then(({ data }) => {
        const already = (data.bookings || []).some(b =>
          (b.tutorId?._id?.toString() || b.tutorId?.toString()) === tutorId &&
          b.isTrial && b.status !== 'cancelled'
        );
        setHasExistingTrial(already);
      })
      .catch(() => {})
      .finally(() => setTrialCheckDone(true));
  }, [user, tutorId]);

  // When entering step 3: pre-fill subject from URL param if present
  useEffect(() => {
    if (step !== 3 || !tutor) return;
    const urlSubject = searchParams.get('subject');
    if (urlSubject && !selectedSubject) setSelectedSubject(urlSubject);
    else if (!selectedSubject && tutor.subjects?.length === 1) setSelectedSubject(tutor.subjects[0]);
  }, [step, tutor]); // eslint-disable-line react-hooks/exhaustive-deps

  // Fetch questions once a subject is selected (and we're on step 3)
  useEffect(() => {
    if (step !== 3 || !selectedSubject || !tutorId) return;
    setApiQuestions([]);
    setCurrentQIdx(0);
    setAnswers({});
    setQuizLoading(true);
    api.get(`/tutor-quiz/${tutorId}`, { params: { subject: selectedSubject } })
      .then(({ data }) => {
        const qs = data.questions || [];
        setApiQuestions(qs);
        if (qs.length === 0) setStep(4); // auto-skip if no questions for this subject
      })
      .catch(() => setStep(4))
      .finally(() => setQuizLoading(false));
  }, [step, selectedSubject, tutorId]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadDates = useCallback(async (y, m) => {
    setDatesLoading(true);
    try {
      const month = `${y}-${String(m).padStart(2, '0')}`;
      const { data } = await api.get(`/schedule/available-dates/${tutorId}`, { params: { month } });
      setAvailDates(new Set(data.availableDates || []));
    } catch {
      setAvailDates(new Set());
    } finally {
      setDatesLoading(false);
    }
  }, [tutorId]);

  useEffect(() => { loadDates(viewYear, viewMonth); }, [viewYear, viewMonth, loadDates]);

  useEffect(() => {
    if (!selectedDate) return;
    setSlotsLoading(true);
    api.get(`/schedule/slots/${tutorId}`, { params: { date: selectedDate, timezone: studentTz } })
      .then(({ data }) => setSlots(data.slots || []))
      .catch(() => setSlots([]))
      .finally(() => setSlotsLoading(false));
  }, [selectedDate, tutorId, studentTz]);

  const prevMonth = () => {
    if (viewMonth === 1) { setViewMonth(12); setViewYear(y => y - 1); }
    else setViewMonth(m => m - 1);
  };
  const nextMonth = () => {
    if (viewMonth === 12) { setViewMonth(1); setViewYear(y => y + 1); }
    else setViewMonth(m => m + 1);
  };

  const handleDateSelect = (dateStr) => {
    if (!availDates.has(dateStr)) return;
    setSelectedDate(dateStr);
    setSelectedSlot(null);
    setStep(2);
  };

  const quizSubject = selectedSubject;

  // Pricing
  const discountPct      = tutor?.trialDiscountPercent ?? 50;
  const sessionMins      = avail?.sessionDuration || 60;
  const hourlyRate       = tutor?.hourlyRateNaira || 0;
  const discountedAmount = hourlyRate > 0
    ? Math.round(hourlyRate * (1 - discountPct / 100) * (sessionMins / 60))
    : 0;
  const fullSessionPrice = hourlyRate > 0
    ? Math.round(hourlyRate * (sessionMins / 60))
    : 0;

  const handlePayAndBook = () => {
    if (discountedAmount === 0) { doBook(null, 0); return; }
    initializePaystack({
      email: user.email,
      amount: discountedAmount,
      metadata: { tutorId, slotUTC: selectedSlot?.utc, name: user.name },
      onSuccess: (reference) => doBook(reference, discountedAmount),
      onClose: () => toast.error('Payment was not completed.'),
    });
  };

  const doBook = async (paymentRef, paidAmount) => {
    setSubmitting(true);
    try {
      await api.post('/schedule/book', {
        tutorId,
        slotUTC:    selectedSlot.utc,
        timezone:   studentTz,
        notes,
        recurrence: 'none',
        isTrial:    true,
        paymentRef,
        paidAmount,
        quizAnswers,
        quizSubject,
      });
      setStep(5);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Booking failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const firstDay    = new Date(viewYear, viewMonth - 1, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth, 0).getDate();
  const todayStr    = now.toISOString().split('T')[0];
  const tutorName   = tutor?.displayName || tutor?.name || 'Tutor';

  const profileUrl  = `/tutors/${tutorId}`;
  const prettyDate  = selectedDate
    ? new Date(selectedDate + 'T12:00:00Z').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
    : null;
  const slotTime    = selectedSlot?.studentTime || selectedSlot?.tutorTime;

  // ── Auth gate ────────────────────────────────────────────────────────────────
  if (!authLoading && !user) {
    return (
      <StatusScreen label="First session" title="Sign in to book."
        actions={<>
          <Link to={`/login?redirect=/book/${tutorId}`} className={pillPrimary}>Log in</Link>
          <Link to={`/register?redirect=/book/${tutorId}`} className={pillOutline}>Create a free account</Link>
          <Link to={profileUrl} className={`${textLink} text-gray-900`}>Back to the profile</Link>
        </>}>
        <p>You need a free account to book a session with {tutor ? <strong className="text-gray-900">{tutorName}</strong> : 'this tutor'}. It takes under a minute.</p>
      </StatusScreen>
    );
  }

  if (authLoading) {
    return <div className="min-h-screen bg-paper" aria-busy="true"><p className="sr-only">Loading…</p></div>;
  }

  if (trialCheckDone && hasExistingTrial) {
    return (
      <StatusScreen label="First session" title="You have used your first-session discount."
        actions={<>
          <Link to={`/subscribe/${tutorId}`} className={pillPrimary}>Subscribe to weekly sessions <ArrowRight size={16} aria-hidden="true" /></Link>
          <Link to={profileUrl} className={`${textLink} text-gray-900`}>Back to the profile</Link>
        </>}>
        <p>You already booked a discounted session with <strong className="text-gray-900">{tutorName}</strong>. To keep learning together, choose a weekly plan.</p>
      </StatusScreen>
    );
  }

  const summaryRows = [
    ['Session', `${sessionMins} minutes, online`],
    prettyDate && ['Date', prettyDate],
    slotTime && ['Time', slotTime],
    quizSubject && ['Subject', quizSubject],
  ].filter(Boolean);

  return (
    <CheckoutShell backTo={profileUrl} backLabel="Back to profile"
      aside={
        <TutorSummary tutor={tutor} label="First session with" rows={summaryRows}
          total={hourlyRate > 0
            ? { label: 'You pay today', value: `₦${discountedAmount.toLocaleString()}`, note: `${discountPct}% off the usual ₦${fullSessionPrice.toLocaleString()}` }
            : { label: 'First session', value: `${discountPct}% off`, note: 'Your tutor confirms the price' }} />
      }>

      {step < 5 && <CheckoutSteps steps={['Date', 'Time', 'Quiz', 'Confirm']} step={step} />}

      {/* ── STEP 1: Date ─────────────────────────────────────────── */}
      {step === 1 && (
        <section>
          <StepHead title="Choose a date" intro="Dates you can book have a box around them. You can change your choice before you pay." />
          <div className="max-w-md">
            <div className="flex items-center justify-between mb-4">
              <button type="button" onClick={prevMonth} aria-label="Previous month"
                className="w-11 h-11 rounded-full border border-gray-900/25 flex items-center justify-center hover:border-gray-900 transition-colors">
                <ChevronLeft size={17} />
              </button>
              <span className="font-display text-[1.4rem] text-gray-900" aria-live="polite">{MONTHS[viewMonth - 1]} {viewYear}</span>
              <button type="button" onClick={nextMonth} aria-label="Next month"
                className="w-11 h-11 rounded-full border border-gray-900/25 flex items-center justify-center hover:border-gray-900 transition-colors">
                <ChevronRight size={17} />
              </button>
            </div>
            <div className="grid grid-cols-7 gap-1.5 mb-1.5" aria-hidden="true">
              {DAYS.map(d => <div key={d} className="text-center text-[11px] font-semibold uppercase tracking-[0.1em] text-gray-600 py-1">{d}</div>)}
            </div>
            <div className={`grid grid-cols-7 gap-1.5 ${datesLoading ? 'opacity-50' : ''}`} aria-busy={datesLoading}>
              {Array.from({ length: firstDay }).map((_, i) => <div key={`e${i}`} />)}
              {Array.from({ length: daysInMonth }).map((_, i) => {
                const d       = i + 1;
                const dateStr = `${viewYear}-${String(viewMonth).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
                const open    = availDates.has(dateStr) && dateStr > todayStr;
                const isSel   = dateStr === selectedDate;
                return (
                  <button key={d} type="button" onClick={() => handleDateSelect(dateStr)}
                    disabled={!open || datesLoading} aria-pressed={isSel}
                    aria-label={`${d} ${MONTHS[viewMonth - 1]}${open ? ', available' : ', unavailable'}`}
                    className={`aspect-square flex items-center justify-center text-[15px] tabular-nums ${choice(isSel, !open)} ${open && !isSel ? 'font-semibold' : ''}`}>
                    {d}
                  </button>
                );
              })}
            </div>
            <p className="mt-4 text-[13px] text-gray-600">
              {datesLoading ? 'Loading availability…' : `Times are shown in your time zone (${studentTz}).`}
            </p>
            {!datesLoading && availDates.size === 0 && (
              <p className="mt-2 text-[15px] text-gray-800">No open dates this month. <button type="button" onClick={nextMonth} className="font-semibold underline underline-offset-4">Try next month</button>.</p>
            )}
          </div>
        </section>
      )}

      {/* ── STEP 2: Time ─────────────────────────────────────────── */}
      {step === 2 && (
        <section>
          <StepHead onBack={() => setStep(1)} backLabel="Change date" title={prettyDate} intro={`Times in ${studentTz}. Pick the one that suits you.`} />
          {slotsLoading ? (
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-w-xl" aria-busy="true">
              {Array.from({ length: 8 }).map((_, i) => <div key={i} className="h-12 skeleton-shimmer" />)}
            </div>
          ) : slots.filter(s => !s.booked).length === 0 ? (
            <div>
              <p className="text-[16px] text-gray-800">Every time on this day is booked.</p>
              <button type="button" onClick={() => setStep(1)} className={`${textLink} text-gray-900`}>Choose another date</button>
            </div>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-w-xl">
              {slots.map(slot =>
                slot.booked ? (
                  <span key={slot.utc} className="h-12 flex flex-col items-center justify-center border border-dashed border-gray-900/20 text-gray-400 select-none">
                    <span className="text-[13px] line-through">{slot.studentTime || slot.tutorTime}</span>
                    <span className="text-[11px]">Booked</span>
                  </span>
                ) : (
                  <button key={slot.utc} type="button" aria-pressed={selectedSlot?.utc === slot.utc}
                    onClick={() => { setSelectedSlot(slot); setStep(3); }}
                    className={`h-12 text-[15px] font-semibold tabular-nums ${choice(selectedSlot?.utc === slot.utc)}`}>
                    {slot.studentTime || slot.tutorTime}
                  </button>
                )
              )}
            </div>
          )}
        </section>
      )}

      {/* ── STEP 3: Quiz ─────────────────────────────────────────── */}
      {step === 3 && (
        <section>
          <StepHead
            onBack={() => {
              if (!selectedSubject || (!apiQuestions.length && !quizLoading)) setStep(2);
              else if (currentQIdx === 0) {
                if (tutor?.subjects?.length > 1) { setSelectedSubject(''); setApiQuestions([]); }
                else setStep(2);
              } else setCurrentQIdx(i => i - 1);
            }}
            backLabel={currentQIdx > 0 ? `Question ${currentQIdx}` : 'Back'}
            title="A quick quiz"
            intro="A few questions so your tutor knows where to focus. Only your tutor sees the answers. You won’t get a score." />

          {!selectedSubject && tutor?.subjects?.length > 1 ? (
            <fieldset>
              <legend className={`${eyebrow} mb-3`}>Which subject do you need help with?</legend>
              <div className="grid sm:grid-cols-2 gap-2 max-w-xl">
                {tutor.subjects.map(s => (
                  <button key={s} type="button" onClick={() => setSelectedSubject(s)}
                    className={`min-h-12 px-4 py-3 text-left text-[15px] font-semibold ${choice(false)}`}>
                    {s}
                  </button>
                ))}
              </div>
            </fieldset>
          ) : quizLoading ? (
            <p className="text-[15px] text-gray-700" aria-busy="true">Loading {selectedSubject} questions…</p>
          ) : apiQuestions.length === 0 ? (
            <div>
              <p className="text-[16px] text-gray-800">{tutorName} has not set questions for {selectedSubject} yet.</p>
              <button type="button" onClick={() => setStep(4)} className={`${textLink} text-gray-900`}>Continue to booking</button>
            </div>
          ) : (() => {
            const q = apiQuestions[currentQIdx];
            const last = currentQIdx === apiQuestions.length - 1;
            const answered = answers[q?._id] !== undefined;
            return (
              <div className="max-w-2xl">
                <div className="flex items-center justify-between text-[13px] text-gray-600 mb-2">
                  <span>Question {currentQIdx + 1} of {apiQuestions.length}{q.topic ? ` · ${q.topic}` : ''}</span>
                  <span>{Object.keys(answers).length} answered</span>
                </div>
                <div className="h-1 bg-gray-900/10 mb-6" role="progressbar" aria-valuemin={0} aria-valuemax={apiQuestions.length} aria-valuenow={Object.keys(answers).length}>
                  <div className="h-full bg-gray-900 transition-all duration-300"
                    style={{ width: `${((currentQIdx + (answered ? 1 : 0)) / apiQuestions.length) * 100}%` }} />
                </div>

                <fieldset>
                  <legend className="font-display text-[1.45rem] sm:text-[1.65rem] leading-snug text-gray-900">{q.question}</legend>
                  <div className="mt-5 space-y-2">
                    {q.options.map((opt, oi) => {
                      const chosen = answers[q._id] === oi;
                      return (
                        <button key={oi} type="button" aria-pressed={chosen}
                          onClick={() => setAnswers(prev => ({ ...prev, [q._id]: oi }))}
                          className={`w-full min-h-12 flex items-center gap-4 px-4 py-3 text-left text-[15px] ${choice(chosen)}`}>
                          <span className={`w-7 h-7 rounded-full border flex items-center justify-center text-[13px] font-semibold shrink-0 ${chosen ? 'border-white/60' : 'border-gray-900/30'}`}>
                            {OPTION_LABELS[oi]}
                          </span>
                          <span className="leading-snug">{opt}</span>
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
                  <button type="button" disabled={!answered}
                    onClick={() => {
                      if (!last) { setCurrentQIdx(i => i + 1); return; }
                      setQuizAnswers(apiQuestions.map(qq => ({ questionId: qq._id, chosenIndex: answers[qq._id] })));
                      setStep(4);
                    }}
                    className={`${primaryBtn} sm:w-auto`}>
                    {last ? 'Finish the quiz' : 'Next question'} <ArrowRight size={16} aria-hidden="true" />
                  </button>
                  {currentQIdx > 0 && (
                    <button type="button" onClick={() => setCurrentQIdx(i => i - 1)} className={`${textLink} text-gray-900`}>Previous question</button>
                  )}
                </div>
              </div>
            );
          })()}
        </section>
      )}

      {/* ── STEP 4: Confirm and pay ──────────────────────────────── */}
      {step === 4 && (
        <section className="max-w-2xl">
          <StepHead onBack={() => setStep(apiQuestions.length > 0 ? 3 : 2)} title="Confirm and pay"
            intro={quizAnswers.length > 0 ? 'Quiz sent. Your tutor will read your answers before the session.' : undefined} />

          <dl className="border-t border-gray-900 text-[15px]">
            {[
              ['Tutor', tutorName],
              ['When', `${prettyDate} · ${slotTime}`],
              ['Length', `${sessionMins} minutes`],
              ['Booked by', `${user.name} (${user.email})`],
            ].map(([k, v]) => (
              <div key={k} className="grid grid-cols-[7rem_1fr] sm:grid-cols-[9rem_1fr] gap-4 py-3.5 border-b border-gray-900/15">
                <dt className="text-gray-600">{k}</dt>
                <dd className="text-gray-900 min-w-0 break-words">{v}</dd>
              </div>
            ))}
          </dl>

          {hourlyRate > 0 ? (
            <dl className="mt-8 text-[15px]">
              <div className="flex justify-between gap-4 py-2">
                <dt className="text-gray-700">Usual price ({sessionMins} min)</dt>
                <dd className="text-gray-600 line-through tabular-nums">₦{fullSessionPrice.toLocaleString()}</dd>
              </div>
              <div className="flex justify-between gap-4 py-2">
                <dt className="text-gray-700">First-session discount ({discountPct}%)</dt>
                <dd className="text-green-700 font-semibold tabular-nums">−₦{(fullSessionPrice - discountedAmount).toLocaleString()}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4 pt-4 mt-2 border-t border-gray-900">
                <dt className="font-semibold text-gray-900">You pay today</dt>
                <dd className="font-display font-light text-[2.4rem] leading-none tabular-nums text-gray-900">₦{discountedAmount.toLocaleString()}</dd>
              </div>
            </dl>
          ) : (
            <p className="mt-8 text-[15px] text-gray-700">This is a discounted first session. Afterwards you can subscribe to weekly classes.</p>
          )}

          <label className="block mt-8">
            <span className={`block ${eyebrow} mb-2`}>Notes for your tutor (optional)</span>
            <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={3}
              placeholder="Topics, level, exam date…"
              className="w-full border border-gray-900/30 bg-white px-3 py-3 text-[15px] text-gray-900 resize-none" />
          </label>

          <button type="button" onClick={handlePayAndBook} disabled={submitting} className={`mt-6 ${primaryBtn}`}>
            {submitting ? 'Booking…' : hourlyRate > 0 ? <>Pay ₦{discountedAmount.toLocaleString()} and confirm <ArrowRight size={16} aria-hidden="true" /></> : 'Confirm session'}
          </button>
          <p className="mt-3 text-[13px] text-gray-600 text-center">Paid securely with Paystack. You can subscribe to regular classes afterwards.</p>
        </section>
      )}

      {/* ── STEP 5: Done ─────────────────────────────────────────── */}
      {step === 5 && (
        <section className="max-w-2xl">
          <p className="inline-flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.14em] text-green-700">
            <CheckCircle size={16} aria-hidden="true" /> Booked
          </p>
          <h1 className="mt-3 font-display font-light text-[2.6rem] sm:text-[3.2rem] leading-[0.98] tracking-[-0.035em] text-gray-900">Your session is booked.</h1>
          <p className="mt-4 text-[17px] leading-relaxed text-gray-700">
            We sent a confirmation to <strong className="text-gray-900">{user.email}</strong>. {tutorName} will confirm the session shortly.
            {quizAnswers.length > 0 && <> Your {quizSubject ? `${quizSubject} ` : ''}quiz answers are with your tutor, so the lesson can start where you need it.</>}
          </p>

          <div className="mt-10 bg-yellow-400 text-gray-900 p-6 sm:p-7">
            <p className="text-[12px] font-semibold uppercase tracking-[0.16em]">After your first session</p>
            <p className="mt-2 font-display text-[1.6rem] leading-tight">Keep going with weekly classes.</p>
            <p className="mt-2 text-[15px] text-gray-900/80">Choose your days and times with {tutorName} and pay monthly in naira.</p>
            <Link to={`/subscribe/${tutorId}`} className={`mt-5 ${pillPrimary}`}>See weekly plans <ArrowRight size={16} aria-hidden="true" /></Link>
          </div>

          <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2">
            <Link to={user.role === 'parent' ? '/dashboard/parent' : '/dashboard/student'} className={`${textLink} text-gray-900`}>Go to my dashboard</Link>
            <Link to="/" className={`${textLink} text-gray-900`}>Back to home</Link>
          </div>
        </section>
      )}
    </CheckoutShell>
  );
}
