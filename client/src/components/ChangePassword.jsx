import { useState } from 'react';
import api from '../api';
import { Modal, Field, ErrorText, useSave, input, btnPrimary, btnGhost } from './ui.jsx';

export default function ChangePassword({ onClose }) {
  const [form, setForm] = useState({ current: '', next: '', confirm: '' });
  const [mismatch, setMismatch] = useState('');
  const [done, setDone] = useState(false);
  const { busy, error, run } = useSave(() => { setDone(true); setTimeout(onClose, 1200); });
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = (e) => {
    e.preventDefault();
    if (form.next !== form.confirm) return setMismatch('New passwords do not match');
    setMismatch('');
    run(() => api.patch('/auth/password', { currentPassword: form.current, newPassword: form.next }));
  };

  return (
    <Modal title="Change password" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <ErrorText>{mismatch || error}</ErrorText>
        {done && <p className="text-sm text-green-700 bg-green-50 rounded-md px-3 py-2">Password updated</p>}
        <Field label="Current password">
          <input className={input} type="password" required autoComplete="current-password" value={form.current} onChange={set('current')} />
        </Field>
        <Field label="New password">
          <input className={input} type="password" required minLength={6} autoComplete="new-password" value={form.next} onChange={set('next')} />
        </Field>
        <Field label="Confirm new password">
          <input className={input} type="password" required minLength={6} autoComplete="new-password" value={form.confirm} onChange={set('confirm')} />
        </Field>
        <div className="flex justify-end gap-2">
          <button type="button" className={btnGhost} onClick={onClose}>Cancel</button>
          <button className={btnPrimary} disabled={busy || done}>{busy ? 'Saving…' : 'Update password'}</button>
        </div>
      </form>
    </Modal>
  );
}
