// New password + confirmation, with a length meter. Used by reset-password and set-password.
import { useState } from 'react';
import { Eye, EyeOff, ArrowRight } from 'lucide-react';
import { authField, authLabel, authPrimary } from './AuthLayout';

const STRENGTH = [
  [0, 'Too short'], [6, 'Fair'], [8, 'Good'], [12, 'Strong'],
];

export default function NewPasswordForm({ onSubmit, loading, submitLabel }) {
  const [form, setForm] = useState({ password: '', confirm: '' });
  const [show, setShow] = useState(false);
  const mismatch = form.confirm && form.confirm !== form.password;
  const len = form.password.length;
  const level = len >= 12 ? 3 : len >= 8 ? 2 : len >= 6 ? 1 : 0;

  return (
    <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); onSubmit(form); }}>
      <div>
        <label htmlFor="np-password" className={authLabel}>New password</label>
        <div className="relative">
          <input id="np-password" type={show ? 'text' : 'password'} required minLength={6} autoComplete="new-password"
            value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })}
            className={`${authField} pr-12`} aria-describedby="np-strength" />
          <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide passwords' : 'Show passwords'} aria-pressed={show}
            className="absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center text-gray-500 hover:text-gray-900">
            {show ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
        <div id="np-strength" className="mt-2 flex items-center gap-3" aria-live="polite">
          <div className="flex-1 grid grid-cols-3 gap-1" aria-hidden="true">
            {[1, 2, 3].map((n) => (
              <span key={n} className={`h-1 rounded-full ${len && level >= n ? (level === 1 ? 'bg-yellow-500' : 'bg-green-700') : 'bg-gray-900/10'}`} />
            ))}
          </div>
          <span className="text-[12px] text-gray-600 w-16 text-right">{len ? STRENGTH[level][1] : 'Min. 6'}</span>
        </div>
      </div>

      <div>
        <label htmlFor="np-confirm" className={authLabel}>Confirm password</label>
        <input id="np-confirm" type={show ? 'text' : 'password'} required autoComplete="new-password"
          value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })}
          className={`${authField} ${mismatch ? 'border-red-600' : ''}`} aria-invalid={!!mismatch} aria-describedby="np-confirm-msg" />
        <p id="np-confirm-msg" className="mt-1.5 min-h-[1.25rem] text-[13px] text-red-700">{mismatch ? 'The passwords don’t match yet.' : ''}</p>
      </div>

      <button type="submit" disabled={loading || len < 6 || !form.confirm || mismatch} className={authPrimary}>
        {loading ? 'Saving…' : <>{submitLabel} <ArrowRight size={16} aria-hidden="true" /></>}
      </button>
    </form>
  );
}
