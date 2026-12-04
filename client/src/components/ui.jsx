// Small shared UI pieces so every page looks the same.

export const btn = 'px-3 py-1.5 rounded-md text-sm font-medium disabled:opacity-50';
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

export const isOverdue = (t) => t.status !== 'Completed' && new Date(t.deadline) < new Date();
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

export function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50" onClick={onClose}>
      <div className="bg-white rounded-lg shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}
        role="dialog" aria-modal="true" aria-label={title}>
        <div className="flex items-center justify-between px-5 py-3 border-b">
          <h2 className="font-semibold">{title}</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700 text-xl" aria-label="Close">×</button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export function ErrorText({ children }) {
  return children ? <p className="text-sm text-red-600 bg-red-50 rounded-md px-3 py-2">{children}</p> : null;
}

export function Empty({ children }) {
  return <p className="text-center text-slate-500 py-10">{children}</p>;
}
