import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import {
  User, GraduationCap, Users, School,
  BookOpen, Globe, CheckCircle,
  Eye, EyeOff, RefreshCw, ArrowRight,
} from 'lucide-react';
import AuthLayout, { AuthHeading, authField, authLabel, authPrimary, authLink } from '../../components/AuthLayout';

// ── Static data ───────────────────────────────────────────────────────────────

const COUNTRIES = [
  'Nigeria', 'Ghana', 'Kenya', 'South Africa', 'United Kingdom',
  'United States', 'Canada', 'Australia', 'The Gambia', 'Cameroon', 'Other',
];

const ROLES = [
  { value: 'student',      label: 'Student',          sub: 'I want to learn — tutoring or study abroad', Icon: User },
  { value: 'tutor',        label: 'Tutor',             sub: 'I want to teach and earn from my knowledge', Icon: GraduationCap },
  { value: 'parent',       label: 'Parent / Guardian', sub: 'Finding tutors or schools for my child',     Icon: Users },
  { value: 'school-owner', label: 'School owner',      sub: 'List and manage my school on the platform',  Icon: School },
];

const STUDENT_GOALS = [
  { value: 'tutoring',     label: 'Find a tutor',     sub: '1:1 help for WAEC, JAMB, GCSE, A-Level & more', Icon: BookOpen },
  { value: 'study-abroad', label: 'Study abroad',     sub: 'Apply to universities in UK, US, Canada & more', Icon: Globe },
  { value: 'both',         label: 'Both',             sub: 'I want tutoring AND study abroad guidance',       Icon: CheckCircle },
];

const TOTAL_STEPS = 3;

function getRedirect(role, goal) {
  if (role === 'tutor')        return '/become-a-tutor';
  if (role === 'school-owner') return '/list-your-school';
  if (role === 'student' && goal === 'study-abroad') return '/study-abroad';
  if (role === 'student')      return '/student-onboarding';
  return '/';
}

// ── Shared UI pieces ──────────────────────────────────────────────────────────

const STEP_LABELS = ['About you', 'Your goal', 'Your details'];

function StepRule({ step, done = false }) {
  return (
    <ol className="grid grid-cols-3 gap-2 mb-8" aria-label="Sign-up progress">
      {STEP_LABELS.map((label, i) => {
        const state = done || i < step ? 'done' : i === step ? 'current' : 'todo';
        return (
          <li key={label} aria-current={state === 'current' ? 'step' : undefined}
            className={`pt-2 border-t-2 ${state === 'todo' ? 'border-gray-900/15' : state === 'done' ? 'border-green-700' : 'border-gray-900'}`}>
            <span className={`block text-[12px] ${state === 'todo' ? 'text-gray-500' : 'text-gray-900 font-semibold'}`}>
              {i + 1}. {label}<span className="sr-only">{state === 'done' ? ' (done)' : ''}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function OptionCard({ label, sub, Icon, active, onClick }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active}
      className={`w-full flex items-center gap-4 px-4 py-3.5 border text-left transition-colors ${
        active ? 'bg-gray-900 border-gray-900 text-white' : 'bg-white border-gray-900/20 hover:border-gray-900'
      }`}>
      <Icon size={18} className={`shrink-0 ${active ? 'text-yellow-400' : 'text-gray-500'}`} aria-hidden="true" />
      <span className="flex-1 min-w-0">
        <span className={`block text-[15px] font-semibold leading-tight ${active ? 'text-white' : 'text-gray-900'}`}>{label}</span>
        <span className={`block mt-0.5 text-[13px] leading-snug ${active ? 'text-white/75' : 'text-gray-600'}`}>{sub}</span>
      </span>
      <span className={`w-5 h-5 rounded-full border-2 shrink-0 flex items-center justify-center ${active ? 'border-yellow-400' : 'border-gray-900/25'}`} aria-hidden="true">
        {active && <span className="w-2.5 h-2.5 rounded-full bg-yellow-400" />}
      </span>
    </button>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export default function Register() {
  const { register, loginWithToken } = useAuth();
  const navigate  = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTo = searchParams.get('redirect');

  const [step,    setStep]    = useState(0);
  const [role,    setRole]    = useState('');
  const [goal,    setGoal]    = useState('');
  const [form,    setForm]    = useState({ name: '', email: '', password: '', phone: '', country: 'Nigeria' });
  const [showPw,  setShowPw]  = useState(false);
  const [loading, setLoading] = useState(false);
  const [agreed,  setAgreed]  = useState(false);

  // OTP
  const [registered,  setRegistered]  = useState(false);
  const [otp,         setOtp]         = useState(['', '', '', '', '', '']);
  const [otpLoading,  setOtpLoading]  = useState(false);
  const [resending,   setResending]   = useState(false);
  const [countdown,   setCountdown]   = useState(60);
  const otpRefs = useRef([]);

  useEffect(() => {
    if (!registered) return;
    setCountdown(60);
    const t = setInterval(() =>
      setCountdown(c => { if (c <= 1) { clearInterval(t); return 0; } return c - 1; }), 1000);
    return () => clearInterval(t);
  }, [registered]);

  const canContinue = () => {
    if (step === 0) return role !== '';
    if (step === 1) return role !== 'student' && role !== 'parent' ? true : goal !== '';
    if (step === 2) return form.name.trim() && form.email.trim() && form.password.length >= 6 && agreed;
    return false;
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const payload = { ...form, role, goal: (role === 'student' || role === 'parent') ? goal : 'both' };
      await register(payload);
      setRegistered(true);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const handleOtpChange = (i, val) => {
    if (!/^\d?$/.test(val)) return;
    const next = [...otp]; next[i] = val; setOtp(next);
    if (val && i < 5) otpRefs.current[i + 1]?.focus();
  };
  const handleOtpKeyDown = (i, e) => {
    if (e.key === 'Backspace' && !otp[i] && i > 0) otpRefs.current[i - 1]?.focus();
  };
  const handleOtpPaste = (e) => {
    const p = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (p.length === 6) { setOtp(p.split('')); otpRefs.current[5]?.focus(); }
  };
  const handleVerify = async () => {
    const code = otp.join('');
    if (code.length < 6) { toast.error('Enter all 6 digits'); return; }
    setOtpLoading(true);
    try {
      const { data } = await api.post('/auth/verify-otp', { email: form.email, otp: code });
      loginWithToken(data.token, data.user);
      toast.success('Email verified! Welcome 🎉');
      navigate(redirectTo || getRedirect(data.user.role, data.user.goal));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid OTP');
      setOtp(['', '', '', '', '', '']);
      otpRefs.current[0]?.focus();
    } finally { setOtpLoading(false); }
  };
  const handleResend = async () => {
    setResending(true);
    try {
      await api.post('/auth/resend-verification', { email: form.email });
      toast.success('New OTP sent!');
      setOtp(['', '', '', '', '', '']);
      setCountdown(60);
      otpRefs.current[0]?.focus();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to resend');
    } finally { setResending(false); }
  };

  // ── Layout props shared by every step ─────────────────────────────────────
  const layout = {
    heading: <>Start in a <span className="italic">minute.</span></>,
    intro: 'One free account for schools, study abroad and tutoring. You can add more later.',
    topLink: <span className="text-[14px] text-gray-700"><span className="hidden sm:inline">Have an account? </span><Link to="/login" className={authLink}>Sign in</Link></span>,
  };

  // ── OTP screen ─────────────────────────────────────────────────────────────
  if (registered) {
    return (
      <AuthLayout {...layout}>
        <StepRule step={3} done />
        <AuthHeading eyebrow="Verify your email" title="Check your inbox.">
          We sent a 6-digit code to <strong className="text-gray-900">{form.email}</strong>. It expires in 10 minutes, so check your spam folder if you can’t see it.
        </AuthHeading>

        <fieldset>
          <legend className={authLabel}>Verification code</legend>
          <div className="flex gap-2 sm:gap-2.5" onPaste={handleOtpPaste}>
            {otp.map((d, i) => (
              <input key={i} ref={el => otpRefs.current[i] = el}
                type="text" inputMode="numeric" autoComplete={i === 0 ? 'one-time-code' : 'off'} maxLength={1} value={d}
                aria-label={`Digit ${i + 1}`}
                onChange={e => handleOtpChange(i, e.target.value)}
                onKeyDown={e => handleOtpKeyDown(i, e)}
                className="w-12 h-14 text-center text-[1.5rem] font-semibold border border-gray-900/30 bg-white text-gray-900 focus:border-gray-900 tabular-nums"
                autoFocus={i === 0}
              />
            ))}
          </div>
        </fieldset>

        <button type="button" onClick={handleVerify} disabled={otpLoading || otp.join('').length < 6} className={`mt-8 ${authPrimary}`}>
          {otpLoading ? 'Verifying…' : <>Verify and continue <ArrowRight size={16} aria-hidden="true" /></>}
        </button>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-[14px]">
          <button type="button" onClick={handleResend} disabled={resending || countdown > 0}
            className="inline-flex items-center gap-1.5 min-h-10 text-gray-900 font-semibold underline underline-offset-4 decoration-1 disabled:no-underline disabled:text-gray-500 disabled:font-normal">
            <RefreshCw size={14} className={resending ? 'animate-spin' : ''} aria-hidden="true" />
            {countdown > 0 ? `Send a new code in ${countdown}s` : resending ? 'Sending…' : 'Send a new code'}
          </button>
          <button type="button" onClick={() => setRegistered(false)} className="min-h-10 text-gray-700 underline underline-offset-4 decoration-1 hover:text-gray-900">
            Wrong email? Go back
          </button>
        </div>
      </AuthLayout>
    );
  }

  const roleLabel = ROLES.find(r => r.value === role)?.label;
  const goalLabel = STUDENT_GOALS.find(g => g.value === goal)?.label;

  return (
    <AuthLayout {...layout}>
      <StepRule step={step} />

      {/* ── Step 0: Who are you? ──────────────────────────────────── */}
      {step === 0 && (
        <>
          <AuthHeading eyebrow="Create an account" title="Who are you?">Choose the option that fits you best.</AuthHeading>
          <div className="space-y-2" role="group" aria-label="Account type">
            {ROLES.map(({ value, label, sub, Icon }) => (
              <OptionCard key={value} label={label} sub={sub} Icon={Icon} active={role === value}
                onClick={() => { setRole(value); setGoal(''); }} />
            ))}
          </div>
        </>
      )}

      {/* ── Step 1: Tell us more ──────────────────────────────────── */}
      {step === 1 && (
        <>
          <AuthHeading eyebrow={roleLabel} title={role === 'student' || role === 'parent' ? 'What are you looking for?' : 'What happens next'}>
            {role === 'tutor' ? 'Three things to know before you start.' : role === 'school-owner' ? 'What your school gets on the platform.' : 'You can change this later.'}
          </AuthHeading>

          {(role === 'student' || role === 'parent') && (
            <div className="space-y-2" role="group" aria-label="Goal">
              {STUDENT_GOALS.map(({ value, label, sub, Icon }) => (
                <OptionCard key={value} label={label} sub={sub} Icon={Icon} active={goal === value} onClick={() => setGoal(value)} />
              ))}
            </div>
          )}

          {(role === 'tutor' || role === 'school-owner') && (
            <ol className="border-t border-gray-900">
              {(role === 'tutor' ? [
                'Set your own subjects, hourly rate and availability.',
                'Your profile goes live after a quick review by our team.',
                'You keep most of every session fee, paid to your bank monthly.',
              ] : [
                'List your school so parents across Nigeria can find it.',
                'Manage visit requests and enquiries from one dashboard.',
                'Verified schools get a trust badge on their page.',
              ]).map((line, i) => (
                <li key={line} className="grid grid-cols-[2rem_1fr] gap-2 py-3.5 border-b border-gray-900/15">
                  <span className="font-display text-[1.4rem] leading-none text-gray-900">{i + 1}</span>
                  <span className="text-[15px] text-gray-800">{line}</span>
                </li>
              ))}
            </ol>
          )}
        </>
      )}

      {/* ── Step 2: Create account ─────────────────────────────────── */}
      {step === 2 && (
        <>
          <AuthHeading eyebrow={[roleLabel, goalLabel].filter(Boolean).join(' · ')} title="Your details.">Free, and it takes under a minute.</AuthHeading>
          <form onSubmit={(e) => { e.preventDefault(); if (canContinue()) handleSubmit(); }} className="space-y-5" id="register-form">
            <div>
              <label htmlFor="reg-name" className={authLabel}>Full name</label>
              <input id="reg-name" type="text" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}
                className={authField} autoComplete="name" />
            </div>
            <div>
              <label htmlFor="reg-email" className={authLabel}>Email address</label>
              <input id="reg-email" type="email" required value={form.email} onChange={e => setForm({ ...form, email: e.target.value })}
                className={authField} placeholder="you@example.com" autoComplete="email" inputMode="email" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="reg-phone" className={authLabel}>Phone <span className="font-normal text-gray-500">(optional)</span></label>
                <input id="reg-phone" type="tel" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })}
                  className={authField} placeholder="+234 800 000 0000" autoComplete="tel" />
              </div>
              <div>
                <label htmlFor="reg-country" className={authLabel}>Country</label>
                <select id="reg-country" value={form.country} onChange={e => setForm({ ...form, country: e.target.value })} className={authField}>
                  {COUNTRIES.map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label htmlFor="reg-password" className={authLabel}>Password</label>
              <div className="relative">
                <input id="reg-password" type={showPw ? 'text' : 'password'} required minLength={6} value={form.password}
                  onChange={e => setForm({ ...form, password: e.target.value })}
                  className={`${authField} pr-12`} autoComplete="new-password" aria-describedby="reg-password-hint" />
                <button type="button" onClick={() => setShowPw(!showPw)} aria-label={showPw ? 'Hide password' : 'Show password'} aria-pressed={showPw}
                  className="absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center text-gray-500 hover:text-gray-900">
                  {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              <p id="reg-password-hint" className={`mt-1.5 text-[13px] ${form.password && form.password.length < 6 ? 'text-red-700' : 'text-gray-600'}`}>At least 6 characters.</p>
            </div>

            <label className="flex items-start gap-3 cursor-pointer">
              <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)}
                className="mt-0.5 w-5 h-5 shrink-0 accent-green-700" />
              <span className="text-[14px] leading-relaxed text-gray-700">
                I agree that Education Naija &amp; Overseas may use my details to provide its school, study abroad and tutoring services.
              </span>
            </label>
          </form>
        </>
      )}

      {/* ── Navigation ──────────────────────────────────────────────── */}
      <div className="mt-8 flex flex-col gap-3">
        {step < TOTAL_STEPS - 1 ? (
          <button type="button" onClick={() => setStep(s => s + 1)} disabled={!canContinue()} className={authPrimary}>
            Continue <ArrowRight size={16} aria-hidden="true" />
          </button>
        ) : (
          <button type="submit" form="register-form" disabled={loading || !canContinue()} className={authPrimary}>
            {loading ? 'Creating your account…' : <>Create my account <ArrowRight size={16} aria-hidden="true" /></>}
          </button>
        )}
        {step > 0 && (
          <button type="button" onClick={() => setStep(s => s - 1)} className="min-h-11 text-[14px] text-gray-700 underline underline-offset-4 decoration-1 hover:text-gray-900">
            Back
          </button>
        )}
      </div>
    </AuthLayout>
  );
}
