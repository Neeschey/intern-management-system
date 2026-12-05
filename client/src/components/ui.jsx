// Small shared UI pieces so every page looks the same.
import { useEffect, useRef, useState } from 'react';
import { errMsg } from '../api';

const btn = 'px-3 py-1.5 rounded-md text-sm font-medium disabled:opacity-50';
export const btnPrimary = `${btn} bg-lime text-coal border border-coal hover:bg-coal hover:text-lime`;
export const btnGhost = `${btn} border border-neutral-300 bg-white hover:bg-neutral-50`;
export const btnDanger = `${btn} text-red-700 hover:bg-red-50`;
// Cards that lift on hover (dashboard tiles, intern stats).
export const card = 'card-spot bg-white rounded-md border border-neutral-200 transition duration-200 ease-out hover:-translate-y-1 hover:shadow-lg hover:border-neutral-300 motion-reduce:transition-none motion-reduce:hover:transform-none';
export const input = 'w-full border border-neutral-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ink';

const colors = {
  Pending: 'bg-white text-neutral-700 ring-1 ring-neutral-300',
  'In Progress': 'bg-neutral-200 text-ink',
  Completed: 'bg-ink text-white',
  High: 'bg-white text-ink font-semibold ring-2 ring-ink',
  Medium: 'bg-neutral-100 text-neutral-800',
  Low: 'bg-neutral-100 text-neutral-700',
  active: 'bg-neutral-100 text-ink',
  inactive: 'bg-neutral-200 text-neutral-600',
  submitted: 'bg-lime text-coal',
  approved: 'bg-ink text-white',
  rejected: 'bg-white text-red-700 ring-1 ring-red-300',
  Overdue: 'bg-red-600 text-snow',
};

export function Badge({ children }) {
  return <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${colors[children] || 'bg-neutral-100'}`}>{children}</span>;
}

// The server raises a priority near the deadline (effectivePriority); show it, and say when it was raised.
export function PriorityBadge({ task }) {
  const shown = task.effectivePriority ?? task.priority;
  return (
    <>
      <Badge>{shown}</Badge>
      {shown !== task.priority && (
        <span className="text-xs text-neutral-500" title={`Raised automatically because the deadline is close (set to ${task.priority})`}>↑ auto</span>
      )}
    </>
  );
}

// A figure that counts up (CSS only, see .count in index.css). The real number stays in the page for screen readers.
export function Count({ value }) {
  if (value == null) return '-';
  return (
    <>
      <span className="sr-only">{value}</span>
      <span key={value} aria-hidden="true" className="count" style={{ '--n': value }} />
    </>
  );
}

export const STATUSES = ['Pending', 'In Progress', 'Completed'];
export const PRIORITIES = ['Low', 'Medium', 'High'];

// Deadlines are saved as midnight UTC, so a task is overdue only once its whole due day has passed.
export const isOverdue = (t) => t.status !== 'Completed' && new Date(t.deadline).getTime() + 86400000 < Date.now();
// Date-only values (deadline, joining date) are saved as midnight UTC: format in UTC so no timezone shows the day before.
export const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : '-');
export const fmtDateTime = (d) => new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
// Finished by the end of the due day (same day rule as isOverdue). Undefined until the task is completed.
export const finishedOnTime = (t) => (t.completedAt ? new Date(t.completedAt).getTime() <= new Date(t.deadline).getTime() + 86400000 : undefined);

// created -> started -> submitted -> finished, only the steps that have happened.
export function Timeline({ task }) {
  const steps = [
    ['Created', task.createdAt],
    ['Started', task.startedAt],
    ['Submitted', task.reviewStatus !== 'none' && task.submission?.submittedAt],
    ['Finished', task.completedAt],
  ].filter(([, at]) => at);
  return (
    <ol className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-neutral-500 w-full">
      {steps.map(([label, at]) => (
        <li key={label}><span className="font-medium text-neutral-700">{label}</span> {fmtDateTime(at)}</li>
      ))}
    </ol>
  );
}
export const toInputDate = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');

export function Field({ label, children }) {
  return (
    <label className="block">
      <span className="block text-sm font-medium text-neutral-700 mb-1">{label}</span>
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
      className="m-auto p-0 bg-white rounded-md shadow-2xl w-[calc(100%-2rem)] max-w-lg backdrop:bg-black/40">
      <div className="max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-3 border-b">
          <h2 className="font-semibold">{title}</h2>
          <button onClick={onClose} className="text-neutral-500 hover:text-neutral-700 text-xl" aria-label="Close">×</button>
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

// Grey placeholder bars in the shape of the content, shown while a list loads.
export function Skeleton({ rows = 3, height = 'h-16' }) {
  return (
    <div className="space-y-2 p-2" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className={`${height} rounded-md bg-neutral-100 animate-pulse motion-reduce:animate-none`} />
      ))}
    </div>
  );
}

// First letters of a name in a small black circle.
export function Avatar({ name, size = 'w-8 h-8 text-xs' }) {
  const initials = name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  return <span aria-hidden="true" className={`${size} shrink-0 rounded-full bg-coal text-lime font-semibold inline-flex items-center justify-center`}>{initials}</span>;
}

export function Empty({ children }) {
  return <p className="text-center text-neutral-500 py-10">{children}</p>;
}
