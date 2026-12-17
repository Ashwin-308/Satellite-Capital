import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../api.js';
import PlotMap, { areaHaOf } from '../../components/PlotMap.jsx';
import { ErrorMsg, useLoad } from '../../ui.jsx';

export default function NewApplication() {
  const nav = useNavigate();
  const meta = useLoad(() => api('/meta'));
  const consents = useLoad(() => api('/consents'));
  const plots = useLoad(() => api('/plots'));
  const [step, setStep] = useState(null); // null = decide automatically from what the farmer already has
  const [agreed, setAgreed] = useState({});
  const [plotId, setPlotId] = useState('');
  const [drawing, setDrawing] = useState(false);
  const [draft, setDraft] = useState({ name: '', crop: 'paddy', points: [] });
  const [money, setMoney] = useState({ inflow: '', emi: '0' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!meta.data || !consents.data || !plots.data) return <p>Loading…</p>;
  const required = meta.data.requiredConsents;
  const hasConsent = required.every((p) => consents.data.some((c) => c.purpose === p));
  const current = step ?? (hasConsent ? 1 : 0);

  async function run(fn) {
    setError(''); setBusy(true);
    try { await fn(); } catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  const saveConsent = () => run(async () => { await api('/consents', { method: 'PUT', body: { purposes: required } }); consents.reload(); setStep(1); });
  const savePlot = () => run(async () => {
    const p = await api('/plots', { method: 'POST', body: { name: draft.name, crop: draft.crop, polygon: draft.points, crs: 'wgs84' } });
    plots.reload(); setPlotId(String(p.id)); setDrawing(false); setDraft({ name: '', crop: 'paddy', points: [] });
  });
  const submit = () => run(async () => {
    const a = await api('/applications', { method: 'POST', body: { plotId: Number(plotId), inflow: Number(money.inflow), emi: Number(money.emi) } });
    nav(`/loans/${a.id}`);
  });

  return (
    <>
      <h1>Apply for a loan</h1>
      <p className="muted">Step {current + 1} of 3</p>

      {current === 0 && (
        <div className="card">
          <h2>Your permission</h2>
          {required.map((p) => (
            <label key={p} className="check"><input type="checkbox" checked={Boolean(agreed[p])} onChange={(e) => setAgreed({ ...agreed, [p]: e.target.checked })} /> {meta.data.consentPurposes[p]}</label>
          ))}
          <p className="muted small">You can withdraw permission at any time.</p>
          <button className="primary" disabled={busy || !required.every((p) => agreed[p])} onClick={saveConsent}>Agree and continue</button>
        </div>
      )}

      {current === 1 && !drawing && (
        <div className="card">
          <h2>Choose your plot</h2>
          {plots.data.length === 0 && <p>You haven’t marked a plot yet.</p>}
          {plots.data.map((p) => (
            <label key={p.id} className="check"><input type="radio" name="plot" checked={plotId === String(p.id)} onChange={() => setPlotId(String(p.id))} /> {p.name} · {p.crop} · {p.areaHa.toFixed(2)} ha</label>
          ))}
          <div className="actions">
            <button onClick={() => setDrawing(true)}>Mark a new plot</button>
            <button className="primary" disabled={!plotId} onClick={() => setStep(2)}>Continue</button>
          </div>
        </div>
      )}

      {current === 1 && drawing && (
        <div className="card">
          <h2>Mark your plot</h2>
          <p className="muted">Zoom to your farm, then tap the map to mark each boundary corner (at least 3).</p>
          <PlotMap points={draft.points} onChange={(points) => setDraft({ ...draft, points })} />
          <p><b>{draft.points.length > 2 ? areaHaOf(draft.points).toFixed(2) : '0.00'} ha</b> · {draft.points.length} corners</p>
          <label>Plot name<input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="For example, North field" /></label>
          <label>Crop
            <select value={draft.crop} onChange={(e) => setDraft({ ...draft, crop: e.target.value })}>
              {Object.entries(meta.data.crops).map(([k, n]) => <option key={k} value={k}>{n}</option>)}
            </select>
          </label>
          <div className="actions">
            <button disabled={!draft.points.length} onClick={() => setDraft({ ...draft, points: draft.points.slice(0, -1) })}>Undo corner</button>
            <button onClick={() => setDrawing(false)}>Cancel</button>
            <button className="primary" disabled={busy || draft.points.length < 3 || !draft.name.trim()} onClick={savePlot}>Save plot</button>
          </div>
        </div>
      )}

      {current === 2 && (
        <div className="card">
          <h2>Income and loans</h2>
          <label>Average monthly income (₹)<input type="number" min="0" value={money.inflow} onChange={(e) => setMoney({ ...money, inflow: e.target.value })} /></label>
          <label>Monthly payments on existing loans (₹)<input type="number" min="0" value={money.emi} onChange={(e) => setMoney({ ...money, emi: e.target.value })} /></label>
          <p className="muted small">In the full product this comes from your bank statements, with your consent.</p>
          <div className="actions">
            <button onClick={() => setStep(1)}>Back</button>
            <button className="primary" disabled={busy || money.inflow === ''} onClick={submit}>See my offer</button>
          </div>
        </div>
      )}
      <ErrorMsg error={error} />
    </>
  );
}
