import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../utils/api';
import { ArrowRight } from 'lucide-react';
import AuthLayout, { AuthHeading, authPrimary, authLink } from '../../components/AuthLayout';

function getRedirectPath(role, goal) {
  if (role === 'tutor')        return '/become-a-tutor';
  if (role === 'school-owner') return '/list-your-school';
  if (role === 'student') {
    if (goal === 'study-abroad') return '/study-abroad';
    return '/student-onboarding';
  }
  return '/';
}

export default function VerifyEmail() {
  const { token } = useParams();
  const navigate  = useNavigate();
  const { loginWithToken } = useAuth();
  const [status, setStatus] = useState(token ? 'loading' : 'error'); // loading | success | error
  const [errorMsg, setErrorMsg] = useState(token ? '' : 'No verification token found.');
  const [userName, setUserName] = useState('');
  const [next, setNext] = useState('/');

  useEffect(() => {
    if (!token) return undefined;
    let timer;
    api.get(`/auth/verify-email/${token}`)
      .then(({ data }) => {
        loginWithToken(data.token, data.user);
        const dest = getRedirectPath(data.user.role, data.user.goal);
        setUserName(data.user.name?.split(' ')[0] || 'there');
        setNext(dest);
        setStatus('success');
        timer = setTimeout(() => navigate(dest), 3000);
      })
      .catch((err) => {
        setErrorMsg(err.response?.data?.message || 'Verification failed. The link may have expired.');
        setStatus('error');
      });
    return () => clearTimeout(timer);
  }, [token]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <AuthLayout heading={<>One last <span className="italic">step.</span></>} intro="Verifying your email keeps your account safe and lets us reach you about bookings." points={[]}>
      <div aria-live="polite">
        {status === 'loading' && (
          <AuthHeading eyebrow="Verify email" title="Checking your link…">This only takes a moment.</AuthHeading>
        )}

        {status === 'success' && (
          <>
            <AuthHeading eyebrow="Email verified" title={`Welcome, ${userName}.`}>
              Your account is active. We’ll take you to the next step in a few seconds.
            </AuthHeading>
            <Link to={next} className={authPrimary}>Continue now <ArrowRight size={16} aria-hidden="true" /></Link>
          </>
        )}

        {status === 'error' && (
          <>
            <AuthHeading eyebrow="Verify email" title="That link didn’t work.">
              {errorMsg} Links expire after 24 hours and can only be used once. Sign in with your email and we’ll offer to send a new one.
            </AuthHeading>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <Link to="/login" className={`${authPrimary} w-auto`}>Go to sign in <ArrowRight size={16} aria-hidden="true" /></Link>
              <Link to="/contact" className={`text-[14px] ${authLink}`}>Contact us</Link>
            </div>
          </>
        )}
      </div>
    </AuthLayout>
  );
}
