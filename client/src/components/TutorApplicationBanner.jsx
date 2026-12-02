import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import { tutorProgress } from '../utils/tutorProgress';

const DISMISS_KEY = 'tutorBannerDismissed';

/**
 * "Ahmed Awwal — your tutor profile is 60% complete. Continue"
 * Shown to anyone with an unfinished tutor application: on public pages (under the
 * navbar) and at the top of dashboards. Hidden on the registration page itself.
 * variant="page"  — full-width strip under the navbar
 * variant="inset" — card inside a dashboard's content column
 */
export default function TutorApplicationBanner({ variant = 'page', alwaysShow = false }) {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [draft, setDraft] = useState(null);
  const [dismissed, setDismissed] = useState(() => {
    try { return sessionStorage.getItem(DISMISS_KEY) === '1'; } catch { return false; }
  });

  const onRegistrationPage = pathname.startsWith('/become-a-tutor');

  // Re-check whenever the user changes or comes back from the registration page
  useEffect(() => {
    if (!user || onRegistrationPage || user.role === 'admin') { setDraft(null); return; }
    let cancelled = false;
    api.get('/tutors/draft')
      .then(({ data }) => { if (!cancelled) setDraft(data?.draft?.data ? data.draft : null); })
      .catch(() => { if (!cancelled) setDraft(null); });
    return () => { cancelled = true; };
  }, [user, onRegistrationPage]);

  // alwaysShow: tutors without a profile always see their progress (0% if not started)
  if (!user || onRegistrationPage) return null;
  if (!alwaysShow && (!draft || dismissed)) return null;

  const notStarted = !draft;
  const { percent, missingRequired } = tutorProgress(draft?.data || {});
  const nextStep = notStarted ? 0 : (missingRequired[0]?.step ?? draft.step ?? 0);
  const continueTo = `/become-a-tutor?step=${nextStep + 1}`;

  const dismiss = () => {
    try { sessionStorage.setItem(DISMISS_KEY, '1'); } catch { /* ignore */ }
    setDismissed(true);
  };

  const body = (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
      <div className="min-w-0 flex-1 basis-64">
        <p className="text-[15px] text-gray-900">
          <span className="font-semibold">{user.name}</span>
          <span className="text-gray-600"> — </span>
          your tutor profile is <strong className="font-semibold tabular-nums">{percent}% complete</strong>
        </p>
        <div className="mt-2 h-1.5 w-full max-w-md bg-gray-200" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label="Tutor profile completion">
          <div className="h-full bg-green-700 transition-[width] duration-300" style={{ width: `${percent}%` }} />
        </div>
        {notStarted ? (
          <p className="mt-2 text-[13px] text-gray-600">
            Fill in your tutor profile at your own pace — it saves as you go. Once it is submitted and approved, students can book you.
          </p>
        ) : missingRequired.length > 0 && (
          <p className="mt-2 text-[13px] text-gray-600">
            Still needed to submit: {missingRequired.map((m) => m.label.toLowerCase()).join(', ')}.
          </p>
        )}
      </div>
      <div className="flex items-center gap-2">
        <Link to={continueTo}
          className="inline-flex items-center h-11 px-5 rounded-full bg-gray-900 text-white text-[14px] font-semibold hover:bg-green-700 transition-colors">
          {notStarted ? 'Start your application' : missingRequired.length ? 'Continue application' : 'Review and submit'}
        </Link>
        {!alwaysShow && (
          <button type="button" onClick={dismiss} aria-label="Hide for now"
            className="w-11 h-11 flex items-center justify-center rounded-full text-gray-600 hover:text-gray-900">
            <X size={18} />
          </button>
        )}
      </div>
    </div>
  );

  if (variant === 'inset') {
    return <div className="mb-6 border-l-4 border-yellow-400 bg-white px-5 py-4">{body}</div>;
  }
  return (
    <div className="bg-white border-b border-gray-900/10">
      <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 py-4 border-l-4 border-yellow-400 lg:border-l-0">{body}</div>
    </div>
  );
}
