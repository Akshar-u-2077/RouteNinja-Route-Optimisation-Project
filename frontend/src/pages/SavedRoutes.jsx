import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../services/api.js';

export default function SavedRoutes() {
  const [routes, setRoutes] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = () => {
    setLoading(true);
    Promise.all([api.get('/workspace/routes'), api.get('/workspace/history')])
      .then(([rRes, hRes]) => {
        setRoutes(rRes.data.routes || []);
        setHistory(hRes.data.history || []);
      })
      .catch((err) => setError(getErrorMessage(err, 'Failed to load saved routes')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleDelete = async (id) => {
    try {
      await api.delete(`/workspace/routes/${id}`);
      loadData();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to delete route'));
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Saved Routes &amp; History</h1>
          <p>Routes persisted to your workspace schema and isolated to your account.</p>
        </div>
        <Link to="/planner" className="btn btn-primary">Plan New Route</Link>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        <div className="card-title"><span>Saved Routes ({routes.length})</span></div>
        {loading ? (
          <p style={{ color: 'var(--text-subtle)' }}>Loading...</p>
        ) : routes.length > 0 ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Source</th>
                  <th>Algorithm</th>
                  <th>Distance</th>
                  <th>Duration</th>
                  <th>Created</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {routes.map((r) => (
                  <tr key={r.id}>
                    <td><strong>{r.name}</strong></td>
                    <td><span className="badge badge-neutral">{r.source_type || 'optimization'}</span></td>
                    <td><span className="badge badge-primary">{r.algorithm}</span></td>
                    <td>{Number(r.total_distance_km || 0).toFixed(2)} km</td>
                    <td>{Number(r.total_duration_min || 0).toFixed(1)} min</td>
                    <td>{new Date(r.created_at).toLocaleString()}</td>
                    <td>
                      <button className="btn btn-danger btn-sm" onClick={() => handleDelete(r.id)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state">
            <h3>No saved routes yet</h3>
            <p style={{ marginBottom: '0.9rem' }}>Calculate and save a route in the Route Planner or Alternatives view.</p>
            <Link to="/planner" className="btn btn-primary btn-sm">Open Route Planner</Link>
          </div>
        )}
      </div>

      <div className="card" style={{ marginTop: '1rem' }}>
        <div className="card-title"><span>Route History ({history.length})</span></div>
        {history.length > 0 ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Route Snapshot</th><th>Algorithm</th><th>Distance</th><th>Recorded At</th></tr>
              </thead>
              <tbody>
                {history.map((h) => (
                  <tr key={h.id}>
                    <td><strong>{h.route_data?.name || 'Route'}</strong></td>
                    <td>{h.route_data?.algorithm || '—'}</td>
                    <td>{Number(h.route_data?.total_distance_km || 0).toFixed(2)} km</td>
                    <td>{new Date(h.viewed_at).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p style={{ color: 'var(--text-subtle)' }}>No route history recorded yet.</p>
        )}
      </div>
    </div>
  );
}
