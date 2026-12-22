import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../services/api.js';
import { useRouteSession } from '../context/RouteContext.jsx';

export default function Explanations() {
  const { session, updateSession } = useRouteSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!session.optimization) {
    return (
      <div className="card">
        <div className="empty-state">
          <h3>No optimized route to explain yet</h3>
          <p style={{ marginBottom: '1rem' }}>Run route optimization first to generate grounded rule-based explanations.</p>
          <Link to="/planner" className="btn btn-primary">Open Route Planner</Link>
        </div>
      </div>
    );
  }

  const refreshExplanation = async () => {
    setBusy(true);
    setError('');
    try {
      const opt = session.optimization;
      const res = await api.post('/intelligence/explanations', {
        run_id: opt.run_id,
        location_set_id: session.locationSetId,
        algorithm: opt.selected_algorithm,
        route: opt.route,
        metrics: opt.metrics,
        locations: session.locations,
        legs: opt.legs,
      });
      updateSession({ explanation: res.data });
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to generate explanation'));
    } finally {
      setBusy(false);
    }
  };

  const exp = session.explanation;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Rule-Based Route Explanation</h1>
          <p>Transparent insights grounded strictly in actual OSRM road distances, durations, and solver metrics.</p>
        </div>
        <button className="btn btn-primary" onClick={refreshExplanation} disabled={busy}>
          {busy ? 'Generating...' : 'Regenerate Explanation'}
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {exp ? (
        <>
          <div className="card">
            <div className="card-title">
              <span>Summary</span>
              <span className="badge badge-primary">{exp.algorithm}</span>
            </div>
            <p style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--text)' }}>{exp.summary}</p>
          </div>

          <div className="grid-2" style={{ marginTop: '1rem' }}>
            <div className="card">
              <div className="card-title"><span>Decision Factors</span></div>
              <ul style={{ paddingLeft: '1.2rem', display: 'grid', gap: '0.6rem' }}>
                {(exp.reasons || []).map((r, i) => (
                  <li key={i} style={{ color: 'var(--text-muted)' }}>{r}</li>
                ))}
              </ul>
            </div>

            <div className="card">
              <div className="card-title"><span>Route Sequence &amp; Limitations</span></div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '1rem' }}>
                {(exp.route_sequence_named || []).map((name, i) => (
                  <span key={`${name}-${i}`} className={`badge ${i === 0 || i === exp.route_sequence_named.length - 1 ? 'badge-depot' : 'badge-neutral'}`}>
                    {i + 1}. {name}
                  </span>
                ))}
              </div>
              <div className="alert alert-warn" style={{ marginBottom: 0 }}>
                <strong>Scope Limitations:</strong>
                <ul style={{ paddingLeft: '1.1rem', marginTop: '0.3rem' }}>
                  {(exp.limitations || []).map((lim, i) => <li key={i}>{lim}</li>)}
                </ul>
              </div>
            </div>
          </div>
        </>
      ) : (
        <div className="card">
          <div className="empty-state">
            <h3>Ready to generate explanation</h3>
            <button className="btn btn-primary" onClick={refreshExplanation} disabled={busy}>Generate Explanation</button>
          </div>
        </div>
      )}
    </div>
  );
}
