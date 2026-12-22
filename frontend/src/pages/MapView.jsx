import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useRouteSession } from '../context/RouteContext.jsx';
import RouteMap from '../components/RouteMap.jsx';

export default function MapView() {
  const { session } = useRouteSession();
  const [highlightId, setHighlightId] = useState(null);

  if (!session.locations?.length) {
    return (
      <div className="card">
        <div className="empty-state">
          <h3>No active route on the map</h3>
          <p style={{ marginBottom: '1rem' }}>Plan and geocode a route first to inspect markers and road-network geometry.</p>
          <Link to="/planner" className="btn btn-primary">Go to Route Planner</Link>
        </div>
      </div>
    );
  }

  const locMap = new Map(session.locations.map((l) => [String(l.id), l]));
  const legs = session.optimization?.legs || [];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Map &amp; Leg-by-Leg Sequence</h1>
          <p>Click any stop in the sequence table to highlight it on the OpenStreetMap Leaflet view.</p>
        </div>
        <Link to="/planner" className="btn btn-secondary">Back to Planner</Link>
      </div>

      <div className="card" style={{ marginBottom: '1rem' }}>
        <RouteMap
          locations={session.locations}
          route={session.optimization?.route || []}
          depotId={session.depotId}
          geometry={session.geometry}
          height={490}
          highlightStopId={highlightId}
        />
      </div>

      {legs.length > 0 && (
        <div className="card">
          <div className="card-title">
            <span>Leg Breakdown ({legs.length} segments)</span>
            <span className="badge badge-primary">
              Total: {Number(session.optimization.total_distance_km).toFixed(2)} km / {Number(session.optimization.total_duration_min).toFixed(1)} min
            </span>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Leg</th>
                  <th>From</th>
                  <th>To</th>
                  <th>Road Distance</th>
                  <th>Est. Duration</th>
                </tr>
              </thead>
              <tbody>
                {legs.map((leg) => (
                  <tr
                    key={leg.sequence}
                    onClick={() => setHighlightId(leg.to_id)}
                    style={{ cursor: 'pointer', background: highlightId === leg.to_id ? 'var(--accent-soft)' : undefined }}
                  >
                    <td><strong>#{leg.sequence}</strong></td>
                    <td>{locMap.get(String(leg.from_id))?.name || leg.from_id}</td>
                    <td>{locMap.get(String(leg.to_id))?.name || leg.to_id}</td>
                    <td>{Number(leg.distance_km).toFixed(2)} km</td>
                    <td>{Number(leg.duration_min).toFixed(1)} min</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
