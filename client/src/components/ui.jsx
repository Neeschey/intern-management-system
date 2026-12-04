// Small shared UI pieces so every page looks the same.
import { useEffect, useRef, useState } from 'react';
import { errMsg } from '../api';

const btn = 'px-3 py-1.5 rounded-md text-sm font-medium disabled:opacity-50';
export const btnPrimary = `${btn} bg-indigo-600 text-white hover:bg-indigo-700`;
export const btnGhost = `${btn} border border-slate-300 bg-white hover:bg-slate-50`;
export const btnDanger = `${btn} text-red-600 hover:bg-red-50`;
export const input = 'w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500';

const colors = {
  Pending: 'bg-amber-100 text-amber-800',
  'In Progress': 'bg-blue-100 text-blue-800',
  Completed: 'bg-green-100 text-green-800',
  High: 'bg-red-100 text-red-800',
  Medium: 'bg-orange-100 text-orange-800',
  Low: 'bg-slate-100 text-slate-700',
  active: 'bg-green-100 text-green-800',
  inactive: 'bg-slate-200 text-slate-600',
  submitted: 'bg-purple-100 text-purple-800',
  approved: 'bg-green-100 text-green-800',
  rejected: 'bg-red-100 text-red-800',
  Overdue: 'bg-red-600 text-white',
};

export function Badge({ children }) {
  return <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${colors[children] || 'bg-slate-100'}`}>{children}</span>;
}

export const STATUSES = ['Pending', 'In Progress', 'Completed'];
export const PRIORITIES = ['Low', 'Medium', 'High'];

// Deadlines are saved as midnight UTC, so a task is overdue only once its whole due day has passed.
export const isOverdue = (t) => t.status !== 'Completed' && new Date(t.deadline).getTime() + 86400000 < Date.now();
export const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
export const toInputDate = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');

export function Field({ label, children }) {
  return (
    <label className="block">
      <span className="block text-sm font-medium text-slate-700 mb-1">{label}</span>
      {children}
    </label>
  );
}

// Native <dialog> gives Escape, focus trapping and the backdrop. Only a press that starts on the
// backdrop closes it (mousedown, not click), so drag-selecting text out of a field doesn't.
export function Modal({ title, onClose, children }) {
  const ref = useRef(null);
  const opener = useRef(null);
  // Unmounting a dialog doesn't restore focus, so hand it back to the opener ourselves (no .close(): its queued event would re-fire onClose).
  // `??=` keeps the first opener: StrictMode remounts in dev, and by then focus is already inside the dialog.
  useEffect(() => {
    opener.current ??= document.activeElement;
    if (!ref.current.open) ref.current.showModal();
    return () => opener.current?.focus?.();
  }, []);
  return (
    <dialog ref={ref} onClose={onClose} onMouseDown={(e) => e.target === ref.current && onClose()} aria-label={title}
      className="m-auto p-0 bg-white rounded-lg shadow-xl w-[calc(100%-2rem)] max-w-lg backdrop:bg-black/40">
      <div className="max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-3 border-b">
          <h2 className="font-semibold">{title}</h2>
          <button onClick={onClose} className="text-slate-500 hover:text-slate-700 text-xl" aria-label="Close">×</button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </dialog>
  );
}

// One save at a time: tracks busy + error for a form, calls onDone on success.
export function useSave(onDone) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const run = (request) => {
    setBusy(true);
    setError('');
    request().then(onDone, (e) => { setError(errMsg(e)); setBusy(false); });
  };
  return { busy, error, run };
}

export function ErrorText({ children }) {
  return children ? <p className="text-sm text-red-600 bg-red-50 rounded-md px-3 py-2">{children}</p> : null;
}

export function Empty({ children }) {
  return <p className="text-center text-slate-500 py-10">{children}</p>;
}
