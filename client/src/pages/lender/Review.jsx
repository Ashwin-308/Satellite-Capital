import { useState } from 'react';
import { api } from '../../api.js';
import ApplicationDetail from '../shared/ApplicationDetail.jsx';
import { ErrorMsg } from '../../ui.jsx';

function DecisionForm({ app, reload }) {
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function decide(decision) {
    setError(''); setBusy(true);
    try { await api(`/applications/${app.id}/decision`, { method: 'POST', body: { decision, note } }); setNote(''); reload(); }
    catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  return (
    <div className="card">
      <h2>Your decision</h2>
      <label>Note (required to reject)<textarea rows="3" value={note} onChange={(e) => setNote(e.target.value)} /></label>
      <div className="actions">
        <button className="primary" disabled={busy || app.analysis.limit <= 0} onClick={() => decide('approve')}>Approve {app.analysis.limit > 0 ? `₹${app.analysis.limit.toLocaleString('en-IN')}` : ''}</button>
        <button disabled={busy} onClick={() => decide('verify')}>Send for field check</button>
        <button disabled={busy} onClick={() => decide('reject')}>Reject</button>
      </div>
      <ErrorMsg error={error} />
    </div>
  );
}

export default function Review({ readOnly = false }) {
  return (
    <ApplicationDetail showFarmer>
      {({ app, reload }) => (!readOnly && app.status === 'pending' ? <DecisionForm app={app} reload={reload} /> : null)}
    </ApplicationDetail>
  );
}
