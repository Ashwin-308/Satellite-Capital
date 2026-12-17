import { useState } from 'react';
import { api } from '../../api.js';
import { useAuth } from '../../auth.jsx';
import PlotMap from '../../components/PlotMap.jsx';
import { ErrorMsg, StatusTag, useLoad } from '../../ui.jsx';

function Task({ t, mine, readOnly, reload }) {
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  async function act(path, body) {
    setError('');
    try { await api(`/tasks/${t.id}/${path}`, { method: 'POST', body }); reload(); } catch (e) { setError(e.message); }
  }
  return (
    <div className="card">
      <div className="row-card">
        <div><b>{t.farmerName}</b> <span className="muted">· {t.plot.name} · {t.plot.crop} · {t.plot.areaHa.toFixed(2)} ha</span></div>
        <StatusTag status={t.status} />
      </div>
      <div className="thumb"><PlotMap points={t.plot.polygon} crs={t.plot.crs} readOnly /></div>
      {t.resultNote && <p className="note">{t.resultNote}</p>}
      {!readOnly && t.status === 'open' && <button className="primary" onClick={() => act('claim')}>Take this task</button>}
      {!readOnly && t.status === 'claimed' && mine && (
        <>
          <label>What did you find?<textarea rows="2" value={note} onChange={(e) => setNote(e.target.value)} placeholder="For example, boundary matches and crop is standing" /></label>
          <div className="actions">
            <button className="primary" onClick={() => act('complete', { verified: true, note })}>Plot confirmed</button>
            <button onClick={() => act('complete', { verified: false, note })}>Could not confirm</button>
          </div>
        </>
      )}
      <ErrorMsg error={error} />
    </div>
  );
}

export default function Tasks({ readOnly = false }) {
  const { user } = useAuth();
  const { data, loading, error, reload } = useLoad(() => api('/tasks'));
  return (
    <>
      <h1>{readOnly ? 'Field checks' : 'Field tasks'}</h1>
      <ErrorMsg error={error} />
      {loading && !data && <p>Loading…</p>}
      {data && data.length === 0 && <div className="card empty"><p>No field tasks right now.</p></div>}
      {data && data.map((t) => <Task key={t.id} t={t} mine={t.assignedTo === user.id} readOnly={readOnly} reload={reload} />)}
    </>
  );
}
