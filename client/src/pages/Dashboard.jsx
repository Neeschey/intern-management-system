import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errMsg } from '../api';
import { card, Count, ErrorText } from '../components/ui.jsx';

const cards = [
  { key: 'totalInterns', label: 'Total interns' },
  { key: 'activeInterns', label: 'Active interns' },
  { key: 'totalTasks', label: 'Total tasks' },
  { key: 'completedTasks', label: 'Completed' },
  { key: 'pendingTasks', label: 'Pending' },
  { key: 'inProgressTasks', label: 'In progress' },
];

// One neutral ramp, light to dark: statuses are an ordered progression, so darker = further along.
const SERIES = [
  { key: 'Completed', label: 'Completed', color: 'var(--color-ink)' },
  { key: 'In Progress', label: 'In progress', color: 'var(--color-neutral-600)' },
  { key: 'Pending', label: 'Pending', color: 'var(--color-neutral-400)' },
]; // bottom to top of each column

const localDay = (d) => new Date(d).toLocaleDateString('en-CA'); // YYYY-MM-DD in the viewer's timezone

// shortcut: groups in the browser from GET /tasks (fine at this size); move to a database aggregation if tasks grow into the thousands.
function lastSevenDays(tasks) {
  return Array.from({ length: 7 }, (_, i) => {
    const date = new Date(Date.now() - (6 - i) * 86400000);
    const key = localDay(date);
    const row = { key, date, label: i === 6 ? 'Today' : date.toLocaleDateString('en-GB', { weekday: 'short' }), Pending: 0, 'In Progress': 0, Completed: 0 };
    for (const t of tasks) if (localDay(t.createdAt) === key) row[t.status]++;
    row.total = row.Pending + row['In Progress'] + row.Completed;
    return row;
  });
}

// Top corners rounded (data end), flat at the bottom.
const topRounded = (x, y, w, h) => {
  const r = Math.min(4, h);
  return `M${x},${y + h}V${y + r}A${r},${r} 0 0 1 ${x + r},${y}H${x + w - r}A${r},${r} 0 0 1 ${x + w},${y + r}V${y + h}Z`;
};

function TasksChart({ days }) {
  const [hover, setHover] = useState(null);
  const W = 560, H = 230, L = 30, R = 8, T = 12, B = 30;
  const slot = (W - L - R) / 7, barW = 24, plotH = H - T - B;
  const top = Math.max(4, ...days.map((d) => d.total));
  const yMax = top % 2 ? top + 1 : top;
  const y = (v) => T + plotH - (v / yMax) * plotH;
  const today = days[6];

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto max-h-64" role="img"
      aria-label={`Tasks assigned in the last 7 days, by status. Today: ${today.total} assigned, ${today.Completed} completed, ${today['In Progress']} in progress, ${today.Pending} pending.`}
      onMouseLeave={() => setHover(null)}>
      {[0, yMax / 2, yMax].map((v) => (
        <g key={v}>
          <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="var(--color-neutral-200)" strokeWidth="1" />
          <text x={L - 6} y={y(v) + 4} textAnchor="end" fontSize="11" fill="var(--color-neutral-500)">{v}</text>
        </g>
      ))}
      {days.map((d, i) => {
        const cx = L + slot * i + slot / 2;
        let acc = 0;
        const segs = SERIES.filter((s) => d[s.key] > 0);
        return (
          <g key={d.key}>
            {hover === i && <rect x={L + slot * i} y={T} width={slot} height={plotH} fill="var(--color-neutral-100)" />}
            {segs.map((s, k) => {
              const h = (d[s.key] / yMax) * plotH;
              const yTop = y(0) - acc - h;
              acc += h;
              const isTop = k === segs.length - 1;
              // 2px of surface color between stacked segments.
              const segH = Math.max(h - (isTop ? 0 : 2), 1);
              return isTop
                ? <path key={s.key} className="bar-grow" style={{ '--i': i }} d={topRounded(cx - barW / 2, yTop, barW, segH)} fill={s.color} />
                : <rect key={s.key} className="bar-grow" style={{ '--i': i }} x={cx - barW / 2} y={yTop + (h - segH)} width={barW} height={segH} fill={s.color} />;
            })}
            <text x={cx} y={H - 10} textAnchor="middle" fontSize="11" fill="var(--color-neutral-700)" fontWeight={i === 6 ? 700 : 400}>{d.label}</text>
            {/* Wider than the bar, so it is easy to hover. */}
            <rect x={L + slot * i} y={T} width={slot} height={plotH + B} fill="transparent" onMouseEnter={() => setHover(i)} />
          </g>
        );
      })}
      {hover !== null && (() => {
        const d = days[hover];
        const tx = Math.min(Math.max(L + slot * hover + slot / 2 - 72, L), W - R - 144);
        return (
          <g pointerEvents="none">
            <rect x={tx} y={T} width="144" height="84" rx="4" fill="var(--color-white)" stroke="var(--color-neutral-300)" />
            <text x={tx + 10} y={T + 18} fontSize="11" fontWeight="700" fill="var(--color-ink)">{d.date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}</text>
            <text x={tx + 10} y={T + 36} fontSize="11" fill="var(--color-neutral-700)">Assigned: {d.total}</text>
            <text x={tx + 10} y={T + 52} fontSize="11" fill="var(--color-neutral-700)">Completed: {d.Completed}</text>
            <text x={tx + 10} y={T + 68} fontSize="11" fill="var(--color-neutral-700)">In progress: {d['In Progress']} · Pending: {d.Pending}</text>
          </g>
        );
      })()}
    </svg>
  );
}

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [tasks, setTasks] = useState(null);
  const [interns, setInterns] = useState(null);
  const [error, setError] = useState('');
  const [todayKey] = useState(() => localDay(Date.now()));
  const [todayLabel] = useState(() => new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }));

  useEffect(() => {
    api.get('/dashboard/stats').then((r) => setStats(r.data)).catch((e) => setError(errMsg(e)));
    api.get('/interns').then((r) => setInterns(r.data)).catch((e) => setError(errMsg(e)));
    api.get('/tasks').then((r) => setTasks(r.data)).catch((e) => setError(errMsg(e)));
  }, []);

  const days = tasks ? lastSevenDays(tasks) : null;
  // Today's goals: tasks whose deadline is today (deadlines are date-only, stored as UTC midnight).
  const goals = tasks?.filter((t) => t.deadline?.slice(0, 10) === todayKey);
  const done = goals?.filter((t) => t.status === 'Completed').length ?? 0;
  const today = days?.[6];
  const overdue = stats?.overdueTasks ?? 0;
  const review = stats?.awaitingReview ?? 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <p className="text-sm text-neutral-500">{todayLabel}</p>
      </div>
      <ErrorText>{error}</ErrorText>
      <div className="stagger grid grid-cols-2 md:grid-cols-3 gap-4">
        {cards.map((c, i) => (
          <div key={c.key} style={{ '--i': i }} className={`${card} p-5`}>
            <p className="text-sm text-neutral-500">{c.label}</p>
            <p className="text-3xl font-semibold mt-1"><Count value={stats?.[c.key]} /></p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Link to="/admin/tasks?overdue=1" className={`${card} p-4 flex items-center justify-between`}>
          <span>
            <span className="block text-sm text-neutral-500">Overdue tasks</span>
            <span className={`text-3xl font-semibold ${overdue ? 'text-red-700' : ''}`}><Count value={stats?.overdueTasks} /></span>
          </span>
          <span className="text-sm font-medium">{overdue ? 'View overdue →' : 'All on time'}</span>
        </Link>
        {/* Lime = something is waiting for you to press. */}
        <Link to="/admin/tasks?review=1"
          className={review ? 'bg-lime border border-coal text-coal rounded-md p-4 flex items-center justify-between hover:bg-coal hover:text-lime transition' : `${card} p-4 flex items-center justify-between`}>
          <span>
            <span className={`block text-sm ${review ? '' : 'text-neutral-500'}`}>Waiting for your review</span>
            <span className="text-3xl font-semibold"><Count value={stats?.awaitingReview} /></span>
          </span>
          <span className="text-sm font-medium">{review ? 'Review now →' : 'Nothing to review'}</span>
        </Link>
      </div>

      <section className="bg-white rounded-md border border-neutral-200 p-5 space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-semibold">Today&apos;s goals</h2>
            <p className="text-sm text-neutral-500">Tasks due today and how many are done.</p>
          </div>
          {goals?.length > 0 && <p className="text-sm"><span className="text-3xl font-semibold">{done}</span><span className="text-neutral-500"> of {goals.length} done</span></p>}
        </div>
        {goals?.length > 0 && (
          <>
            <div className="h-2 bg-neutral-100 rounded-full overflow-hidden" role="progressbar" aria-label="Today's goals done"
              aria-valuemin={0} aria-valuemax={goals.length} aria-valuenow={done}>
              <div className="h-full bg-ink rounded-full transition-[width] duration-700" style={{ width: `${(done / goals.length) * 100}%` }} />
            </div>
            <ul className="divide-y divide-neutral-100 text-sm">
              {goals.map((t) => {
                const ok = t.status === 'Completed';
                return (
                  <li key={t._id} className="flex items-center gap-3 py-2">
                    <span aria-hidden="true" className={`w-5 h-5 shrink-0 rounded-full border grid place-items-center ${ok ? 'bg-ink border-ink text-white' : 'border-neutral-300'}`}>
                      {ok && <svg viewBox="0 0 24 24" className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 5 5 9-10" /></svg>}
                    </span>
                    <span className={`flex-1 truncate ${ok ? 'text-neutral-500 line-through' : ''}`}>{t.title}</span>
                    <span className="hidden sm:inline text-neutral-500 truncate max-w-40">{t.assignedTo?.name}</span>
                    <span className="w-24 text-right text-neutral-600">{t.status}</span>
                  </li>
                );
              })}
            </ul>
          </>
        )}
        {goals?.length === 0 && <p className="text-sm text-neutral-500">Nothing is due today.</p>}
      </section>

      <section className="bg-white rounded-md border border-neutral-200 p-5 space-y-3">
        <div>
          <h2 className="font-semibold">Workload</h2>
          <p className="text-sm text-neutral-500">Open tasks per active intern. Red part = overdue.</p>
        </div>
        {interns && !interns.some((i) => i.status === 'active') && <p className="text-sm text-neutral-500">No active interns.</p>}
        {(interns || []).filter((i) => i.status === 'active').map((i) => {
          const most = Math.max(1, ...interns.map((x) => x.openTasks));
          return (
            <Link key={i._id} to={`/admin/interns/${i._id}`} className="flex items-center gap-3 text-sm hover:underline underline-offset-4">
              <span className="w-32 truncate">{i.name}</span>
              <span className="flex-1 h-3 bg-neutral-100 rounded-sm flex overflow-hidden" role="img" aria-label={`${i.openTasks} open, ${i.overdueTasks} overdue`}>
                <span className="bg-red-600" style={{ width: `${(i.overdueTasks / most) * 100}%` }} />
                <span className="bg-neutral-400" style={{ width: `${((i.openTasks - i.overdueTasks) / most) * 100}%` }} />
              </span>
              <span className="w-24 text-right text-neutral-600">{i.openTasks} open{i.overdueTasks ? `, ${i.overdueTasks} late` : ''}</span>
            </Link>
          );
        })}
      </section>

      <section className="bg-white rounded-md border border-neutral-200 p-5 space-y-4">
        <div>
          <h2 className="font-semibold">Tasks assigned</h2>
          <p className="text-sm text-neutral-500">Last 7 days, by each task&apos;s current status.</p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            ['Assigned today', today?.total],
            ['Completed today', today?.Completed],
            ['In progress today', today?.['In Progress']],
            ['Pending today', today?.Pending],
          ].map(([label, n]) => (
            <div key={label} className="rounded-md bg-neutral-50 p-3">
              <p className="text-xs text-neutral-500">{label}</p>
              <p className="text-2xl font-semibold">{days ? n : '-'}</p>
            </div>
          ))}
        </div>

        {days && days.every((d) => d.total === 0) && <p className="text-center text-neutral-500 py-8">No tasks were assigned in the last 7 days.</p>}
        {days && days.some((d) => d.total > 0) && (
          <>
            <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-neutral-700">
              {SERIES.map((s) => (
                <li key={s.key} className="flex items-center gap-2">
                  <span className="inline-block w-3 h-3 rounded-sm" style={{ background: s.color }} aria-hidden="true" />
                  {s.label}
                </li>
              ))}
            </ul>
            <TasksChart days={days} />
            <details className="text-sm">
              <summary className="cursor-pointer font-medium">View as table</summary>
              <div className="overflow-x-auto mt-2">
                <table className="w-full text-left">
                  <thead className="text-neutral-500">
                    <tr><th className="py-1 pr-4 font-medium">Day</th><th className="pr-4 font-medium">Assigned</th><th className="pr-4 font-medium">Completed</th><th className="pr-4 font-medium">In progress</th><th className="font-medium">Pending</th></tr>
                  </thead>
                  <tbody>
                    {days.map((d) => (
                      <tr key={d.key} className="border-t border-neutral-100">
                        <td className="py-1 pr-4">{d.label === 'Today' ? 'Today' : d.date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}</td>
                        <td className="pr-4">{d.total}</td><td className="pr-4">{d.Completed}</td><td className="pr-4">{d['In Progress']}</td><td>{d.Pending}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          </>
        )}
      </section>
    </div>
  );
}
