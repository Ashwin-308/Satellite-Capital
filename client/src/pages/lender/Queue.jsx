import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api.js';
import { ErrorMsg, StatusTag, inr, niceDate, useLoad } from '../../ui.jsx';

export default function Queue() {
  const [status, setStatus] = useState('pending');
  const { data, loading, error } = useLoad(() => api(`/applications${status ? `?status=${status}` : ''}`), [status]);
  return (
    <>
      <h1>Applications</h1>
      <label className="inline">Show
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="pending">Waiting for a decision</option>
          <option value="verification">Waiting for field check</option>
          <option value="approved">Approved</option>
          <option value="rejected">Not approved</option>
          <option value="declined">No offer</option>
          <option value="">Everything</option>
        </select>
      </label>
      <ErrorMsg error={error} />
      {loading && <p>Loading…</p>}
      {data && data.length === 0 && <div className="card empty"><p>Nothing here right now.</p></div>}
      {data && data.length > 0 && (
        <div className="card scroll">
          <table className="grid-table">
            <thead><tr><th>Farmer</th><th>Plot</th><th>Score</th><th>Suggested limit</th><th>Applied</th><th>Status</th></tr></thead>
            <tbody>
              {data.map((a) => (
                <tr key={a.id}>
                  <td><Link to={`/queue/${a.id}`}>{a.farmer.name}</Link></td>
                  <td>{a.plot.name} · {a.plot.crop} · {a.plot.areaHa.toFixed(2)} ha</td>
                  <td>{a.analysis.score} ({a.analysis.band})</td>
                  <td>{inr(a.analysis.limit)}</td>
                  <td>{niceDate(a.createdAt)}</td>
                  <td><StatusTag status={a.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
