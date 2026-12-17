import { Link } from 'react-router-dom';
import { api } from '../../api.js';
import { ErrorMsg, StatusTag, inr, niceDate, useLoad } from '../../ui.jsx';

export default function FarmerHome() {
  const { data, loading, error } = useLoad(() => api('/applications'));
  return (
    <>
      <h1>My loans</h1>
      <ErrorMsg error={error} />
      {loading && <p>Loading…</p>}
      {data && data.length === 0 && (
        <div className="card empty">
          <p>You haven’t applied yet. It takes about two minutes: mark your plot, share your income, and see your offer.</p>
          <Link className="button primary" to="/apply">Apply for a loan</Link>
        </div>
      )}
      {data && data.map((a) => (
        <Link key={a.id} to={`/loans/${a.id}`} className="card row-card">
          <div>
            <b>{a.plot.name}</b> <span className="muted">· {a.plot.crop} · {a.plot.areaHa.toFixed(2)} ha · {niceDate(a.createdAt)}</span>
            <div className="muted">Score {a.analysis.score} (band {a.analysis.band}){a.analysis.limit > 0 && <> · offer {inr(a.analysis.limit)}</>}</div>
          </div>
          <StatusTag status={a.status} />
        </Link>
      ))}
    </>
  );
}
