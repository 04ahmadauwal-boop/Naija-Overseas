import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../../utils/api';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import AuthLayout, { AuthHeading, authLink } from '../../components/AuthLayout';
import NewPasswordForm from '../../components/NewPasswordForm';

// Reached from the email sent after a study-abroad consultation creates an account for the student.
export default function SetPassword() {
  const { token } = useParams();
  const navigate = useNavigate();
  const { loginWithToken } = useAuth();
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!done) return undefined;
    const timer = setTimeout(() => navigate('/dashboard/student', { replace: true }), 2000);
    return () => clearTimeout(timer);
  }, [done, navigate]);

  const handleSubmit = async ({ password, confirm }) => {
    if (password.length < 6) { toast.error('Password must be at least 6 characters.'); return; }
    if (password !== confirm) { toast.error('Passwords do not match.'); return; }
    setLoading(true);
    try {
      const { data } = await api.post(`/auth/set-password/${token}`, { password });
      loginWithToken(data.token, data.user);
      setDone(true);
    } catch (err) {
      toast.error(err.response?.data?.message || 'This link is invalid or has expired. Please contact support.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      heading={<>Your account is <span className="italic">ready.</span></>}
      intro="We created it when you booked your consultation. Choose a password to see your booking, upload documents and track your applications."
      points={[]}
    >
      {done ? (
        <AuthHeading eyebrow="All set" title="Welcome aboard.">
          <span role="status">Your password is saved. Taking you to your dashboard…</span>
        </AuthHeading>
      ) : (
        <>
          <AuthHeading eyebrow="Activate your account" title="Choose a password.">
            You’ll use it with your email to sign in from now on. Link not working? <Link to="/contact" className={authLink}>Contact us</Link>.
          </AuthHeading>
          <NewPasswordForm onSubmit={handleSubmit} loading={loading} submitLabel="Save and continue" />
        </>
      )}
    </AuthLayout>
  );
}
