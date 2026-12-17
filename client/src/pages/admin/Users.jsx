import { useState } from 'react';
import { api } from '../../api.js';
import { ErrorMsg, useLoad } from '../../ui.jsx';

export default function Users() {
  const meta = useLoad(() => api('/meta'));
  const { data, error, reload } = useLoad(() => api('/admin/users'));
  const [form, setForm] = useState({ phone: '', name: '', role: 'lender' });
  const [err, setErr] = useState('');
  async function add(e) {
    e.preventDefault(); setErr('');
    try { await api('/admin/users', { method: 'POST', body: form }); setForm({ phone: '', name: '', role: form.role }); reload(); } catch (x) { setErr(x.message); }
  }
  return (
    <>
      <h1>People</h1>
      <form className="card" onSubmit={add}>
        <h2>Add a staff member</h2>
        <label>Mobile number<input value={form.phone} maxLength={10} inputMode="numeric" onChange={(e) => setForm({ ...form, phone: e.target.value })} /></label>
        <label>Name<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
        <label>Role
          <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
            {meta.data && Object.entries(meta.data.roles).map(([k, n]) => <option key={k} value={k}>{n}</option>)}
          </select>
        </label>
        <button className="primary">Add person</button>
        <ErrorMsg error={err} />
      </form>
      <ErrorMsg error={error} />
      {data && (
        <div className="card scroll">
          <table className="grid-table">
            <thead><tr><th>Name</th><th>Mobile</th><th>Role</th></tr></thead>
            <tbody>{data.map((u) => <tr key={u.id}><td>{u.name}</td><td>{u.phone}</td><td>{meta.data?.roles[u.role] || u.role}</td></tr>)}</tbody>
          </table>
        </div>
      )}
    </>
  );
}
