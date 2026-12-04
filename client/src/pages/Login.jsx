import { useState } from 'react';
import { useAuth } from '../auth.jsx';
import { btnPrimary, input, Field, ErrorText, useSave } from '../components/ui.jsx';

export default function Login() {
  const { login } = useAuth();
  const [form, setForm] = useState({ email: '', password: '' });
  const { busy, error, run } = useSave(); // App.jsx redirects once user is set

  const submit = (e) => {
    e.preventDefault();
    run(() => login(form.email, form.password));
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <form onSubmit={submit} className="bg-white w-full max-w-sm rounded-xl shadow-sm border border-slate-200 p-6 space-y-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-800">Intern Management System</h1>
          <p className="text-sm text-slate-500">Qubenix AI · Sign in to continue</p>
        </div>
        <ErrorText>{error}</ErrorText>
        <Field label="Email">
          <input className={input} type="email" required autoComplete="email" value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </Field>
        <Field label="Password">
          <input className={input} type="password" required autoComplete="current-password" value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </Field>
        <button className={`${btnPrimary} w-full py-2`} disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </div>
  );
}
