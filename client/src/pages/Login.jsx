import { useEffect, useState } from 'react';
import { useAuth } from '../auth.jsx';
import { btnPrimary, input, Field, ErrorText, useSave } from '../components/ui.jsx';
import TerrainBackground from '../components/TerrainBackground.jsx';
import CrowdGather from '../components/CrowdGather.jsx';
import Reveal from '../components/Reveal.jsx';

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
    <div className="theme-fixed relative min-h-[100dvh] bg-ink text-white overflow-hidden">
      <TerrainBackground className="absolute inset-0 w-full h-full" />
      {/* Darkens the left side so the headline stays readable over the moving landscape. */}
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-ink/80 via-ink/30 to-transparent" />
      {/* The tagline, drawn: people walk in across the whole page and meet in one place on the horizon. */}
      <CrowdGather className="hidden sm:block absolute inset-0 w-full h-full pointer-events-none" />

      <div className="login-in relative max-w-6xl mx-auto px-6 py-8 min-h-[100dvh] flex flex-col">
        <p className="flex items-center gap-2.5 font-bold text-xl tracking-tight">
          <span aria-hidden="true" className="w-8 h-8 rounded-[9px] bg-neutral-900 border border-neutral-700 grid place-items-center">
            <span className="w-3.5 h-3.5 rounded-full bg-lime" />
          </span>
          FOMO
        </p>

        <div className="flex-1 grid lg:grid-cols-[1fr_380px] gap-10 items-center py-10">
          <div className="max-w-2xl space-y-5">
            <Reveal as="h1" swell className="font-['Mona_Sans_Variable'] text-5xl sm:text-7xl lg:text-[5.5rem] font-semibold leading-[1] tracking-tighter"
              lines={['Run the whole', 'internship', 'in one place.']} accent="internship" />
            <Reveal className="text-neutral-300" start={3}
              lines={['Assign work, follow progress and review', 'submissions without a spreadsheet.']} />
          </div>

          <form onSubmit={submit} className="bg-white text-ink rounded-2xl p-6 space-y-4 shadow-2xl shadow-black/40">
            <div>
              <h2 className="text-2xl font-semibold">Sign in</h2>
              <p className="text-sm text-neutral-500">Use the account your admin created for you.</p>
            </div>
            <ErrorText>{error}</ErrorText>
            {slow && <p className="text-sm text-neutral-700 bg-neutral-100 rounded-md px-3 py-2">Waking the server up. Free hosting sleeps when idle, so the first sign-in can take up to 30 seconds.</p>}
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
      </div>
    </div>
  );
}
