import { useEffect, useState } from 'react';
import { getDashboard } from '../services/api';

const formatDate = (value) => {
  if (!value) {
    return 'Not available';
  }
  return new Date(value).toLocaleString();
};

function Dashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const response = await getDashboard();
        setDashboard(response.data);
      } catch (requestError) {
        console.error('Dashboard request failed:', requestError);

        if (requestError.response?.status === 401) {
          setError('Your session has expired. Please log in again.');
        } else {
          setError('Unable to load the dashboard.');
        }
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, []);

  if (loading) {
    return <div className="dashboard-container"><p>Loading dashboard workspace...</p></div>;
  }

  if (error) {
    return (
      <div className="dashboard-container" style={{ textAlign: 'center', marginTop: '80px' }}>
        <div className="card" style={{ maxWidth: '450px', margin: '0 auto', padding: '32px' }}>
          <h2 style={{ color: '#ef4444', marginBottom: '12px' }}>Session Notice</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>{error}</p>
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              localStorage.removeItem('routeNinjaToken');
              window.location.href = '/login';
            }}
          >
            Sign In Again
          </button>
        </div>
      </div>
    );
  }

  const {
    user,
    summary,
    defaultVehicle,
    savedRoutes,
    routeHistory,
    preferences,
    services
  } = dashboard;

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <h1>RouteNinja</h1>
        <p>Welcome back, <strong>{user.displayName}</strong> ({user.email}) • Account Status: <span style={{ color: '#10b981', fontWeight: '500' }}>{user.status}</span></p>
      </div>

      <div className="metrics-grid">
        <div className="metric-card">
          <h3>Registered Vehicles</h3>
          <p className="metric-value">{summary.vehicleCount}</p>
        </div>
        <div className="metric-card">
          <h3>Saved Routes</h3>
          <p className="metric-value">{summary.savedRouteCount}</p>
        </div>
        <div className="metric-card">
          <h3>Route History Entries</h3>
          <p className="metric-value">{summary.historyCount}</p>
        </div>
      </div>

      <div className="content-grid">
        <div className="content-card">
          <h2>Default Assigned Vehicle</h2>
          {defaultVehicle ? (
            <div>
              <p><strong>Name:</strong> {defaultVehicle.vehicleName}</p>
              <p><strong>Type:</strong> {defaultVehicle.vehicleType}</p>
              <p><strong>Registration:</strong> {defaultVehicle.registrationNumber || 'Not provided'}</p>
              <p><strong>Capacity:</strong> {defaultVehicle.capacityKg ?? 'Not provided'} kg</p>
              <p><strong>Status:</strong> {defaultVehicle.status}</p>
            </div>
          ) : (
            <p style={{ color: '#64748b' }}>
              No default vehicle selected. Visit <a href="/preferences" style={{ color: '#3b82f6' }}>Preferences</a> to choose one.
            </p>
          )}
        </div>

        <div className="content-card">
          <h2>Planning Preferences</h2>
          <p><strong>Preferred Algorithm:</strong> {preferences.preferredAlgorithm || 'No preference selected'}</p>
          <p><strong>Distance Unit:</strong> {preferences.displayPreferences.distanceUnit || 'kilometres'}</p>
          <p><strong>Duration Unit:</strong> {preferences.displayPreferences.durationUnit || 'minutes'}</p>
          <div style={{ marginTop: '10px', fontSize: '13px', color: '#64748b' }}>
            <span>Fuel: {preferences.displayPreferences.showFuel ? 'Shown' : 'Hidden'}</span> |{' '}
            <span>Cost: {preferences.displayPreferences.showCost ? 'Shown' : 'Hidden'}</span> |{' '}
            <span>Emissions: {preferences.displayPreferences.showEmissions ? 'Shown' : 'Hidden'}</span>
          </div>
        </div>
      </div>

      <div className="content-grid">
        <div className="content-card">
          <h2>Recent Saved Routes</h2>
          {savedRoutes.length === 0 ? (
            <p style={{ color: '#64748b' }}>No saved routes found.</p>
          ) : (
            <ul style={{ paddingLeft: '20px', margin: 0 }}>
              {savedRoutes.map((route) => (
                <li key={route.savedRouteId} style={{ marginBottom: '10px' }}>
                  <strong>{route.routeName}</strong>
                  <p style={{ fontSize: '13px', color: '#64748b' }}>{route.description || 'No description provided.'}</p>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="content-card">
          <h2>Recent Route History</h2>
          {routeHistory.length === 0 ? (
            <p style={{ color: '#64748b' }}>No route history found.</p>
          ) : (
            <ul style={{ paddingLeft: '20px', margin: 0 }}>
              {routeHistory.map((entry) => (
                <li key={entry.historyId} style={{ marginBottom: '10px' }}>
                  <strong>{entry.locationSetReference || 'Planning attempt'}</strong>
                  <p style={{ fontSize: '13px', color: '#64748b' }}>Status: {entry.status} • {formatDate(entry.createdAt)}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="content-card">
        <h2>System Modules Status</h2>
        <div className="modules-grid">
          {Object.entries(services).map(([key, service]) => (
            <div key={key} className="module-box">
              <h4>{service.name}</h4>
              <p>● {service.status}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default Dashboard;