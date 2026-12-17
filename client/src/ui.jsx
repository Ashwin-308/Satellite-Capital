import { useCallback, useEffect, useState } from 'react';

export const inr = (n) => `₹${Math.round(Number(n) || 0).toLocaleString('en-IN')}`;
export const niceDate = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

const STATUS = {
  pending: 'Waiting for lender', verification: 'Field check needed', approved: 'Approved',
  rejected: 'Not approved', declined: 'No offer', open: 'Open', claimed: 'In progress', done: 'Done',
};
export const StatusTag = ({ status }) => <span className={`tag st-${status}`}>{STATUS[status] || status}</span>;
export const ErrorMsg = ({ error }) => (error ? <p className="err" role="alert">{error}</p> : null);

/** Loads data on mount. Returns { data, loading, error, reload }. */
export function useLoad(fn, deps = []) {
  const [state, setState] = useState({ loading: true, data: null, error: '' });
  const run = useCallback(() => {
    setState((s) => ({ ...s, loading: true }));
    fn().then((data) => setState({ loading: false, data, error: '' })).catch((e) => setState({ loading: false, data: null, error: e.message }));
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(run, [run]);
  return { ...state, reload: run };
}
