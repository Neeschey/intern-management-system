import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errMsg } from '../api';
import { Badge, btnDanger, btnGhost, btnPrimary, Empty, ErrorText, Field, fmtDate, input, Modal, toInputDate, useSave, Skeleton, Avatar } from '../components/ui.jsx';

const blank = { name: '', email: '', password: '', phone: '', department: '', joiningDate: '', status: 'active' };

export function InternForm({ initial, onSaved, onClose }) {
  const editing = !!initial?._id;
  const [form, setForm] = useState(editing ? { ...blank, ...initial, password: '', joiningDate: toInputDate(initial.joiningDate) } : blank);
  const { busy, error, run } = useSave(onSaved);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = (e) => {
    e.preventDefault();
    run(() => (editing ? api.put(`/interns/${initial._id}`, form) : api.post('/interns', form)));
  };

  return (
    <Modal title={editing ? 'Edit intern' : 'Add intern'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        <ErrorText>{error}</ErrorText>
        <Field label="Name"><input className={input} required maxLength={100} value={form.name} onChange={set('name')} /></Field>
        <Field label="Email"><input className={input} type="email" required value={form.email} onChange={set('email')} /></Field>
        <Field label={editing ? 'New password (leave blank to keep)' : 'Password (min 6)'}>
          <input className={input} type="password" minLength={6} required={!editing} value={form.password} onChange={set('password')} autoComplete="new-password" />
        </Field>
        <div className="grid sm:grid-cols-2 gap-3">
          <Field label="Phone"><input className={input} type="tel" pattern="[0-9+\(\)\-\s]{7,20}" title="7-20 characters: digits, spaces, + ( ) -" value={form.phone} onChange={set('phone')} /></Field>
          <Field label="Department"><input className={input} maxLength={60} value={form.department} onChange={set('department')} placeholder="Engineering" /></Field>
          <Field label="Joining date"><input className={input} type="date" value={form.joiningDate} onChange={set('joiningDate')} /></Field>
          <Field label="Status">
            <select className={input} value={form.status} onChange={set('status')}>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </Field>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className={btnGhost} onClick={onClose}>Cancel</button>
          <button className={btnPrimary} disabled={busy}>{editing ? 'Save' : 'Add intern'}</button>
        </div>
      </form>
    </Modal>
  );
}

export default function Interns() {
  const [interns, setInterns] = useState(null);
  const [editing, setEditing] = useState(null); // null = closed, {} = new, intern = edit
  const [error, setError] = useState('');
  const [q, setQ] = useState('');

  const load = () => api.get('/interns').then((r) => { setInterns(r.data); setError(''); }).catch((e) => setError(errMsg(e)));
  useEffect(() => { load(); }, []);

  const remove = (i) => confirm(`Delete ${i.name}? Their tasks will be deleted too.`) &&
    api.delete(`/interns/${i._id}`).then(load, (e) => setError(errMsg(e)));

  const shown = (interns || []).filter((i) =>
    [i.name, i.email, i.department].some((v) => v?.toLowerCase().includes(q.toLowerCase())));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold mr-auto">Interns{interns && <span className="ml-2 text-base font-normal text-neutral-500">{interns.length}</span>}</h1>
        <input className={`${input} sm:max-w-xs`} placeholder="Search name, email, dept…" aria-label="Search interns" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className={btnPrimary} onClick={() => setEditing({})}>+ Add intern</button>
      </div>
      <ErrorText>{error}</ErrorText>

      <div className="bg-white rounded-md border border-neutral-200 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 text-left text-neutral-500 whitespace-nowrap">
            <tr>
              <th className="px-4 py-2 font-medium">Name</th>
              <th className="px-4 py-2 font-medium">Email</th>
              <th className="px-4 py-2 font-medium hidden lg:table-cell">Phone</th>
              <th className="px-4 py-2 font-medium hidden lg:table-cell">Department</th>
              <th className="px-4 py-2 font-medium">Joined</th>
              <th className="px-4 py-2 font-medium">Open tasks</th>
              <th className="px-4 py-2 font-medium">Status</th>
              <th className="px-4 py-2"></th>
            </tr>
          </thead>
          <tbody>
            {shown.map((i) => (
              <tr key={i._id} className="border-t border-neutral-100 hover:bg-neutral-50">
                <td className="px-4 py-2">
                  <Link className="flex items-center gap-2 font-medium whitespace-nowrap hover:underline underline-offset-4" to={`/admin/interns/${i._id}`}>
                    <Avatar name={i.name} />{i.name}
                  </Link>
                </td>
                <td className="px-4 py-2">{i.email}</td>
                <td className="px-4 py-2 hidden lg:table-cell">{i.phone || '-'}</td>
                <td className="px-4 py-2 hidden lg:table-cell">{i.department || '-'}</td>
                <td className="px-4 py-2 whitespace-nowrap">{fmtDate(i.joiningDate)}</td>
                <td className="px-4 py-2 whitespace-nowrap">{i.openTasks ?? 0}{i.overdueTasks > 0 && <span className="text-red-700"> ({i.overdueTasks} late)</span>}</td>
                <td className="px-4 py-2"><Badge>{i.status}</Badge></td>
                <td className="px-4 py-2 text-right whitespace-nowrap">
                  <button className={btnGhost} onClick={() => setEditing(i)}>Edit</button>{' '}
                  <button className={btnDanger} onClick={() => remove(i)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {interns && !shown.length && <Empty>No interns found.</Empty>}
        {!interns && !error && <Skeleton rows={3} height="h-10" />}
      </div>

      {editing && <InternForm initial={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />}
    </div>
  );
}
