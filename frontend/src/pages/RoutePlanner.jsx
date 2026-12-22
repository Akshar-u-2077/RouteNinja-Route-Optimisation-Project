import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../services/api.js';
import { useRouteSession } from '../context/RouteContext.jsx';
import RouteMap from '../components/RouteMap.jsx';

const DEFAULT_STOPS = [
  { name: 'Depot (MG Road)', address: 'MG Road, Bengaluru' },
  { name: 'Indiranagar', address: 'Indiranagar, Bengaluru' },
  { name: 'Koramangala', address: 'Koramangala, Bengaluru' },
  { name: 'Jayanagar', address: 'Jayanagar, Bengaluru' },
];

export default function RoutePlanner() {
  const { session, updateSession, clearSession } = useRouteSession();

  const [stops, setStops] = useState(
    session.locations?.length >= 2
      ? session.locations.map((l) => ({ name: l.name, address: l.address }))
      : DEFAULT_STOPS
  );
  const [depotIndex, setDepotIndex] = useState(0);
  const [algorithm, setAlgorithm] = useState('nearest_neighbor_2opt');
  const [routeName, setRouteName] = useState('Bengaluru Delivery Tour');

  const [stepStatus, setStepStatus] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);

  const addStop = () => {
    if (stops.length >= 50) return;
    setStops([...stops, { name: `Stop ${stops.length}`, address: '' }]);
  };

  const removeStop = (idx) => {
    if (stops.length <= 2) return;
    const next = stops.filter((_, i) => i !== idx);
    setStops(next);
    if (depotIndex >= next.length) setDepotIndex(0);
    else if (depotIndex === idx) setDepotIndex(0);
  };

  const updateStop = (idx, field, value) => {
    setStops(stops.map((s, i) => (i === idx ? { ...s, [field]: value } : s)));
  };

  const handleGeocode = async () => {
    setError('');
    setSuccess('');
    if (stops.length < 2 || stops.length > 50) {
      setError('Please enter between 2 and 50 total locations (including the depot).');
      return;
    }
    const empty = stops.findIndex((s) => !s.name.trim() || !s.address.trim());
    if (empty !== -1) {
      setError(`Location #${empty + 1} requires both a name and an address.`);
      return;
    }

    setBusy(true);
    setStepStatus('Geocoding addresses via Nominatim...');
    try {
      const geoRes = await api.post('/geospatial/location-sets', {
        locations: stops.map((s) => ({ name: s.name.trim(), address: s.address.trim() })),
      });
      const resolvedLocs = geoRes.data.locations;
      const depotLoc = resolvedLocs[depotIndex] || resolvedLocs[0];

      setStepStatus('Building road-network distance & duration matrices via OSRM...');
      const matRes = await api.post('/geospatial/matrices/resolve', {
        location_set_id: geoRes.data.location_set_id,
        locations: resolvedLocs,
        profile: 'driving',
      });

      updateSession({
        locationSetId: geoRes.data.location_set_id,
        locations: resolvedLocs,
        depotId: depotLoc.id,
        matrix: matRes.data,
        optimization: null,
        nnResult: null,
        twoOptResult: null,
        geometry: null,
        explanation: null,
        alternatives: null,
        comparison: null,
      });
      setSuccess(`Geocoded ${resolvedLocs.length} locations and generated OSRM road matrices. Ready to optimize!`);
    } catch (err) {
      setError(getErrorMessage(err, 'Geocoding or matrix generation failed'));
    } finally {
      setBusy(false);
      setStepStatus('');
    }
  };

  const handleOptimize = async () => {
    if (!session.matrix || !session.locations.length) {
      setError('Please geocode and build road matrices first.');
      return;
    }
    setError('');
    setSuccess('');
    setBusy(true);
    const depotLoc = session.locations[depotIndex] || session.locations[0];
    const depotId = depotLoc.id;

    try {
      setStepStatus('Running Nearest Neighbor & 2-Opt optimization...');
      const basePayload = {
        location_set_id: session.locationSetId,
        matrix_id: session.matrix.matrix_id,
        depot_id: depotId,
        location_ids: session.matrix.location_ids,
        distance_matrix: session.matrix.distance_matrix,
        duration_matrix: session.matrix.duration_matrix,
        objective: 'distance',
        route_type: 'closed',
      };

      const [nnRes, twoOptRes] = await Promise.all([
        api.post('/optimization/solve', { ...basePayload, algorithm: 'nearest_neighbor' }),
        api.post('/optimization/solve', { ...basePayload, algorithm: 'nearest_neighbor_2opt' }),
      ]);

      const chosen = algorithm === 'nearest_neighbor' ? nnRes.data : twoOptRes.data;

      setStepStatus('Fetching actual OSRM road geometry...');
      const locMap = new Map(session.locations.map((l) => [String(l.id), l]));
      const orderedCoords = chosen.route
        .map((id) => locMap.get(String(id)))
        .filter(Boolean)
        .map((l) => ({ latitude: l.latitude, longitude: l.longitude }));

      const geomRes = await api.post('/geospatial/route/geometry', {
        location_set_id: session.locationSetId,
        locations: orderedCoords,
        profile: 'driving',
      });

      setStepStatus('Generating rule-based explanation...');
      const expRes = await api.post('/intelligence/explanations', {
        run_id: chosen.run_id,
        location_set_id: session.locationSetId,
        algorithm: chosen.selected_algorithm,
        route: chosen.route,
        metrics: chosen.metrics,
        locations: session.locations,
        legs: chosen.legs,
      });

      updateSession({
        depotId,
        optimization: chosen,
        nnResult: nnRes.data,
        twoOptResult: twoOptRes.data,
        geometry: geomRes.data,
        explanation: expRes.data,
      });

      setSuccess(
        `Optimized route ready: ${chosen.total_distance_km.toFixed(2)} km, ${chosen.total_duration_min.toFixed(1)} min (${chosen.selected_algorithm}).`
      );
    } catch (err) {
      setError(getErrorMessage(err, 'Optimization failed'));
    } finally {
      setBusy(false);
      setStepStatus('');
    }
  };

  const handleSaveRoute = async () => {
    if (!session.optimization) return;
    setError('');
    setSuccess('');
    setBusy(true);
    try {
      await api.post('/workspace/routes', {
        name: routeName.trim() || 'Optimized Route',
        description: `Closed TSP route with ${session.locations.length} stops`,
        locations: session.locations,
        total_distance_km: session.optimization.total_distance_km,
        total_duration_min: session.optimization.total_duration_min,
        algorithm: session.optimization.selected_algorithm,
        route_sequence: session.optimization.route,
        geometry: session.geometry,
        metrics_snapshot: session.optimization.metrics,
        source_module: 'workspace',
        source_type: 'optimization',
      });
      setSuccess(`Saved "${routeName.trim() || 'Optimized Route'}" to your workspace!`);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to save route'));
    } finally {
      setBusy(false);
    }
  };

  const locMap = new Map((session.locations || []).map((l) => [String(l.id), l]));

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Route Planner</h1>
          <p>Enter 2–50 locations (including 1 fixed depot), geocode with Nominatim, build OSRM matrices, and solve.</p>
        </div>
        <div className="row-actions">
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => { clearSession(); setStops(DEFAULT_STOPS); setDepotIndex(0); setSuccess(''); setError(''); }}
            disabled={busy}
          >
            Reset Session
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}
      {stepStatus && <div className="alert alert-info">{stepStatus}</div>}

      <div className="planner-layout">
        {/* Left panel: stop inputs & actions */}
        <div className="card">
          <div className="card-title">
            <span>Locations ({stops.length}/50)</span>
            <button className="btn btn-secondary btn-sm" type="button" onClick={addStop} disabled={busy || stops.length >= 50}>
              + Add Stop
            </button>
          </div>

          <div style={{ maxHeight: 370, overflowY: 'auto', paddingRight: 4 }}>
            {stops.map((stop, idx) => (
              <div key={idx} className="stop-row" style={{ alignItems: 'flex-start', flexDirection: 'column' }}>
                <div style={{ display: 'flex', alignItems: 'center', width: '100%', gap: '0.5rem' }}>
                  <span className={`stop-index${depotIndex === idx ? ' depot' : ''}`}>
                    {depotIndex === idx ? 'D' : idx}
                  </span>
                  <input
                    type="text"
                    placeholder="Stop name"
                    value={stop.name}
                    onChange={(e) => updateStop(idx, 'name', e.target.value)}
                    disabled={busy}
                  />
                  <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.75rem', whiteSpace: 'nowrap', margin: 0, cursor: 'pointer' }}>
                    <input
                      type="radio"
                      name="depot"
                      checked={depotIndex === idx}
                      onChange={() => setDepotIndex(idx)}
                      disabled={busy}
                    />
                    Depot
                  </label>
                  <button
                    className="btn btn-danger btn-sm"
                    type="button"
                    onClick={() => removeStop(idx)}
                    disabled={busy || stops.length <= 2}
                    title="Remove stop"
                  >
                    ×
                  </button>
                </div>
                <input
                  type="text"
                  placeholder="Address (e.g. Indiranagar, Bengaluru)"
                  value={stop.address}
                  onChange={(e) => updateStop(idx, 'address', e.target.value)}
                  disabled={busy}
                />
              </div>
            ))}
          </div>

          <div className="form-group" style={{ marginTop: '0.9rem' }}>
            <label htmlFor="algo-select">Primary Algorithm</label>
            <select id="algo-select" value={algorithm} onChange={(e) => setAlgorithm(e.target.value)} disabled={busy}>
              <option value="nearest_neighbor_2opt">Nearest Neighbor + 2-Opt (Recommended)</option>
              <option value="nearest_neighbor">Nearest Neighbor (Baseline)</option>
            </select>
          </div>

          <div className="row-actions" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
            <button className="btn btn-secondary" type="button" onClick={handleGeocode} disabled={busy}>
              1. Geocode &amp; Matrix
            </button>
            <button
              className="btn btn-primary"
              type="button"
              onClick={handleOptimize}
              disabled={busy || !session.matrix}
            >
              2. Optimize Route
            </button>
          </div>

          {session.optimization && (
            <div style={{ marginTop: '1rem', paddingTop: '0.9rem', borderTop: '1px solid var(--border)' }}>
              <div className="form-group">
                <label htmlFor="save-route-name">Save Route As</label>
                <input
                  id="save-route-name"
                  type="text"
                  value={routeName}
                  onChange={(e) => setRouteName(e.target.value)}
                />
              </div>
              <button className="btn btn-primary btn-block" type="button" onClick={handleSaveRoute} disabled={busy}>
                Save Route to Workspace
              </button>
            </div>
          )}
        </div>

        {/* Right panel: live Leaflet map + results summary */}
        <div>
          <div className="card">
            <div className="card-title">
              <span>Interactive Map</span>
              {session.optimization && (
                <span className="badge badge-success">
                  {session.optimization.total_distance_km.toFixed(2)} km &bull; {session.optimization.total_duration_min.toFixed(1)} min
                </span>
              )}
            </div>
            <RouteMap
              locations={session.locations}
              route={session.optimization?.route || []}
              depotId={session.depotId}
              geometry={session.geometry}
              height={420}
            />
          </div>

          {session.optimization && (
            <div className="card">
              <div className="card-title">
                <span>Ordered Route Sequence</span>
                <div className="row-actions">
                  <Link to="/explanations" className="btn btn-secondary btn-sm">Explanation</Link>
                  <Link to="/alternatives" className="btn btn-secondary btn-sm">Alternatives</Link>
                  <Link to="/comparisons" className="btn btn-secondary btn-sm">Compare Manual</Link>
                </div>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', alignItems: 'center' }}>
                {session.optimization.route.map((id, idx) => {
                  const loc = locMap.get(String(id));
                  const isDepot = String(id) === String(session.depotId);
                  return (
                    <React.Fragment key={`${id}-${idx}`}>
                      <span className={`badge ${isDepot ? 'badge-depot' : 'badge-primary'}`}>
                        {idx + 1}. {loc?.name || id}
                      </span>
                      {idx < session.optimization.route.length - 1 && <span style={{ color: '#94a3b8' }}>→</span>}
                    </React.Fragment>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
