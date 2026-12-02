import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { Eye, EyeOff, Mail, RefreshCw, ArrowRight } from 'lucide-react';
import AuthLayout, { AuthHeading, authField, authLabel, authPrimary, authLink } from '../../components/AuthLayout';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTo = searchParams.get('redirect');
  const sessionExpired = searchParams.get('session') === 'expired';
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [slow, setSlow] = useState(false); // backend is waking up
  const [showPw, setShowPw] = useState(false);
  const [unverified, setUnverified] = useState(false);
  const [resending, setResending] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setUnverified(false);
    setLoading(true);
    setSlow(false);
    const slowTimer = setTimeout(() => setSlow(true), 4000);
    try {
      const user = await login(form.email, form.password);
      toast.success(`Welcome back, ${user.name.split(' ')[0]}!`);
      if (redirectTo) { navigate(redirectTo); return; }
      const dest = {
        admin:         '/admin',
        tutor:         '/dashboard/tutor',
        student:       '/dashboard/student',
        parent:        '/dashboard/parent',
        'school-owner':'/dashboard/school-owner',
      }[user.role] ?? '/';
      navigate(dest);
    } catch (err) {
      if (err.response?.data?.unverified) {
        setUnverified(true);
      } else if (err.code === 'ECONNABORTED' || !err.response) {
        toast.error('Our server took too long to respond. Please check your connection and try again.');
      } else {
        toast.error(err.response?.data?.message || 'Login failed');
      }
    } finally {
      clearTimeout(slowTimer);
      setSlow(false);
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setResending(true);
    try {
      await api.post('/auth/resend-verification', { email: form.email });
      toast.success('Verification email sent! Check your inbox.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to resend');
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthLayout
      heading={<>Good to see you <span className="italic">again.</span></>}
      intro="Pick up where you left off: your applications, sessions and saved schools are waiting."
      topLink={<span className="text-[14px] text-gray-700"><span className="hidden sm:inline">New here? </span><Link to="/register" className={authLink}>Create an account</Link></span>}
    >
      <AuthHeading eyebrow="Sign in" title="Welcome back.">
        Use the email and password you registered with.
      </AuthHeading>

      {sessionExpired && (
        <p role="status" className="mb-6 border-l-2 border-yellow-500 bg-white px-4 py-3 text-[14px] text-gray-800">
          Your session expired. Please sign in again to continue.
        </p>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label htmlFor="login-email" className={authLabel}>Email address</label>
          <input id="login-email" type="email" required autoComplete="email" inputMode="email"
            value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}
            className={authField} placeholder="you@example.com" />
        </div>

        <div>
          <div className="flex items-baseline justify-between gap-3 mb-2">
            <label htmlFor="login-password" className="text-[14px] font-semibold text-gray-900">Password</label>
            <Link to="/forgot-password" className="text-[13px] text-gray-700 underline underline-offset-4 decoration-1 hover:text-gray-900">Forgot password?</Link>
          </div>
          <div className="relative">
            <input id="login-password" type={showPw ? 'text' : 'password'} required autoComplete="current-password"
              value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })}
              className={`${authField} pr-12`} />
            <button type="button" onClick={() => setShowPw(!showPw)} aria-label={showPw ? 'Hide password' : 'Show password'} aria-pressed={showPw}
              className="absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center text-gray-500 hover:text-gray-900">
              {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>

        {unverified && (
          <div role="alert" className="border-l-2 border-yellow-500 bg-white px-4 py-3.5">
            <p className="flex items-center gap-2 text-[14px] font-semibold text-gray-900">
              <Mail size={16} aria-hidden="true" /> Please verify your email first
            </p>
            <p className="mt-1 text-[14px] leading-relaxed text-gray-700">
              We sent a verification link to <strong className="text-gray-900">{form.email}</strong>. Open it, then sign in again.
            </p>
            <button type="button" onClick={handleResend} disabled={resending}
              className="mt-2 inline-flex items-center gap-1.5 min-h-10 text-[14px] font-semibold text-gray-900 underline underline-offset-4 decoration-1 disabled:opacity-60">
              <RefreshCw size={14} className={resending ? 'animate-spin' : ''} aria-hidden="true" />
              {resending ? 'Sending…' : 'Send the link again'}
            </button>
          </div>
        )}

        <button type="submit" disabled={loading} className={`${authPrimary} mt-2`}>
          {loading ? 'Signing in…' : <>Sign in <ArrowRight size={16} aria-hidden="true" /></>}
        </button>
        {slow && (
          <p className="text-[14px] text-gray-700" role="status" aria-live="polite">
            Waking up our server. The first sign-in after a quiet spell can take up to a minute, so please keep this page open.
          </p>
        )}
      </form>

      <p className="mt-10 pt-6 border-t border-gray-900/15 text-[14px] text-gray-700">
        Don&apos;t have an account? <Link to="/register" className={authLink}>Create one free</Link>
      </p>
    </AuthLayout>
  );
}
