import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../utils/api';

const COPY = {
  submitted: {
    eyebrow: 'Application in review',
    heading: 'Our team is reviewing your application.',
    line: 'We usually reply within 2 working days. You will get an email and a notification when there is a decision.',
    accent: 'border-l-sky-600',
  },
  changes_requested: {
    eyebrow: 'Changes requested',
    heading: 'A few changes before we can approve you.',
    line: 'Read the note from our team, update your profile, then resubmit it for review.',
    accent: 'border-l-amber-500',
  },
  approved: {
    eyebrow: 'Approved',
    heading: 'Your profile is live.',
    line: 'Students can now find your profile and book sessions with you.',
    accent: 'border-l-green-700',
  },
  rejected: {
    eyebrow: 'Not approved',
    heading: 'We can’t approve your application right now.',
    line: 'If you think this is a mistake, please contact us.',
    accent: 'border-l-red-600',
  },
  suspended: {
    eyebrow: 'Profile paused',
    heading: 'Your profile is hidden from students.',
    line: 'Existing bookings are not cancelled automatically. Please read the note below and contact us if you have questions.',
    accent: 'border-l-red-600',
  },
};

const RECENT_MS = 7 * 24 * 60 * 60 * 1000;

// Older profiles have no reviewStatus: treat them as approved if active, otherwise submitted.
function statusOf(profile) {
  return profile.reviewStatus || (profile.isActive ? 'approved' : 'submitted');
}

export default function TutorReviewStatus({ profile, onUpdated, onEditProfile }) {
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [now] = useState(() => Date.now());

  const status = statusOf(profile);
  const copy = COPY[status];
  if (!copy) return null;

  // Once approved, only show the card for a week after the decision.
  if (status === 'approved') {
    const decidedAt = profile.reviewedAt ? new Date(profile.reviewedAt).getTime() : 0;
    if (!decidedAt || now - decidedAt > RECENT_MS) return null;
  }

  const resubmit = async () => {
    setSending(true);
    try {
      const { data } = await api.post('/tutors/me/resubmit', { message: message.trim() });
      toast.success('Sent back for review');
      setMessage('');
      onUpdated?.(data.tutor);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not resubmit. Please try again.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className={`bg-white border border-gray-200 border-l-4 ${copy.accent} p-6 sm:p-8`}>
      <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-gray-600">{copy.eyebrow}</p>
      <h2 className="mt-2 font-display text-[1.5rem] leading-tight text-gray-900">{copy.heading}</h2>
      <p className="mt-2 text-[15px] text-gray-700">{copy.line}</p>

      {profile.reviewNote && status !== 'submitted' && (
        <div className="mt-5 bg-gray-50 border border-gray-200 p-4">
          <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-gray-600">Note from our team</p>
          <p className="mt-1.5 text-[15px] text-gray-900 whitespace-pre-wrap">{profile.reviewNote}</p>
        </div>
      )}

      {status === 'changes_requested' && (
        <div className="mt-5 space-y-3">
          <label className="block">
            <span className="text-[13px] font-semibold text-gray-800">Message to the team (optional)</span>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={1000}
              rows={3}
              placeholder="What did you change?"
              className="mt-1.5 w-full border border-gray-300 p-3 text-[14px] focus:outline-none focus:border-gray-900"
            />
          </label>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onEditProfile}
              className="inline-flex items-center h-11 px-5 rounded-full border border-gray-900 text-gray-900 text-[14px] font-semibold hover:bg-gray-100 transition-colors"
            >
              Edit my profile
            </button>
            <button
              type="button"
              onClick={resubmit}
              disabled={sending}
              className="inline-flex items-center h-11 px-5 rounded-full bg-gray-900 text-white text-[14px] font-semibold hover:bg-green-700 transition-colors disabled:opacity-60"
            >
              {sending ? 'Sending…' : 'Resubmit for review'}
            </button>
          </div>
        </div>
      )}

      {(status === 'rejected' || status === 'suspended') && (
        <Link
          to="/contact"
          className="mt-5 inline-flex items-center h-11 px-5 rounded-full bg-gray-900 text-white text-[14px] font-semibold hover:bg-green-700 transition-colors"
        >
          Contact us
        </Link>
      )}
    </div>
  );
}
