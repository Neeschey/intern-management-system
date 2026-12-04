import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errMsg } from '../api';
import { ErrorText } from '../components/ui.jsx';

const cards = [
  { key: 'totalInterns', label: 'Total interns' },
  { key: 'activeInterns', label: 'Active interns' },
  { key: 'totalTasks', label: 'Total tasks' },
  { key: 'completedTasks', label: 'Completed' },
  { key: 'pendingTasks', label: 'Pending' },
  { key: 'inProgressTasks', label: 'In progress' },
];

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/dashboard/stats').then((r) => setStats(r.data)).catch((e) => setError(errMsg(e)));
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <ErrorText>{error}</ErrorText>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {cards.map((c) => (
          <div key={c.key} className="bg-white rounded-md border border-neutral-200 p-5">
            <p className="text-sm text-neutral-500">{c.label}</p>
            <p className="text-3xl font-semibold mt-1">{stats ? stats[c.key] : '–'}</p>
          </div>
        ))}
      </div>
      {stats?.awaitingReview > 0 && (
        <Link to="/admin/tasks?review=1" className="block bg-lime border border-ink text-ink font-medium rounded-md p-4 hover:bg-ink hover:text-lime">
          {stats.awaitingReview} submission{stats.awaitingReview > 1 ? 's' : ''} waiting for your review →
        </Link>
      )}
    </div>
  );
}
