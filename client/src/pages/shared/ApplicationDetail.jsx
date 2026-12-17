import { useParams } from 'react-router-dom';
import { api } from '../../api.js';
import AnalysisView from '../../components/AnalysisView.jsx';
import PlotMap from '../../components/PlotMap.jsx';
import { ErrorMsg, StatusTag, niceDate, useLoad } from '../../ui.jsx';

const NEXT = {
  pending: 'The lender is reviewing your application.',
  verification: 'A field agent will visit to confirm your plot.',
  approved: 'Approved. In the full product the money goes straight to your bank account.',
  rejected: 'This application was not approved.',
  declined: 'We couldn’t make an offer with these details.',
};

/** One application. Used by farmers directly and by lenders, who pass `children` as a render function for actions. */
export default function ApplicationDetail({ children, showFarmer = false }) {
  const { id } = useParams();
  const { data: a, loading, error, reload } = useLoad(() => api(`/applications/${id}`), [id]);
  if (loading && !a) return <p>Loading…</p>;
  if (error) return <ErrorMsg error={error} />;
  return (
    <>
      <h1>{showFarmer ? `${a.farmer.name} · ` : ''}{a.plot.name}</h1>
      <p className="muted">{a.plot.crop} · {a.plot.areaHa.toFixed(2)} ha · applied {niceDate(a.createdAt)} · income ₹{a.inflow.toLocaleString('en-IN')} a month</p>
      <div className="card">
        <StatusTag status={a.status} /> <span>{showFarmer ? '' : NEXT[a.status]}</span>
        {a.decisionNote && <p className="note">{a.decisionNote}</p>}
      </div>
      <div className="split">
        <div className="card"><AnalysisView analysis={a.analysis} /></div>
        <div>
          <div className="card"><h2>Plot</h2><PlotMap points={a.plot.polygon} crs={a.plot.crs} readOnly /></div>
          {children && children({ app: a, reload })}
        </div>
      </div>
    </>
  );
}
