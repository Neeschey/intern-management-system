import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errMsg } from '../api';
import { ErrorText } from '../components/ui.jsx';

const cards = [
  { key: 'totalInterns', label: 'Total interns', color: 'text-indigo-600' },
  { key: 'activeInterns', label: 'Active interns', color: 'text-green-600' },
  { key: 'totalTasks', label: 'Total tasks', color: 'text-slate-800' },
  { key: 'completedTasks', label: 'Completed', color: 'text-green-600' },
  { key: 'pendingTasks', label: 'Pending', color: 'text-amber-600' },
  { key: 'inProgressTasks', label: 'In progress', color: 'text-blue-600' },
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
          <div key={c.key} className="bg-white rounded-lg border border-slate-200 p-5">
            <p className="text-sm text-slate-500">{c.label}</p>
            <p className={`text-3xl font-semibold mt-1 ${c.color}`}>{stats ? stats[c.key] : '–'}</p>
          </div>
        ))}
      </div>
      {stats?.awaitingReview > 0 && (
        <Link to="/admin/tasks?review=1" className="block bg-purple-50 border border-purple-200 text-purple-800 rounded-lg p-4 hover:bg-purple-100">
          {stats.awaitingReview} submission{stats.awaitingReview > 1 ? 's' : ''} waiting for your review →
        </Link>
      )}
    </div>
  );
}
