import React from 'react';
import { Link } from 'react-router-dom';
import { useRouteSession } from '../context/RouteContext.jsx';

export default function Metrics() {
  const { session } = useRouteSession();
  const opt = session.optimization;
  const nn = session.nnResult;
  const t2 = session.twoOptResult;

  if (!opt) {
    return (
      <div className="card">
        <div className="empty-state">
          <h3>No optimization metrics available</h3>
          <p style={{ marginBottom: '1rem' }}>Run an optimization in the Route Planner to inspect distance, duration, and 2-Opt improvement.</p>
          <Link to="/planner" className="btn btn-primary">Open Route Planner</Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Optimization Metrics</h1>
          <p>Computed strictly from the OSRM road-network distance and duration matrices.</p>
        </div>
        <span className="badge badge-success">Run ID: {opt.run_id?.slice(0, 8)}</span>
      </div>

      <div className="grid-4" style={{ marginBottom: '1rem' }}>
        <div className="kpi-card">
          <div className="kpi-label">Total Road Distance</div>
          <div className="kpi-value">{Number(opt.total_distance_km).toFixed(2)} km</div>
          <div className="kpi-sub">Closed tour incl. return</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Total Est. Duration</div>
          <div className="kpi-value">{Number(opt.total_duration_min).toFixed(1)} min</div>
          <div className="kpi-sub">Sum of duration matrix edges</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">2-Opt Improvement</div>
          <div className="kpi-value">{Number(opt.improvement_percentage || 0).toFixed(2)}%</div>
          <div className="kpi-sub">{opt.two_opt_iterations} pass(es)</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Computation Time</div>
          <div className="kpi-value">{Number(opt.computation_time_ms || 0).toFixed(2)} ms</div>
          <div className="kpi-sub">Feasible: {opt.feasible ? 'Yes' : 'No'}</div>
        </div>
      </div>

      {nn && t2 && (
        <div className="card">
          <div className="card-title"><span>Algorithm Comparison (Same Road Matrix)</span></div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Algorithm</th>
                  <th>Total Distance (km)</th>
                  <th>Total Duration (min)</th>
                  <th>2-Opt Passes</th>
                  <th>Improvement vs NN</th>
                  <th>Runtime</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><strong>Nearest Neighbor</strong></td>
                  <td>{Number(nn.total_distance_km).toFixed(2)} km</td>
                  <td>{Number(nn.total_duration_min).toFixed(1)} min</td>
                  <td>0</td>
                  <td>Baseline</td>
                  <td>{Number(nn.computation_time_ms).toFixed(2)} ms</td>
                </tr>
                <tr>
                  <td><strong>Nearest Neighbor + 2-Opt</strong> <span className="badge badge-primary">Best</span></td>
                  <td>{Number(t2.total_distance_km).toFixed(2)} km</td>
                  <td>{Number(t2.total_duration_min).toFixed(1)} min</td>
                  <td>{t2.two_opt_iterations}</td>
                  <td>{Number(t2.improvement_percentage).toFixed(2)}%</td>
                  <td>{Number(t2.computation_time_ms).toFixed(2)} ms</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
