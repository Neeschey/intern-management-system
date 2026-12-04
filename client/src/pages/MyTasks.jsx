import { useEffect, useState } from 'react';
import api, { errMsg } from '../api';
import { useAuth } from '../auth.jsx';
import { Badge, Count, Skeleton, PriorityBadge, btnGhost, btnPrimary, card, Empty, ErrorText, Field, fmtDate, fmtDateTime, input, isOverdue, Modal, STATUSES, useSave } from '../components/ui.jsx';

// "Due today" / "Due in 3 days" / "2 days overdue". Same UTC-day rule as isOverdue in ui.jsx.
function dueText(t) {
  const days = Math.floor(Date.parse(t.deadline) / 86400000) - Math.floor(Date.now() / 86400000);
  if (t.status === 'Completed') return `Due ${fmtDate(t.deadline)}`;
  if (days < 0) return `${-days} day${days === -1 ? '' : 's'} overdue · was due ${fmtDate(t.deadline)}`;
  if (days === 0) return 'Due today';
  if (days === 1) return 'Due tomorrow';
  return `Due in ${days} days · ${fmtDate(t.deadline)}`;
}

function SubmitModal({ task, onSaved, onClose }) {
  const [form, setForm] = useState({ description: '', githubUrl: '', docUrl: '', ...task.submission });
  const { busy, error, run } = useSave(onSaved);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = (e) => {
    e.preventDefault();
    run(() => api.post(`/tasks/${task._id}/submit`, { description: form.description, githubUrl: form.githubUrl.trim(), docUrl: form.docUrl.trim() }));
  };

  return (
    <Modal title={`Submit: ${task.title}`} onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        <ErrorText>{error}</ErrorText>
        {task.reviewStatus === 'rejected' && (
          <p className="text-sm text-red-700 bg-red-50 rounded-md p-3">
            <b>Your admin asked for changes</b>{task.feedback ? `: ${task.feedback}` : '.'}
          </p>
        )}
        {task.description && <p className="text-sm text-neutral-600 break-words">{task.description}</p>}
        <p className="text-sm text-neutral-500">Fill in at least one.</p>
        <Field label="What did you do?"><textarea className={input} rows={4} maxLength={2000} value={form.description} onChange={set('description')} /></Field>
        <Field label="GitHub URL"><input className={input} type="url" placeholder="https://github.com/…" value={form.githubUrl} onChange={set('githubUrl')} /></Field>
        <Field label="Document link"><input className={input} type="url" placeholder="https://docs.google.com/…" value={form.docUrl} onChange={set('docUrl')} /></Field>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className={btnGhost} onClick={onClose}>Cancel</button>
          <button className={btnPrimary} disabled={busy}>{busy ? 'Submitting…' : 'Submit work'}</button>
        </div>
      </form>
    </Modal>
  );
}

function TaskCard({ t, starting, onStart, onSubmit }) {
  const s = t.submission || {};
  const hasSubmission = t.reviewStatus !== 'none' && s.submittedAt;
  // Lime goes on the one thing to do next: Start a pending task, otherwise Submit.
  const pending = t.status === 'Pending';
  return (
    <div className="bg-white rounded-md border border-neutral-200 p-4 space-y-2">
      <div className="flex flex-wrap gap-2 items-center">
        <p className="font-medium mr-auto break-words min-w-0">{t.title}</p>
        <PriorityBadge task={t} />
        <Badge>{t.status}</Badge>
        {isOverdue(t) && <Badge>Overdue</Badge>}
      </div>
      {t.description && <p className="text-sm text-neutral-600 break-words">{t.description}</p>}
      <p className={`text-xs ${isOverdue(t) ? 'text-red-700 font-medium' : 'text-neutral-500'}`}>{dueText(t)}{t.startedAt && ` · Started ${fmtDateTime(t.startedAt)}`}{t.completedAt && ` · Finished ${fmtDateTime(t.completedAt)}`}</p>

      {hasSubmission && (
        <div className="text-sm border-l-2 border-ink pl-3 space-y-1">
          <p className="font-medium">
            {t.reviewStatus === 'submitted' && `Submitted ${fmtDate(s.submittedAt)}, waiting for review`}
            {t.reviewStatus === 'approved' && `Approved${t.feedback ? `: ${t.feedback}` : ''}`}
            {t.reviewStatus === 'rejected' && <span className="text-red-700">Changes requested{t.feedback ? `: ${t.feedback}` : ''}</span>}
          </p>
          {s.description && <p className="text-neutral-600 break-words line-clamp-3">{s.description}</p>}
          {s.githubUrl && <p><a className="underline underline-offset-4 break-all" href={s.githubUrl} target="_blank" rel="noreferrer">{s.githubUrl}</a></p>}
          {s.docUrl && <p><a className="underline underline-offset-4 break-all" href={s.docUrl} target="_blank" rel="noreferrer">{s.docUrl}</a></p>}
        </div>
      )}

      {t.status !== 'Completed' && (
        <div className="flex flex-wrap gap-2 pt-1">
          {pending && <button className={btnPrimary} disabled={starting} onClick={() => onStart(t)}>{starting ? 'Starting…' : 'Start task'}</button>}
          <button className={pending || t.reviewStatus === 'submitted' ? btnGhost : btnPrimary} onClick={() => onSubmit(t)}>
            {t.reviewStatus === 'submitted' ? 'Edit submission' : t.reviewStatus === 'rejected' ? 'Resubmit' : 'Submit work'}
          </button>
        </div>
      )}
    </div>
  );
}

export default function MyTasks() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState(null);
  const [submitting, setSubmitting] = useState(null);
  const [startingId, setStartingId] = useState(null);
  const [error, setError] = useState('');

  const load = () => api.get('/tasks/mine').then((r) => { setTasks(r.data); setError(''); }).catch((e) => setError(errMsg(e)));
  useEffect(() => { load(); }, []);

  const start = (t) => {
    setStartingId(t._id);
    api.patch(`/tasks/${t._id}/start`).then(load, (e) => setError(errMsg(e))).finally(() => setStartingId(null));
  };

  const open = (tasks || []).filter((t) => t.status !== 'Completed');
  const done = (tasks || []).filter((t) => t.status === 'Completed');
  const overdue = open.filter(isOverdue).length;
  const summary = !tasks ? '' : !open.length ? 'Nothing open right now.' : `${open.length} open task${open.length === 1 ? '' : 's'}${overdue ? `, ${overdue} overdue` : ''}.`;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Hi, {user.name.split(' ')[0]}</h1>
        <p className="text-sm text-neutral-500">{summary}</p>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {STATUSES.map((s) => (
          <div key={s} className={`${card} p-4`}>
            <p className="text-xs sm:text-sm text-neutral-500">{s}</p>
            <p className="text-2xl font-semibold mt-1"><Count value={tasks && tasks.filter((t) => t.status === s).length} /></p>
          </div>
        ))}
      </div>
      <ErrorText>{error}</ErrorText>

      {open.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-neutral-500">To do</h2>
          {open.map((t) => <TaskCard key={t._id} t={t} starting={startingId === t._id} onStart={start} onSubmit={setSubmitting} />)}
        </section>
      )}

      {done.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-neutral-500">Completed</h2>
          {done.map((t) => <TaskCard key={t._id} t={t} onSubmit={setSubmitting} />)}
        </section>
      )}

      {tasks && !tasks.length && <Empty>No tasks assigned to you yet. Your admin will add some soon.</Empty>}
      {!tasks && !error && <Skeleton rows={2} height="h-28" />}

      {submitting && <SubmitModal task={submitting} onClose={() => setSubmitting(null)} onSaved={() => { setSubmitting(null); load(); }} />}
    </div>
  );
}
