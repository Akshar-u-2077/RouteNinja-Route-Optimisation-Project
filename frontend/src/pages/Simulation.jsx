import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../services/api.js';
import { useRouteSession } from '../context/RouteContext.jsx';

export default function Simulation() {
  const { session, updateSession } = useRouteSession();
  const [simStops, setSimStops] = useState([]);
  const [depotId, setDepotId] = useState('');
  const [newName, setNewName] = useState('');
  const [newAddress, setNewAddress] = useState('');
  const [simName, setSimName] = useState('What-If Scenario');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (session.locations?.length) {
      setSimStops(session.locations.map((l) => ({ ...l })));
      setDepotId(session.depotId || session.locations[0].id);
    }
  }, [session.locations, session.depotId]);

  if (!session.optimization || !session.locations?.length) {
    return (
      <div className="card">
        <div className="empty-state">
          <h3>No baseline route to simulate</h3>
          <p style={{ marginBottom: '1rem' }}>Optimize a baseline route in the Route Planner first, then test what-if changes here.</p>
          <Link to="/planner" className="btn btn-primary">Open Route Planner</Link>
        </div>
      </div>
    );
  }

  const addStop = () => {
    if (!newName.trim() || !newAddress.trim()) return;
    setSimStops([...simStops, { id: `new_${Date.now()}`, name: newName.trim(), address: newAddress.trim() }]);
    setNewName('');
    setNewAddress('');
  };

  const removeStop = (id) => {
    if (simStops.length <= 2) return;
    const next = simStops.filter((s) => s.id !== id);
    setSimStops(next);
    if (depotId === id) setDepotId(next[0].id);
  };

  const runSimulation = async () => {
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      const res = await api.post('/intelligence/simulations', {
        name: simName.trim() || 'What-If Simulation',
        original_run_id: session.optimization.run_id,
        original_metrics: session.optimization.metrics,
        original_route: session.optimization.route,
        depot_id: depotId,
        locations: simStops,
        algorithm: session.optimization.selected_algorithm,
        change_summary: `Simulated ${simStops.length} stops (original had ${session.locations.length})`,
      });
      updateSession({ simulation: res.data });
      setSuccess('Simulation complete! Fresh OSRM matrix fetched and original baseline preserved unchanged.');
    } catch (err) {
      setError(getErrorMessage(err, 'Simulation failed'));
    } finally {
      setBusy(false);
    }
  };

  const saveSimulation = async () => {
    if (!session.simulation?.selected_route_id) return;
    setError('');
    setSuccess('');
    try {
      await api.post('/workspace/routes/selection', {
        selected_route_id: session.simulation.selected_route_id,
        source_module: 'intelligence',
        source_type: 'simulation',
        simulation_id: session.simulation.simulation_id,
        save_requested: true,
        name: session.simulation.name,
      });
      setSuccess('Simulation route saved to workspace!');
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to save simulation route'));
    }
  };

  const sim = session.simulation;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>What-If Simulation</h1>
          <p>Add/remove stops or change the depot, then explicitly recalculate. Your original baseline route stays untouched.</p>
        </div>
        <button className="btn btn-primary" onClick={runSimulation} disabled={busy}>
          {busy ? 'Recalculating...' : 'Recalculate Simulation'}
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="grid-2">
        <div className="card">
          <div className="card-title"><span>Modify Scenario</span></div>
          <div className="form-group">
            <label>Simulation Label</label>
            <input type="text" value={simName} onChange={(e) => setSimName(e.target.value)} />
          </div>

          {simStops.map((s) => (
            <div key={s.id} className="stop-row">
              <span className={`stop-index${depotId === s.id ? ' depot' : ''}`}>{depotId === s.id ? 'D' : '•'}</span>
              <div style={{ flex: 1 }}>
                <strong>{s.name}</strong>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-subtle)' }}>{s.address}</div>
              </div>
              <button className="btn btn-secondary btn-sm" onClick={() => setDepotId(s.id)} disabled={depotId === s.id}>
                {depotId === s.id ? 'Depot' : 'Set Depot'}
              </button>
              <button className="btn btn-danger btn-sm" onClick={() => removeStop(s.id)} disabled={simStops.length <= 2}>×</button>
            </div>
          ))}

          <div style={{ marginTop: '0.9rem', paddingTop: '0.85rem', borderTop: '1px solid var(--border)' }}>
            <div className="grid-2">
              <input type="text" placeholder="New stop name" value={newName} onChange={(e) => setNewName(e.target.value)} />
              <input type="text" placeholder="Address (e.g. Whitefield, Bengaluru)" value={newAddress} onChange={(e) => setNewAddress(e.target.value)} />
            </div>
            <button className="btn btn-secondary btn-sm" style={{ marginTop: '0.5rem' }} onClick={addStop}>+ Add Stop to Scenario</button>
          </div>
        </div>

        <div className="card">
          <div className="card-title">
            <span>Simulation vs Baseline</span>
            {sim && <span className="badge badge-warn">SIMULATION</span>}
          </div>
          {sim ? (
            <>
              <table>
                <thead>
                  <tr><th>Metric</th><th>Original Baseline</th><th>Simulated</th><th>Change</th></tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Distance</td>
                    <td>{Number(sim.original_distance_km).toFixed(2)} km</td>
                    <td>{Number(sim.metrics.total_distance_km).toFixed(2)} km</td>
                    <td><strong>{Number(sim.delta.distance_change_km) >= 0 ? '+' : ''}{Number(sim.delta.distance_change_km).toFixed(2)} km</strong></td>
                  </tr>
                  <tr>
                    <td>Duration</td>
                    <td>{Number(sim.original_duration_min).toFixed(1)} min</td>
                    <td>{Number(sim.metrics.total_duration_min).toFixed(1)} min</td>
                    <td><strong>{Number(sim.delta.duration_change_min) >= 0 ? '+' : ''}{Number(sim.delta.duration_change_min).toFixed(1)} min</strong></td>
                  </tr>
                </tbody>
              </table>
              <button className="btn btn-primary btn-sm" style={{ marginTop: '1rem' }} onClick={saveSimulation}>
                Save Simulation Route
              </button>
            </>
          ) : (
            <div className="empty-state">
              <p>Modify stops or depot on the left, then click <strong>Recalculate Simulation</strong>.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
