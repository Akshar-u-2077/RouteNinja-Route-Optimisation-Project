import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useRouteSession } from '../context/RouteContext.jsx';

export default function Dashboard() {
  const { user } = useAuth();
  const { session } = useRouteSession();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/workspace/dashboard')
      .then((res) => setData(res.data.dashboard))
      .catch((err) => setError(getErrorMessage(err, 'Failed to load dashboard')))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Welcome back, {user?.name || 'Planner'}</h1>
          <p>Overview of your saved delivery routes, fleet vehicles, and active optimization session.</p>
        </div>
        <div className="row-actions">
          <Link to="/planner" className="btn btn-primary">Plan New Route</Link>
          <Link to="/vehicles" className="btn btn-secondary">Manage Vehicles</Link>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="grid-4" style={{ marginBottom: '1.15rem' }}>
        <div className="kpi-card">
          <div className="kpi-label">Saved Routes</div>
          <div className="kpi-value">{loading ? '—' : data?.saved_route_count ?? 0}</div>
          <div className="kpi-sub">Persisted in workspace</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Vehicles</div>
          <div className="kpi-value">{loading ? '—' : data?.vehicle_count ?? 0}</div>
          <div className="kpi-sub">Configured for INR cost</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Total Planned Distance</div>
          <div className="kpi-value">{loading ? '—' : `${(data?.total_distance_km ?? 0).toFixed(1)} km`}</div>
          <div className="kpi-sub">Across saved routes</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Active Session</div>
          <div className="kpi-value">
            {session.optimization ? `${Number(session.optimization.total_distance_km).toFixed(1)} km` : 'Idle'}
          </div>
          <div className="kpi-sub">
            {session.optimization
              ? `${session.locations.length} stops (${session.optimization.selected_algorithm})`
              : 'No active route calculated'}
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-title">
            <span>Recent Saved Routes</span>
            <Link to="/saved-routes" style={{ fontSize: '0.82rem', color: 'var(--primary)' }}>View all →</Link>
          </div>
          {loading ? (
            <p style={{ color: 'var(--text-subtle)' }}>Loading routes...</p>
          ) : data?.recent_routes?.length > 0 ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Route</th>
                    <th>Algorithm</th>
                    <th>Distance</th>
                    <th>Duration</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recent_routes.map((r) => (
                    <tr key={r.id}>
                      <td><strong>{r.name}</strong></td>
                      <td><span className="badge badge-primary">{r.algorithm}</span></td>
                      <td>{Number(r.total_distance_km || 0).toFixed(2)} km</td>
                      <td>{Number(r.total_duration_min || 0).toFixed(1)} min</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state">
              <h3>No saved routes yet</h3>
              <p style={{ marginBottom: '0.9rem' }}>Geocode stops in the Route Planner and save your first optimized tour.</p>
              <Link to="/planner" className="btn btn-primary btn-sm">Open Route Planner</Link>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-title">
            <span>Initial Release Capabilities</span>
            <span className="badge badge-success">Active Scope</span>
          </div>
          <table>
            <tbody>
              <tr><td><strong>Routing</strong></td><td>Single vehicle, closed TSP, 1 fixed depot (2–50 stops)</td></tr>
              <tr><td><strong>Geospatial (M1)</strong></td><td>Nominatim geocoding + OSRM road distance/duration matrices</td></tr>
              <tr><td><strong>Optimization (M2)</strong></td><td>Nearest Neighbor &amp; NN + 2-Opt local search</td></tr>
              <tr><td><strong>Intelligence (M3)</strong></td><td>Rule-based explanations, alternatives, human comparison, what-if, INR cost</td></tr>
              <tr><td><strong>Workspace (M4)</strong></td><td>JWT auth, vehicles, saved routes, history &amp; preferences</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
