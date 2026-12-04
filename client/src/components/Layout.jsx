import { useState } from 'react';
import { NavLink } from 'react-router-dom';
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
  const links = user.role === 'admin' ? adminLinks : internLinks;
  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 py-2 sm:py-0 sm:h-14 flex flex-wrap sm:flex-nowrap items-center gap-x-6 gap-y-1">
          <span className="font-semibold text-indigo-600 whitespace-nowrap">Qubenix IMS</span>
          <nav className="flex gap-1 overflow-x-auto order-last w-full sm:order-none sm:w-auto">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.end}
                className={({ isActive }) => `px-3 py-1.5 rounded-md text-sm whitespace-nowrap ${isActive ? 'bg-indigo-50 text-indigo-700 font-medium' : 'text-slate-600 hover:bg-slate-100'}`}>
                {l.label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-3 text-sm">
            <span className="hidden sm:inline text-slate-500">{user.name}</span>
            <button onClick={() => setPwOpen(true)} className="text-slate-600 hover:text-indigo-600 whitespace-nowrap">Change password</button>
            <button onClick={logout} className="text-slate-600 hover:text-red-600 whitespace-nowrap">Log out</button>
          </div>
        </div>
      </header>
      {pwOpen && <ChangePassword onClose={() => setPwOpen(false)} />}
      <main className="max-w-6xl mx-auto px-4 py-6">{children}</main>
    </div>
  );
}
