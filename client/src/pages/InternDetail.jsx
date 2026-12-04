import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { errMsg } from '../api';
import { Badge, PriorityBadge, btnGhost, Empty, ErrorText, finishedOnTime, fmtDate, isOverdue, Timeline } from '../components/ui.jsx';
import { InternForm } from './Interns.jsx';

export default function InternDetail() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);

  const load = () => api.get(`/interns/${id}`).then((r) => setData(r.data)).catch((e) => setError(errMsg(e)));
  useEffect(() => { load(); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (error) return <ErrorText>{error}</ErrorText>;
  if (!data) return <Empty>Loading…</Empty>;
  const { intern, tasks } = data;
  const done = tasks.filter((t) => t.status === 'Completed').length;
  const onTime = tasks.filter((t) => finishedOnTime(t) === true).length;

  return (
    <div className="space-y-6">
      <Link to="/admin/interns" className="text-sm font-medium underline underline-offset-4 decoration-neutral-300 hover:decoration-ink">← All interns</Link>

      <div className="bg-white rounded-md border border-neutral-200 p-5 flex flex-wrap gap-6 items-start">
        <div className="w-14 h-14 rounded-full bg-ink text-white flex items-center justify-center text-xl font-semibold">
          {intern.name[0]}
        </div>
        <div className="flex-1 min-w-[200px] space-y-1 break-words">
          <h1 className="text-xl font-semibold">{intern.name} <Badge>{intern.status}</Badge></h1>
          <p className="text-sm text-neutral-600">{intern.email} · {intern.phone || 'no phone'}</p>
          <p className="text-sm text-neutral-600">{intern.department || 'No department'} · Joined {fmtDate(intern.joiningDate)}</p>
          <p className="text-sm text-neutral-600">{done} of {tasks.length} tasks completed{done > 0 && ` · ${Math.round((onTime / done) * 100)}% on time`}</p>
        </div>
        <button className={btnGhost} onClick={() => setEditing(true)}>Edit</button>
      </div>

      <div className="bg-white rounded-md border border-neutral-200">
        <h2 className="font-semibold px-5 py-3 border-b">Tasks</h2>
        {!tasks.length && <Empty>No tasks assigned yet.</Empty>}
        {tasks.map((t) => (
          <div key={t._id} className="px-5 py-3 border-t border-neutral-100 first:border-t-0 flex flex-wrap gap-2 items-center">
            <span className="font-medium mr-auto break-words min-w-0">{t.title}</span>
            <PriorityBadge task={t} />
            <Badge>{t.status}</Badge>
            {isOverdue(t) && <Badge>Overdue</Badge>}
            <span className="text-xs text-neutral-500 w-full sm:w-auto">Due {fmtDate(t.deadline)}{finishedOnTime(t) === false && ' · finished late'}</span>
            <Timeline task={t} />
          </div>
        ))}
      </div>

      {editing && <InternForm initial={intern} onClose={() => setEditing(false)} onSaved={() => { setEditing(false); load(); }} />}
    </div>
  );
}
