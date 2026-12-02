import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import AuthLayout, { AuthHeading, authPrimary, authLink } from '../../components/AuthLayout';
import NewPasswordForm from '../../components/NewPasswordForm';

export default function ResetPassword() {
  const { token } = useParams();
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const handleSubmit = async ({ password, confirm }) => {
    if (password.length < 6) { toast.error('Password must be at least 6 characters.'); return; }
    if (password !== confirm) { toast.error('Passwords do not match.'); return; }
    setLoading(true);
    try {
      await api.post(`/auth/reset-password/${token}`, { password });
      setDone(true);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Reset failed. The link may have expired.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      heading={<>A fresh <span className="italic">start.</span></>}
      intro="Choose a password you don’t use anywhere else. Longer is stronger."
      points={[]}
      topLink={<Link to="/login" className={`text-[14px] ${authLink}`}>Back to sign in</Link>}
    >
      {done ? (
        <>
          <AuthHeading eyebrow="Password updated" title="All done.">
            Your password has been changed. Sign in with your new password to continue.
          </AuthHeading>
          <Link to="/login" className={authPrimary}>Sign in <ArrowRight size={16} aria-hidden="true" /></Link>
        </>
      ) : (
        <>
          <AuthHeading eyebrow="Reset password" title="Choose a new password.">
            This link works once. If it has expired, <Link to="/forgot-password" className={authLink}>request a new one</Link>.
          </AuthHeading>
          <NewPasswordForm onSubmit={handleSubmit} loading={loading} submitLabel="Save new password" />
        </>
      )}
    </AuthLayout>
  );
}
