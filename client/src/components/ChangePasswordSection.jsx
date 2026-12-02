import { useState } from 'react';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { Eye, EyeOff } from 'lucide-react';
import { Panel, input, label, btn } from './dashboard/ui';

const FIELDS = [
  { key: 'currentPassword', label: 'Current password', autoComplete: 'current-password' },
  { key: 'newPassword', label: 'New password', autoComplete: 'new-password', hint: 'At least 6 characters.' },
  { key: 'confirmPassword', label: 'Type the new password again', autoComplete: 'new-password' },
];

export default function ChangePasswordSection() {
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [saving, setSaving] = useState(false);
  const [shown, setShown] = useState({});

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.newPassword !== form.confirmPassword) {
      toast.error('The two new passwords don’t match.');
      return;
    }
    if (form.newPassword.length < 6) {
      toast.error('Your new password needs at least 6 characters.');
      return;
    }
    setSaving(true);
    try {
      await api.post('/auth/change-password', {
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });
      toast.success('Password changed');
      setForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'We couldn’t change your password. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Panel title="Change your password">
      <form onSubmit={handleSubmit} className="space-y-4 max-w-md">
        {FIELDS.map(({ key, label: text, autoComplete, hint }) => (
          <div key={key}>
            <label htmlFor={`pw-${key}`} className={label}>{text}</label>
            <div className="relative">
              <input
                id={`pw-${key}`}
                type={shown[key] ? 'text' : 'password'}
                required
                autoComplete={autoComplete}
                value={form[key]}
                onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                className={`${input} pr-11`}
              />
              <button type="button" onClick={() => setShown((s) => ({ ...s, [key]: !s[key] }))}
                aria-label={shown[key] ? 'Hide password' : 'Show password'}
                className="absolute right-1 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center text-gray-500 hover:text-gray-900">
                {shown[key] ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
              </button>
            </div>
            {hint && <p className="mt-1 text-[12.5px] text-gray-600">{hint}</p>}
          </div>
        ))}
        <button type="submit" disabled={saving} className={btn}>
          {saving ? 'Saving…' : 'Change password'}
        </button>
      </form>
    </Panel>
  );
}
