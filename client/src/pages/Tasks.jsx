import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api, { errMsg } from '../api';
import { Badge, Skeleton, PriorityBadge, btnDanger, btnGhost, btnPrimary, Empty, ErrorText, Field, fmtDate, fmtDateTime, input, isOverdue, Modal, PRIORITIES, STATUSES, toInputDate, useSave } from '../components/ui.jsx';

const blank = { title: '', description: '', assignedTo: '', deadline: '', priority: 'Medium' };

function TaskForm({ initial, interns, onSaved, onClose }) {
  const editing = !!initial?._id;
  const [form, setForm] = useState(editing
    ? { ...blank, ...initial, assignedTo: initial.assignedTo?._id || '', deadline: toInputDate(initial.deadline) }
    : blank);
  const { busy, error, run } = useSave(onSaved);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  // The server only keeps the task fields it allows. Status is sent only if changed here, so a stale form can't revert an intern's Start.
  const submit = (e) => {
    e.preventDefault();
    const { status, ...rest } = form;
    run(() => (editing ? api.put(`/tasks/${initial._id}`, status !== initial.status ? form : rest) : api.post('/tasks', form)));
  };

  return (
    <Modal title={editing ? 'Edit task' : 'New task'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        <ErrorText>{error}</ErrorText>
        <Field label="Title"><input className={input} required maxLength={120} value={form.title} onChange={set('title')} /></Field>
        <Field label="Description"><textarea className={input} rows={3} maxLength={2000} value={form.description} onChange={set('description')} /></Field>
        <Field label="Assign to">
          <select className={input} required value={form.assignedTo} onChange={set('assignedTo')}>
            <option value="">Select intern…</option>
            {interns.map((i) => <option key={i._id} value={i._id}>{i.name}{i.status === 'inactive' ? ' (inactive)' : ''}</option>)}
          </select>
        </Field>
        {editing && (
          <Field label="Status">
            <select className={input} value={form.status} onChange={set('status')}>
              {STATUSES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </Field>
        )}
        <div className="grid sm:grid-cols-2 gap-3">
          <Field label="Deadline"><input className={input} type="date" required value={form.deadline} onChange={set('deadline')} /></Field>
          <Field label="Priority">
            <select className={input} value={form.priority} onChange={set('priority')}>
              {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
            </select>
            <span className="block text-xs text-neutral-500 mt-1">Raised automatically as the deadline gets close.</span>
          </Field>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className={btnGhost} onClick={onClose}>Cancel</button>
          <button className={btnPrimary} disabled={busy}>{editing ? 'Save' : 'Create task'}</button>
        </div>
      </form>
    </Modal>
  );
}

function ReviewModal({ task, onSaved, onClose }) {
  const [feedback, setFeedback] = useState(task.feedback || '');
  const { busy, error, run } = useSave(onSaved);
  const s = task.submission || {};

  const decide = (decision) => run(() => api.patch(`/tasks/${task._id}/review`, { decision, feedback }));

  return (
    <Modal title={`Review: ${task.title}`} onClose={onClose}>
      <div className="space-y-4 text-sm">
        <ErrorText>{error}</ErrorText>
        <p className="text-neutral-500">Submitted by {task.assignedTo?.name} on {fmtDate(s.submittedAt)}</p>
        {s.description && <p className="whitespace-pre-wrap bg-neutral-50 rounded-md p-3">{s.description}</p>}
        {s.githubUrl && <p>GitHub: <a className="text-ink underline underline-offset-4 break-all" href={s.githubUrl} target="_blank" rel="noreferrer">{s.githubUrl}</a></p>}
        {s.docUrl && <p>Document: <a className="text-ink underline underline-offset-4 break-all" href={s.docUrl} target="_blank" rel="noreferrer">{s.docUrl}</a></p>}
        <Field label="Feedback (optional)"><textarea className={input} rows={3} maxLength={1000} value={feedback} onChange={(e) => setFeedback(e.target.value)} /></Field>
        <div className="flex flex-wrap justify-end gap-2">
          <button className={`${btnGhost} text-red-600`} disabled={busy} onClick={() => decide('rejected')}>Reject</button>
          <button className={btnPrimary} disabled={busy} onClick={() => decide('approved')}>Approve</button>
        </div>
      </div>
    </Modal>
  );
}

export default function Tasks() {
  const [params] = useSearchParams();
  const [tasks, setTasks] = useState(null);
  const [interns, setInterns] = useState([]);
  const [filters, setFilters] = useState({ status: '', priority: '', assignedTo: '', review: params.get('review') ? 'submitted' : '', overdue: params.get('overdue') ? 'overdue' : '' });
  const [editing, setEditing] = useState(null);
  const [reviewing, setReviewing] = useState(null);
  const [error, setError] = useState('');
  const [internsError, setInternsError] = useState('');
  const [version, setVersion] = useState(0);
  const load = () => setVersion((v) => v + 1);

  // The review filter is applied below in the browser. `stale` drops answers to filters that already changed.
  const { review: _review, overdue: _overdue, ...query } = filters;
  useEffect(() => {
    let stale = false;
    api.get('/tasks', { params: query })
      .then((r) => { if (!stale) { setTasks(r.data); setError(''); } })
      .catch((e) => stale || setError(errMsg(e)));
    return () => { stale = true; };
  }, [query.status, query.priority, query.assignedTo, version]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { api.get('/interns').then((r) => setInterns(r.data)).catch((e) => setInternsError(errMsg(e))); }, [version]); // counts change after a reassign

  const remove = (t) => confirm(`Delete task "${t.title}"?`) && api.delete(`/tasks/${t._id}`).then(load, (e) => setError(errMsg(e)));

  const setF = (k) => (e) => setFilters({ ...filters, [k]: e.target.value });
  const shown = (tasks || []).filter((t) => (!filters.review || t.reviewStatus === filters.review) && (!filters.overdue || isOverdue(t)));
  // Overdue task: suggest the active intern with the fewest open tasks (admin can then use Edit to reassign).
  const helper = (t) => interns
    .filter((i) => i.status === 'active' && i._id !== (t.assignedTo?._id ?? t.assignedTo))
    .sort((a, b) => a.openTasks - b.openTasks)[0];

  const reassign = (t, to) => confirm(`Move "${t.title}" to ${to.name}?`) &&
    api.put(`/tasks/${t._id}`, { assignedTo: to._id }).then(load, (e) => setError(errMsg(e)));
  // Left edge shows what needs attention: red = overdue, lime = waiting for your review.
  const edge = (t) => (isOverdue(t) ? 'border-l-red-600' : t.reviewStatus === 'submitted' ? 'border-l-lime' : 'border-l-transparent');

  const closeAndReload = () => { setEditing(null); setReviewing(null); load(); };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold mr-auto">Tasks</h1>
        <button className={btnPrimary} onClick={() => setEditing({})} disabled={!interns.length} title={interns.length ? undefined : 'Add an intern first'}>+ New task</button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
        <select className={input} value={filters.status} onChange={setF('status')} aria-label="Filter by status">
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select className={input} value={filters.priority} onChange={setF('priority')} aria-label="Filter by priority">
          <option value="">All priorities</option>
          {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
        </select>
        <select className={input} value={filters.assignedTo} onChange={setF('assignedTo')} aria-label="Filter by intern">
          <option value="">All interns</option>
          {interns.map((i) => <option key={i._id} value={i._id}>{i.name}</option>)}
        </select>
        <select className={input} value={filters.review} onChange={setF('review')} aria-label="Filter by review">
          <option value="">Any review state</option>
          <option value="submitted">Awaiting review</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
        <select className={input} value={filters.overdue} onChange={setF('overdue')} aria-label="Filter by deadline">
          <option value="">Any deadline</option>
          <option value="overdue">Overdue only</option>
        </select>
      </div>
      <ErrorText>{internsError}</ErrorText>
      <ErrorText>{error}</ErrorText>

      <div className="stagger space-y-2">
        {shown.map((t, i) => (
          <div key={t._id} style={{ '--i': Math.min(i, 8) }} className={`bg-white rounded-md border border-neutral-200 border-l-4 ${edge(t)} p-4 flex flex-wrap gap-3 items-start`}>
            <div className="flex-1 min-w-[220px] break-words">
              <p className="font-medium">{t.title}</p>
              {t.description && <p className="text-sm text-neutral-500 mt-0.5">{t.description}</p>}
              <p className="text-xs text-neutral-500 mt-1">{t.assignedTo?.name || 'Unassigned'} · Due {fmtDate(t.deadline)}{t.startedAt && ` · Started ${fmtDateTime(t.startedAt)}`}</p>
              {isOverdue(t) && helper(t) && (
                <p className="text-xs text-neutral-700 mt-2 flex flex-wrap items-center gap-2">
                  {helper(t).name} has the fewest open tasks ({helper(t).openTasks}).
                  <button className="font-medium underline underline-offset-4 hover:text-ink" onClick={() => reassign(t, helper(t))}>Reassign to {helper(t).name.split(' ')[0]}</button>
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5 items-center">
              <PriorityBadge task={t} />
              <Badge>{t.status}</Badge>
              {isOverdue(t) && <Badge>Overdue</Badge>}
              {t.reviewStatus !== 'none' && <Badge>{t.reviewStatus}</Badge>}
            </div>
            <div className="flex gap-1 w-full sm:w-auto justify-end">
              {t.reviewStatus === 'submitted' && <button className={btnPrimary} onClick={() => setReviewing(t)}>Review</button>}
              <button className={btnGhost} onClick={() => setEditing(t)}>Edit</button>
              <button className={btnDanger} onClick={() => remove(t)}>Delete</button>
            </div>
          </div>
        ))}
        {tasks && !shown.length && <Empty>No tasks match these filters.</Empty>}
        {!tasks && !error && <Skeleton rows={4} />}
      </div>

      {editing && <TaskForm initial={editing} interns={interns} onClose={() => setEditing(null)} onSaved={closeAndReload} />}
      {reviewing && <ReviewModal task={reviewing} onClose={() => setReviewing(null)} onSaved={closeAndReload} />}
    </div>
  );
}
