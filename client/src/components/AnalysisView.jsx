import NdviChart from './NdviChart.jsx';
import { inr, niceDate } from '../ui.jsx';

const BARS = [['cropHealth', 'Crop health', 40], ['consistency', 'Consistency', 15], ['cashFlow', 'Cash flow', 25], ['obligations', 'Obligations', 15], ['plotQuality', 'Plot quality', 5]];

/** Shows a stored analysis: score, evidence, reasons and the offer. Used by farmers and lenders. */
export default function AnalysisView({ analysis: a }) {
  return (
    <div>
      <div className="score">
        <span className="big">{a.score}</span>
        <span className={`tag band-${a.band}`}>Band {a.band}</span>
        <span className="muted">Expected yield about {a.yieldTPerHa} t/ha</span>
      </div>
      <NdviChart seasons={a.seasons} />
      <div className="bars">
        {BARS.map(([k, label, max]) => (
          <div className="bar" key={k}>
            <span>{label}</span>
            <span className="track"><i style={{ width: `${(a.breakdown[k] / max) * 100}%` }} /></span>
            <b>{Math.round(a.breakdown[k])}/{max}</b>
          </div>
        ))}
      </div>
      <ul className="reasons">{a.reasons.map((r, i) => <li key={i}><b>{r.sign === '+' ? 'Helps:' : 'Holds back:'}</b> {r.text}</li>)}</ul>
      {a.flags.map((f, i) => <p className="warn" key={i}>{f}</p>)}
      {a.limit > 0 && (
        <table className="kv">
          <tbody>
            <tr><td>Loan amount</td><td>{inr(a.offer.amount)}</td></tr>
            <tr><td>Interest ({a.offer.ratePercent}% a year, {a.offer.tenureMonths} months)</td><td>{inr(a.offer.interest)}</td></tr>
            <tr><td>Processing fee</td><td>{inr(a.offer.fee)}</td></tr>
            <tr><td>Total to repay</td><td>{inr(a.offer.total)}</td></tr>
            <tr><td>Repay by</td><td>{niceDate(a.offer.dueDate)}</td></tr>
          </tbody>
        </table>
      )}
      <p className="muted small">Demo terms based on simulated satellite data. Final terms are set by the lender.</p>
    </div>
  );
}
