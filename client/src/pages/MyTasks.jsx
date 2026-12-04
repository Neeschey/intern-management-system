import { useEffect, useState } from 'react';
import api, { errMsg } from '../api';
import { Badge, btnGhost, btnPrimary, Empty, ErrorText, Field, fmtDate, input, isOverdue, Modal } from '../components/ui.jsx';

function SubmitModal({ task, onSaved, onClose }) {
  const [form, setForm] = useState({ description: '', githubUrl: '', docUrl: '', ...task.submission });
  const [error, setError] = useState('');
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post(`/tasks/${task._id}/submit`, {
        description: form.description, githubUrl: form.githubUrl.trim(), docUrl: form.docUrl.trim(),
      });
      onSaved(data);
    } catch (err) {
      setError(errMsg(err));
    }
  };

  return (
    <Modal title={`Submit: ${task.title}`} onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        <ErrorText>{error}</ErrorText>
        <p className="text-sm text-slate-500">Fill in at least one.</p>
        <Field label="What did you do?"><textarea className={input} rows={4} value={form.description} onChange={set('description')} /></Field>
        <Field label="GitHub URL"><input className={input} type="url" placeholder="https://github.com/…" value={form.githubUrl} onChange={set('githubUrl')} /></Field>
        <Field label="Document link"><input className={input} type="url" placeholder="https://docs.google.com/…" value={form.docUrl} onChange={set('docUrl')} /></Field>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className={btnGhost} onClick={onClose}>Cancel</button>
          <button className={btnPrimary}>Submit work</button>
        </div>
      </form>
    </Modal>
  );
}

export default function MyTasks() {
  const [tasks, setTasks] = useState(null);
  const [submitting, setSubmitting] = useState(null);
  const [error, setError] = useState('');

  const load = () => api.get('/tasks/mine').then((r) => setTasks(r.data)).catch((e) => setError(errMsg(e)));
  useEffect(() => { load(); }, []);

  const start = async (t) => {
    try {
      await api.patch(`/tasks/${t._id}/start`);
      load();
    } catch (e) {
      setError(errMsg(e));
    }
  };

  const counts = ['Pending', 'In Progress', 'Completed'].map((s) => [s, (tasks || []).filter((t) => t.status === s).length]);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">My Tasks</h1>
      <div className="flex flex-wrap gap-2 text-sm">
        {counts.map(([s, n]) => <span key={s} className="bg-white border border-slate-200 rounded-md px-3 py-1">{s}: <b>{n}</b></span>)}
      </div>
      <ErrorText>{error}</ErrorText>

      <div className="space-y-3">
        {(tasks || []).map((t) => (
          <div key={t._id} className="bg-white rounded-lg border border-slate-200 p-4 space-y-2">
            <div className="flex flex-wrap gap-2 items-center">
              <p className="font-medium mr-auto">{t.title}</p>
              <Badge>{t.priority}</Badge>
              <Badge>{t.status}</Badge>
              {isOverdue(t) && <Badge>Overdue</Badge>}
            </div>
            {t.description && <p className="text-sm text-slate-600">{t.description}</p>}
            <p className="text-xs text-slate-500">Due {fmtDate(t.deadline)}</p>

            {t.reviewStatus === 'submitted' && <p className="text-sm text-purple-700">Submitted on {fmtDate(t.submission?.submittedAt)}, waiting for review.</p>}
            {t.reviewStatus === 'rejected' && <p className="text-sm text-red-700 bg-red-50 rounded-md p-2">Changes requested{t.feedback ? `: ${t.feedback}` : ''}</p>}
            {t.reviewStatus === 'approved' && <p className="text-sm text-green-700">Approved{t.feedback ? `: ${t.feedback}` : ''}</p>}

            <div className="flex gap-2">
              {t.status === 'Pending' && <button className={btnGhost} onClick={() => start(t)}>Start task</button>}
              {t.status !== 'Completed' && (
                <button className={btnPrimary} onClick={() => setSubmitting(t)}>
                  {t.reviewStatus === 'submitted' ? 'Edit submission' : 'Submit work'}
                </button>
              )}
            </div>
          </div>
        ))}
        {tasks && !tasks.length && <Empty>No tasks assigned to you yet.</Empty>}
        {!tasks && !error && <Empty>Loading…</Empty>}
      </div>

      {submitting && <SubmitModal task={submitting} onClose={() => setSubmitting(null)} onSaved={() => { setSubmitting(null); load(); }} />}
    </div>
  );
}
