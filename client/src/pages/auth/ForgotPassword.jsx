import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import AuthLayout, { AuthHeading, authField, authLabel, authPrimary, authLink } from '../../components/AuthLayout';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/auth/forgot-password', { email });
      setSent(true);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send reset link');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      heading={<>Locked out? <span className="italic">It happens.</span></>}
      intro="We’ll email you a secure link to choose a new password. Your applications, bookings and saved schools stay as they are."
      points={[]}
      topLink={<Link to="/login" className={`text-[14px] ${authLink}`}>Back to sign in</Link>}
    >
      {sent ? (
        <>
          <AuthHeading eyebrow="Check your inbox" title="Link sent.">
            If an account exists for <strong className="text-gray-900">{email}</strong>, a reset link is on its way. It works once and expires soon, so use it today. Check your spam folder if it hasn’t arrived in a few minutes.
          </AuthHeading>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link to="/login" className={`${authPrimary} w-auto`}>Back to sign in <ArrowRight size={16} aria-hidden="true" /></Link>
            <button type="button" onClick={() => setSent(false)} className={`text-[14px] ${authLink}`}>Use a different email</button>
          </div>
        </>
      ) : (
        <>
          <AuthHeading eyebrow="Reset password" title="Forgot your password?">
            Enter the email you signed up with and we’ll send you a reset link.
          </AuthHeading>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label htmlFor="fp-email" className={authLabel}>Email address</label>
              <input id="fp-email" type="email" required autoComplete="email" inputMode="email"
                value={email} onChange={(e) => setEmail(e.target.value)} className={authField} placeholder="you@example.com" />
            </div>
            <button type="submit" disabled={loading} className={authPrimary}>
              {loading ? 'Sending…' : <>Send reset link <ArrowRight size={16} aria-hidden="true" /></>}
            </button>
          </form>
          <p className="mt-10 pt-6 border-t border-gray-900/15 text-[14px] text-gray-700">
            Remembered it? <Link to="/login" className={authLink}>Sign in</Link>
          </p>
        </>
      )}
    </AuthLayout>
  );
}
