import { useEffect, useState } from 'react';
import { useAuth } from '../auth.jsx';
import { btnPrimary, input, Field, ErrorText, useSave } from '../components/ui.jsx';

// Shown in dev, or on a deployed demo when VITE_DEMO_LOGINS=true. These are the seeded test accounts, never real ones.
const DEMO = import.meta.env.DEV || import.meta.env.VITE_DEMO_LOGINS === 'true';
const DEMO_ACCOUNTS = [
  ['Try as admin', 'admin@qubenix.ai', 'admin123'],
  ['Try as intern', 'aarav@qubenix.ai', 'intern123'],
];

export default function Login() {
  const { login } = useAuth();
  const [form, setForm] = useState({ email: '', password: '' });
  const { busy, error, run } = useSave(); // App.jsx redirects once user is set

  // The free host sleeps when idle and takes ~30s to wake: say so instead of looking broken.
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!busy) return;
    const t = setTimeout(() => setSlow(true), 4000);
    return () => { clearTimeout(t); setSlow(false); };
  }, [busy]);

  const submit = (e) => {
    e.preventDefault();
    run(() => login(form.email, form.password));
  };

  return (
    <div className="min-h-screen bg-white flex items-center justify-center p-4">
      <form onSubmit={submit} className="bg-white w-full max-w-sm rounded-md border border-neutral-200 p-6 space-y-4">
        <div>
          <h1 className="text-xl font-semibold text-ink">Intern Management System</h1>
          <p className="text-sm text-neutral-500">Qubenix AI · Sign in to continue</p>
        </div>
        <ErrorText>{error}</ErrorText>
        {slow && <p className="text-sm text-neutral-600 bg-neutral-100 rounded-md px-3 py-2">Waking the server up. Free hosting sleeps when idle, so the first sign-in can take up to 30 seconds.</p>}
        <Field label="Email">
          <input className={input} type="email" required autoComplete="email" value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </Field>
        <Field label="Password">
          <input className={input} type="password" required autoComplete="current-password" value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </Field>
        <button className={`${btnPrimary} w-full py-2`} disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        {DEMO && (
          <div className="border-t border-neutral-200 pt-3 space-y-2">
            <p className="text-xs text-neutral-500">Demo accounts: fills the form, then press Sign in.</p>
            <div className="flex gap-2">
              {DEMO_ACCOUNTS.map(([label, email, password]) => (
                <button key={email} type="button" className="flex-1 border border-neutral-300 rounded-md px-3 py-1.5 text-sm hover:bg-neutral-50" onClick={() => setForm({ email, password })}>{label}</button>
              ))}
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
