import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { CheckCircle, ArrowRight } from 'lucide-react';
import { pillPrimary, textLink } from '../../components/Editorial';
import { CheckoutShell, TutorSummary, CheckoutSteps, StepHead, choice, primaryBtn, eyebrow } from '../../components/Checkout';
import { useAuth } from '../../context/AuthContext';
import { initializePaystack } from '../../utils/paystack';

const DAYS_LABEL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// Build time options from tutor availability weeklySlots for a given day index
function timesForDay(weeklySlots, dayIndex, sessionDuration) {
  const entry = weeklySlots?.find(s => s.day === dayIndex);
  if (!entry) return [];
  const times = [];
  const [sh, sm] = entry.startTime.split(':').map(Number);
  const [eh, em] = entry.endTime.split(':').map(Number);
  let cur = sh * 60 + sm;
  const end = eh * 60 + em;
  const dur = sessionDuration || 60;
  while (cur + dur <= end) {
    const hh = String(Math.floor(cur / 60)).padStart(2, '0');
    const mm = String(cur % 60).padStart(2, '0');
    times.push(`${hh}:${mm}`);
    cur += dur;
  }
  return times;
}

export default function SubscribePage() {
  const { tutorId } = useParams();
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();

  const [tutor,  setTutor]  = useState(null);
  const [avail,  setAvail]  = useState(null);
  const [step,   setStep]   = useState(1); // 1 frequency · 2 slots · 3 payment · 4 success

  // Step 1
  const [timesPerWeek, setTimesPerWeek] = useState(1);

  // Step 2 — one slot picker per session-per-week
  // slots: [{ day: Number, time: String }]
  const [slots, setSlots] = useState([{ day: 1, time: '' }]);

  // Step 3
  const [paying, setPaying] = useState(false);
  const [bookings, setBookings] = useState([]);

  const studentTz = Intl.DateTimeFormat().resolvedOptions().timeZone;

  useEffect(() => {
    api.get(`/tutors/${tutorId}`)
      .then(({ data }) => setTutor(data.tutor || data.profile))
      .catch(() => {});
    api.get(`/schedule/availability/${tutorId}`)
      .then(({ data }) => setAvail(data.availability))
      .catch(() => {});
  }, [tutorId]);

  // Sync slots array length to timesPerWeek
  useEffect(() => {
    setSlots(prev => {
      const next = [...prev];
      while (next.length < timesPerWeek) next.push({ day: 1, time: '' });
      return next.slice(0, timesPerWeek);
    });
  }, [timesPerWeek]);

  const tutorName    = tutor?.displayName || tutor?.name || 'Tutor';
  const sessionDur   = avail?.sessionDuration || 60;
  const monthlyRate  = tutor?.hourlyRateNaira
    ? Math.round(tutor.hourlyRateNaira * (sessionDur / 60) * timesPerWeek * 4)
    : 0;

  // Available days (days that have a weeklySlot entry)
  const availableDays = (avail?.weeklySlots || []).map(s => s.day);

  function updateSlot(i, field, value) {
    setSlots(prev => {
      const next = [...prev];
      next[i] = { ...next[i], [field]: field === 'day' ? Number(value) : value };
      if (field === 'day') next[i].time = ''; // reset time when day changes
      return next;
    });
  }

  function slotsValid() {
    return slots.every(s => s.time !== '');
  }

  function initPaystack() {
    if (!slotsValid()) { toast.error('Please pick a time for every slot'); return; }
    if (!monthlyRate) { toast.error('Tutor rate not set'); return; }
    setPaying(true);

    api.post('/subscriptions/init-payment', {
      tutorId,
      timesPerWeek,
      preferredSlots: slots,
      monthlyRate,
    })
      .then(({ data }) => {
        setPaying(false);
        initializePaystack({
          email:     currentUser?.email,
          amount:    monthlyRate,        // utility multiplies by 100 internally
          ref:       data.reference,     // use the server-created reference
          onSuccess: (reference) => {
            // Paystack confirmed — show success immediately
            setStep(4);
            // Activate subscription in the background
            api.post('/subscriptions/activate', { reference })
              .then(({ data: res }) => setBookings(res.bookings || []))
              .catch(() => {});
          },
          onClose: () => toast.error('Payment was not completed.'),
        });
      })
      .catch(err => {
        toast.error(err?.response?.data?.message || 'Could not initiate payment');
        setPaying(false);
      });
  }

  const profileUrl = `/tutors/${tutorId}`;
  const dashboardUrl = currentUser?.role === 'parent' ? '/dashboard/parent' : '/dashboard/student';
  const perSession = tutor?.hourlyRateNaira ? Math.round(tutor.hourlyRateNaira * (sessionDur / 60)) : 0;

  const summaryRows = [
    ['Sessions', `${timesPerWeek} a week, ${sessionDur} min each`],
    ['Per month', `About ${timesPerWeek * 4} sessions`],
    perSession > 0 && ['Per session', `₦${perSession.toLocaleString()}`],
  ].filter(Boolean);

  return (
    <CheckoutShell backTo={profileUrl} backLabel="Back to profile"
      aside={
        <TutorSummary tutor={tutor} label="Weekly classes with" rows={summaryRows}
          total={monthlyRate > 0 ? { label: 'Monthly total', value: `₦${monthlyRate.toLocaleString()}`, note: 'Billed monthly with Paystack' } : null} />
      }>

      {step < 4 && <CheckoutSteps steps={['How often', 'Schedule', 'Payment']} step={step} />}

      {/* ── Step 1: Frequency ──────────────────────────────────────── */}
      {step === 1 && (
        <section className="max-w-2xl">
          <StepHead title="How often each week?" intro="Choose how many sessions you would like each week." />
          <fieldset>
            <legend className="sr-only">Sessions per week</legend>
            <div className="grid grid-cols-5 gap-2">
              {[1, 2, 3, 4, 5].map(n => (
                <button key={n} type="button" aria-pressed={timesPerWeek === n} onClick={() => setTimesPerWeek(n)}
                  className={`py-4 text-center ${choice(timesPerWeek === n)}`}>
                  <span className="block font-display text-[2rem] leading-none tabular-nums">{n}</span>
                  <span className={`block mt-1.5 text-[12px] ${timesPerWeek === n ? 'text-white/75' : 'text-gray-600'}`}>a week</span>
                </button>
              ))}
            </div>
          </fieldset>

          {monthlyRate > 0 ? (
            <div className="mt-8 flex items-baseline justify-between gap-4 pt-4 border-t border-gray-900">
              <p className="text-[15px] text-gray-700">{timesPerWeek * 4} sessions a month, about</p>
              <p className="font-display font-light text-[2.4rem] leading-none tabular-nums text-gray-900">₦{monthlyRate.toLocaleString()}</p>
            </div>
          ) : (
            <p className="mt-8 text-[15px] text-gray-700">This tutor has not set a rate yet. Contact them from their profile.</p>
          )}
          <p className="mt-3 text-[13px] text-gray-600">Your time zone: {studentTz}</p>

          <button type="button" onClick={() => { if (monthlyRate > 0) setStep(2); else toast.error('Tutor rate not configured'); }}
            className={`mt-8 ${primaryBtn} sm:w-auto`}>
            Continue <ArrowRight size={16} aria-hidden="true" />
          </button>
        </section>
      )}

      {/* ── Step 2: Preferred slots ────────────────────────────────── */}
      {step === 2 && (
        <section className="max-w-2xl">
          <StepHead onBack={() => setStep(1)} title="Choose your weekly times"
            intro={`Pick a day and time for each of your ${timesPerWeek} weekly session${timesPerWeek > 1 ? 's' : ''}. They repeat every week this month.`} />

          <ol className="border-t border-gray-900">
            {slots.map((slot, i) => {
              const timesAvail = timesForDay(avail?.weeklySlots, slot.day, sessionDur);
              return (
                <li key={i} className="py-6 border-b border-gray-900/15">
                  <p className="font-display text-[1.4rem] leading-none text-gray-900">Session {i + 1}</p>

                  <fieldset className="mt-4">
                    <legend className={`${eyebrow} mb-2`}>Day</legend>
                    <div className="flex flex-wrap gap-2">
                      {DAYS_LABEL.map((label, dayIdx) => {
                        const open = availableDays.includes(dayIdx);
                        const on = slot.day === dayIdx && open;
                        return (
                          <button key={dayIdx} type="button" disabled={!open} aria-pressed={on} aria-label={label}
                            onClick={() => updateSlot(i, 'day', dayIdx)}
                            className={`min-h-11 min-w-14 px-3 text-[14px] font-semibold ${choice(on, !open)}`}>
                            {label.slice(0, 3)}
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>

                  <fieldset className="mt-4">
                    <legend className={`${eyebrow} mb-2`}>Time <span className="normal-case tracking-normal font-normal">(tutor’s time zone)</span></legend>
                    {timesAvail.length === 0 ? (
                      <p className="text-[14px] text-gray-600">No times on this day. Choose another day.</p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {timesAvail.map(t => (
                          <button key={t} type="button" aria-pressed={slot.time === t} onClick={() => updateSlot(i, 'time', t)}
                            className={`min-h-11 px-3.5 text-[14px] font-semibold tabular-nums ${choice(slot.time === t)}`}>
                            {t}
                          </button>
                        ))}
                      </div>
                    )}
                  </fieldset>
                </li>
              );
            })}
          </ol>

          <button type="button" onClick={() => { if (slotsValid()) setStep(3); else toast.error('Please pick a time for every session'); }}
            className={`mt-8 ${primaryBtn} sm:w-auto`}>
            Continue to payment <ArrowRight size={16} aria-hidden="true" />
          </button>
        </section>
      )}

      {/* ── Step 3: Payment summary ────────────────────────────────── */}
      {step === 3 && (
        <section className="max-w-2xl">
          <StepHead onBack={() => setStep(2)} title="Review your plan" intro="Check the details, then pay for the first month." />

          <dl className="border-t border-gray-900 text-[15px]">
            {[
              ['Tutor', tutorName],
              ['Sessions', `${timesPerWeek} a week · ${sessionDur} minutes each`],
              ...slots.map((s, i) => [`Session ${i + 1}`, `${DAYS_LABEL[s.day]}s at ${s.time}`]),
            ].map(([k, v]) => (
              <div key={k} className="grid grid-cols-[7rem_1fr] sm:grid-cols-[9rem_1fr] gap-4 py-3.5 border-b border-gray-900/15">
                <dt className="text-gray-600">{k}</dt>
                <dd className="text-gray-900">{v}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-8 flex items-baseline justify-between gap-4 pt-4 border-t border-gray-900">
            <p className="font-semibold text-gray-900">Monthly total</p>
            <p className="font-display font-light text-[2.4rem] leading-none tabular-nums text-gray-900">₦{monthlyRate.toLocaleString()}</p>
          </div>
          <p className="mt-3 text-[14px] text-gray-700">This covers one month (about {timesPerWeek * 4} sessions). Sessions are booked automatically once payment is confirmed.</p>

          <button type="button" onClick={initPaystack} disabled={paying} className={`mt-8 ${primaryBtn}`}>
            {paying ? 'Processing…' : <>Pay ₦{monthlyRate.toLocaleString()} and start <ArrowRight size={16} aria-hidden="true" /></>}
          </button>
          <p className="mt-3 text-center text-[13px] text-gray-600">Paid securely with Paystack.</p>
        </section>
      )}

      {/* ── Step 4: Success ────────────────────────────────────────── */}
      {step === 4 && (
        <section className="max-w-2xl">
          <p className="inline-flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.14em] text-green-700">
            <CheckCircle size={16} aria-hidden="true" /> Subscribed
          </p>
          <h1 className="mt-3 font-display font-light text-[2.6rem] sm:text-[3.2rem] leading-[0.98] tracking-[-0.035em] text-gray-900">You’re all set.</h1>
          <p className="mt-4 text-[17px] leading-relaxed text-gray-700">
            Your monthly plan with <strong className="text-gray-900">{tutorName}</strong> is active. We’ll remind you before each session.
          </p>

          {bookings.length > 0 && (
            <div className="mt-10">
              <p className={eyebrow}>Your sessions this month ({bookings.length})</p>
              <ul className="mt-3 border-t border-gray-900 max-h-72 overflow-y-auto">
                {[...bookings].sort((a, b) => new Date(a.date) - new Date(b.date)).map((b, i) => (
                  <li key={i} className="flex justify-between gap-4 py-3 border-b border-gray-900/15 text-[15px]">
                    <span className="text-gray-900">{new Date(b.date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}</span>
                    <span className="text-gray-700 tabular-nums">{b.timeSlot}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3">
            <button type="button" onClick={() => navigate(dashboardUrl)} className={pillPrimary}>
              Go to my dashboard <ArrowRight size={16} aria-hidden="true" />
            </button>
            <Link to="/" className={`${textLink} text-gray-900`}>Back to home</Link>
          </div>
        </section>
      )}
    </CheckoutShell>
  );
}
