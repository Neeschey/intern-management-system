import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import ChangePassword from './ChangePassword.jsx';
import { isDark, prepareThemeSwitch, toggleTheme } from '../theme.js';

const adminLinks = [
  { to: '/admin', label: 'Dashboard', end: true },
  { to: '/admin/interns', label: 'Interns' },
  { to: '/admin/tasks', label: 'Tasks' },
];
const internLinks = [{ to: '/intern', label: 'My Tasks', end: true }];

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const [pwOpen, setPwOpen] = useState(false);
  const [dark, setDark] = useState(isDark);
  const { pathname } = useLocation();
  // Feeds the card light in index.css. Writes a CSS variable straight to the element, so React never re-renders on mouse move.
  useEffect(() => {
    const move = (e) => {
      const el = e.target.closest?.('.card-spot');
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - r.left}px`);
      el.style.setProperty('--my', `${e.clientY - r.top}px`);
    };
    document.addEventListener('pointermove', move);
    return () => document.removeEventListener('pointermove', move);
  }, []);
  useEffect(prepareThemeSwitch, []);
  const links = user.role === 'admin' ? adminLinks : internLinks;
  return (
    <div className="min-h-screen bg-white text-ink dark:bg-[#0b0b0b]">
      <header className="theme-fixed bg-ink text-white">
        <div className="max-w-6xl mx-auto px-4 py-2 sm:py-0 sm:h-14 flex flex-wrap sm:flex-nowrap items-center gap-x-6 gap-y-1">
          <span className="flex items-center gap-2 font-bold tracking-tight text-white whitespace-nowrap">
            {/* Same mark as the intro and login: a lime dot in a dark tile. */}
            <span aria-hidden="true" className="w-6 h-6 rounded-[7px] bg-neutral-900 border border-neutral-700 grid place-items-center">
              <span className="w-2.5 h-2.5 rounded-full bg-lime" />
            </span>
            FOMO
          </span>
          <nav className="flex gap-1 overflow-x-auto order-last w-full sm:order-none sm:w-auto">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.end}
                className={({ isActive }) => `px-3 py-1.5 rounded-md text-sm whitespace-nowrap ${isActive ? 'bg-white text-ink font-medium' : 'text-neutral-300 hover:bg-white/10 hover:text-white'}`}>
                {l.label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-3 text-sm">
            <span className="hidden sm:inline text-neutral-400">{user.name}</span>
            {/* Theme switch: the knob slides and turns lime in dark mode. */}
            <button role="switch" aria-checked={dark} aria-label="Dark mode" title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
              onClick={() => toggleTheme() && setDark(!dark)}
              className="relative w-14 h-7 rounded-full border border-neutral-600 bg-neutral-800 transition-colors hover:border-neutral-400 shrink-0">
              <span className={`absolute top-0.5 left-0.5 w-[22px] h-[22px] rounded-full grid place-items-center text-coal transition-transform duration-500 ease-[cubic-bezier(.65,0,.25,1)] ${dark ? 'translate-x-7 bg-lime' : 'bg-white'}`}>
                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                  {dark
                    ? <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" fill="currentColor" />
                    : <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>}
                </svg>
              </span>
            </button>
            <button onClick={() => setPwOpen(true)} className="text-neutral-300 hover:text-white whitespace-nowrap">Change password</button>
            <button onClick={logout} className="text-neutral-300 hover:text-white whitespace-nowrap">Log out</button>
          </div>
        </div>
      </header>
      {pwOpen && <ChangePassword onClose={() => setPwOpen(false)} />}
      <main key={pathname} className="page-in max-w-6xl mx-auto px-4 py-6">{children}</main>
    </div>
  );
}
