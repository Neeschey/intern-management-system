import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import ChangePassword from './ChangePassword.jsx';

const adminLinks = [
  { to: '/admin', label: 'Dashboard', end: true },
  { to: '/admin/interns', label: 'Interns' },
  { to: '/admin/tasks', label: 'Tasks' },
];
const internLinks = [{ to: '/intern', label: 'My Tasks', end: true }];

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const [pwOpen, setPwOpen] = useState(false);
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
  const links = user.role === 'admin' ? adminLinks : internLinks;
  return (
    <div className="min-h-screen bg-white text-ink">
      <header className="bg-ink text-white">
        <div className="max-w-6xl mx-auto px-4 py-2 sm:py-0 sm:h-14 flex flex-wrap sm:flex-nowrap items-center gap-x-6 gap-y-1">
          <span className="font-bold tracking-tight text-white whitespace-nowrap">Qubenix IMS</span>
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
