import { api } from '../../api.js';
import { ErrorMsg, useLoad } from '../../ui.jsx';

export default function Audit() {
  const { data, error } = useLoad(() => api('/admin/audit'));
  return (
    <>
      <h1>Audit log</h1>
      <ErrorMsg error={error} />
      {data && (
        <div className="card scroll">
          <table className="grid-table">
            <thead><tr><th>When</th><th>Who</th><th>Action</th><th>Record</th></tr></thead>
            <tbody>
              {data.map((r) => (
                <tr key={r.id}><td>{new Date(r.created_at).toLocaleString('en-IN')}</td><td>{r.actor || 'System'}</td><td>{r.action}</td><td>{r.entity} {r.entity_id}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
