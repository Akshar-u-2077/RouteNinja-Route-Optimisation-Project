import React, { useEffect, useState } from 'react';
import api, { getErrorMessage } from '../services/api.js';
import { useRouteSession } from '../context/RouteContext.jsx';

export default function VehicleManagement() {
  const { session } = useRouteSession();
  const [vehicles, setVehicles] = useState([]);
  const [name, setName] = useState('');
  const [vehicleType, setVehicleType] = useState('petrol');
  const [efficiency, setEfficiency] = useState('15');
  const [fuelPrice, setFuelPrice] = useState('102');
  const [distanceKm, setDistanceKm] = useState(
    session.optimization ? String(session.optimization.total_distance_km) : '25'
  );
  const [analysis, setAnalysis] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);

  const loadVehicles = () => {
    api.get('/workspace/vehicles')
      .then((res) => setVehicles(res.data.vehicles || []))
      .catch((err) => setError(getErrorMessage(err, 'Failed to load vehicles')));
  };

  useEffect(() => {
    loadVehicles();
  }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setBusy(true);
    try {
      await api.post('/workspace/vehicles', {
        name,
        vehicle_type: vehicleType,
        fuel_efficiency_km_per_l: Number(efficiency),
        fuel_price_inr_per_l: Number(fuelPrice),
      });
      setName('');
      setSuccess('Vehicle added to workspace.');
      loadVehicles();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to add vehicle'));
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/workspace/vehicles/${id}`);
      loadVehicles();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to delete vehicle'));
    }
  };

  const handleAnalyze = async (v) => {
    setError('');
    try {
      const res = await api.post('/intelligence/vehicle-analysis', {
        vehicle_name: v.name,
        vehicle_type: v.vehicle_type,
        distance_km: Number(distanceKm || 0),
        efficiency: Number(v.fuel_efficiency_km_per_l),
        fuel_price_inr: Number(v.fuel_price_inr_per_l),
      });
      setAnalysis(res.data);
    } catch (err) {
      setError(getErrorMessage(err, 'Cost analysis failed'));
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Vehicles &amp; Fuel Cost Analysis</h1>
          <p>Enter your vehicle efficiency and fuel/energy price (INR) to estimate route operating costs.</p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="grid-2">
        <div className="card">
          <div className="card-title"><span>Add Vehicle</span></div>
          <form onSubmit={handleAdd}>
            <div className="form-group">
              <label>Vehicle Name</label>
              <input type="text" placeholder="e.g. City Delivery Van" value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div className="form-group">
              <label>Fuel / Energy Type</label>
              <select value={vehicleType} onChange={(e) => setVehicleType(e.target.value)}>
                <option value="petrol">Petrol (km/L &amp; INR/L)</option>
                <option value="diesel">Diesel (km/L &amp; INR/L)</option>
                <option value="electric">Electric (km/kWh &amp; INR/kWh)</option>
              </select>
            </div>
            <div className="grid-2">
              <div className="form-group">
                <label>Efficiency ({vehicleType === 'electric' ? 'km/kWh' : 'km/L'})</label>
                <input type="number" step="0.1" min="0.1" value={efficiency} onChange={(e) => setEfficiency(e.target.value)} required />
              </div>
              <div className="form-group">
                <label>Price ({vehicleType === 'electric' ? 'INR/kWh' : 'INR/L'})</label>
                <input type="number" step="0.1" min="0" value={fuelPrice} onChange={(e) => setFuelPrice(e.target.value)} required />
              </div>
            </div>
            <button className="btn btn-primary" type="submit" disabled={busy}>Add Vehicle</button>
          </form>
        </div>

        <div className="card">
          <div className="card-title"><span>INR Cost Estimate</span></div>
          <div className="form-group">
            <label>Route Distance (km)</label>
            <input type="number" step="0.1" min="0" value={distanceKm} onChange={(e) => setDistanceKm(e.target.value)} />
          </div>
          {analysis ? (
            <div>
              <div className="grid-3" style={{ marginBottom: '0.8rem' }}>
                <div className="kpi-card">
                  <div className="kpi-label">Consumption</div>
                  <div className="kpi-value" style={{ fontSize: '1.25rem' }}>{analysis.consumption} {analysis.consumption_unit}</div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">Total Cost</div>
                  <div className="kpi-value" style={{ fontSize: '1.25rem' }}>₹{Number(analysis.estimated_cost_inr).toFixed(2)}</div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">Cost / km</div>
                  <div className="kpi-value" style={{ fontSize: '1.25rem' }}>₹{Number(analysis.cost_per_km_inr).toFixed(2)}</div>
                </div>
              </div>
              <div className="alert alert-info" style={{ marginBottom: 0 }}>
                <strong>{analysis.vehicle_name}:</strong> {analysis.assumptions?.join(' ')}
              </div>
            </div>
          ) : (
            <div className="empty-state">
              <p>Click <strong>Estimate Cost</strong> on any saved vehicle below.</p>
            </div>
          )}
        </div>
      </div>

      <div className="card" style={{ marginTop: '1rem' }}>
        <div className="card-title"><span>Your Vehicles ({vehicles.length})</span></div>
        {vehicles.length > 0 ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Name</th><th>Type</th><th>Efficiency</th><th>Fuel/Energy Price</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {vehicles.map((v) => (
                  <tr key={v.id}>
                    <td><strong>{v.name}</strong></td>
                    <td><span className="badge badge-neutral">{v.vehicle_type}</span></td>
                    <td>{Number(v.fuel_efficiency_km_per_l)} {v.vehicle_type === 'electric' ? 'km/kWh' : 'km/L'}</td>
                    <td>₹{Number(v.fuel_price_inr_per_l)} {v.vehicle_type === 'electric' ? '/kWh' : '/L'}</td>
                    <td>
                      <div className="row-actions">
                        <button className="btn btn-primary btn-sm" onClick={() => handleAnalyze(v)}>Estimate Cost</button>
                        <button className="btn btn-danger btn-sm" onClick={() => handleDelete(v.id)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state">
            <h3>No vehicles saved yet</h3>
            <p>Add a vehicle above to compute INR operating costs for your routes.</p>
          </div>
        )}
      </div>
    </div>
  );
}
