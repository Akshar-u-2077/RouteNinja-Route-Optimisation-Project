import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../services/api.js';
import { useRouteSession } from '../context/RouteContext.jsx';

export default function Comparisons() {
  const { session, updateSession } = useRouteSession();
  const [manualOrder, setManualOrder] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (session.locations?.length) {
      const depot = session.depotId || session.locations[0].id;
      const nonDepot = session.locations.filter((l) => String(l.id) !== String(depot)).map((l) => l.id);
      setManualOrder(nonDepot);
    }
  }, [session.locations, session.depotId]);

  if (!session.optimization || !session.matrix) {
    return (
      <div className="card">
        <div className="empty-state">
          <h3>No optimized route to compare</h3>
          <p style={{ marginBottom: '1rem' }}>Run optimization in the Route Planner first, then reorder stops to compare against the algorithm.</p>
          <Link to="/planner" className="btn btn-primary">Open Route Planner</Link>
        </div>
      </div>
    );
  }

  const depotId = session.depotId || session.locations[0].id;
  const locMap = new Map(session.locations.map((l) => [String(l.id), l.name]));

  const move = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= manualOrder.length) return;
    const next = [...manualOrder];
    [next[idx], next[target]] = [next[target], next[idx]];
    setManualOrder(next);
  };

  const handleCompare = async () => {
    setBusy(true);
    setError('');
    try {
      const humanRoute = [depotId, ...manualOrder, depotId];
      const res = await api.post('/intelligence/comparisons', {
        run_id: session.optimization.run_id,
        location_set_id: session.locationSetId,
        depot_id: depotId,
        location_ids: session.matrix.location_ids,
        distance_matrix: session.matrix.distance_matrix,
        duration_matrix: session.matrix.duration_matrix,
        algorithm_route: session.optimization.route,
        human_route: humanRoute,
        algorithm_name: session.optimization.selected_algorithm,
        locations: session.locations,
      });
      updateSession({ comparison: res.data });
    } catch (err) {
      setError(getErrorMessage(err, 'Comparison failed'));
    } finally {
      setBusy(false);
    }
  };

  const cmp = session.comparison;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Human vs Algorithm Comparison</h1>
          <p>Arrange your own manual delivery order and compare its real road-network distance against the optimizer.</p>
        </div>
        <button className="btn btn-primary" onClick={handleCompare} disabled={busy}>
          {busy ? 'Comparing...' : 'Compare Routes'}
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="grid-2">
        <div className="card">
          <div className="card-title"><span>Your Manual Visit Order</span></div>
          <div className="stop-row">
            <span className="stop-index depot">D</span>
            <strong style={{ flex: 1 }}>{locMap.get(String(depotId)) || 'Depot'} (Start)</strong>
          </div>
          {manualOrder.map((id, idx) => (
            <div key={id} className="stop-row">
              <span className="stop-index">{idx + 1}</span>
              <span style={{ flex: 1, fontWeight: 500 }}>{locMap.get(String(id)) || id}</span>
              <button className="btn btn-secondary btn-sm" onClick={() => move(idx, -1)} disabled={idx === 0}>↑</button>
              <button className="btn btn-secondary btn-sm" onClick={() => move(idx, 1)} disabled={idx === manualOrder.length - 1}>↓</button>
            </div>
          ))}
          <div className="stop-row">
            <span className="stop-index depot">D</span>
            <strong style={{ flex: 1 }}>{locMap.get(String(depotId)) || 'Depot'} (Return)</strong>
          </div>
        </div>

        <div className="card">
          <div className="card-title"><span>Comparison Result</span></div>
          {cmp ? (
            <>
              <div className="alert alert-info">{cmp.verdict}</div>
              <table>
                <thead>
                  <tr>
                    <th>Route</th>
                    <th>Distance</th>
                    <th>Duration</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><strong>Algorithm ({cmp.algorithm.name})</strong></td>
                    <td>{Number(cmp.algorithm.total_distance_km).toFixed(2)} km</td>
                    <td>{Number(cmp.algorithm.total_duration_min).toFixed(1)} min</td>
                  </tr>
                  <tr>
                    <td><strong>Manual (Human)</strong></td>
                    <td>{Number(cmp.human.total_distance_km).toFixed(2)} km</td>
                    <td>{Number(cmp.human.total_duration_min).toFixed(1)} min</td>
                  </tr>
                  <tr>
                    <td><strong>Difference (Human − Algo)</strong></td>
                    <td><strong>{Number(cmp.difference.distance_saved_km).toFixed(2)} km ({Number(cmp.difference.percentage_saved).toFixed(2)}%)</strong></td>
                    <td><strong>{Number(cmp.difference.duration_saved_min).toFixed(1)} min</strong></td>
                  </tr>
                </tbody>
              </table>
            </>
          ) : (
            <div className="empty-state">
              <p>Reorder stops on the left and click <strong>Compare Routes</strong>.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
