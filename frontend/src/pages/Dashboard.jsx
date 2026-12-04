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
    return <p>Loading dashboard...</p>;
  }

  if (error) {
    return <p>{error}</p>;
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
    <main>
      <h1>RouteNinja Dashboard</h1>

      <section>
        <h2>Welcome, {user.displayName}</h2>
        <p>Email: {user.email}</p>
        <p>Account status: {user.status}</p>
        <p>Member since: {formatDate(user.createdAt)}</p>
      </section>

      <section>
        <h2>Workspace summary</h2>

        <ul>
          <li>Vehicles: {summary.vehicleCount}</li>
          <li>Saved routes: {summary.savedRouteCount}</li>
          <li>Route history entries: {summary.historyCount}</li>
        </ul>
      </section>

      <section>
        <h2>Default vehicle</h2>

        {defaultVehicle ? (
          <div>
            <p>
              <strong>Name:</strong> {defaultVehicle.vehicleName}
            </p>
            <p>
              <strong>Type:</strong> {defaultVehicle.vehicleType}
            </p>
            <p>
              <strong>Registration:</strong>{' '}
              {defaultVehicle.registrationNumber ||
                'Not provided'}
            </p>
            <p>
              <strong>Capacity:</strong>{' '}
              {defaultVehicle.capacityKg ?? 'Not provided'} kg
            </p>
            <p>
              <strong>Status:</strong> {defaultVehicle.status}
            </p>
          </div>
        ) : (
          <p>
            No default vehicle selected. Visit Preferences to
            choose one.
          </p>
        )}
      </section>

      <section>
        <h2>Recent saved routes</h2>

        {savedRoutes.length === 0 ? (
          <p>No saved routes found.</p>
        ) : (
          <ul>
            {savedRoutes.map((route) => (
              <li key={route.savedRouteId}>
                <h3>{route.routeName}</h3>
                <p>
                  {route.description ||
                    'No description provided.'}
                </p>
                <p>Created: {formatDate(route.createdAt)}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2>Recent route history</h2>

        {routeHistory.length === 0 ? (
          <p>No route history found.</p>
        ) : (
          <ul>
            {routeHistory.map((entry) => (
              <li key={entry.historyId}>
                <h3>
                  {entry.locationSetReference ||
                    'Planning attempt'}
                </h3>
                <p>Status: {entry.status}</p>
                <p>Created: {formatDate(entry.createdAt)}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2>Current preferences</h2>

        <p>
          <strong>Preferred algorithm:</strong>{' '}
          {preferences.preferredAlgorithm ||
            'No preference selected'}
        </p>

        <p>
          <strong>Distance unit:</strong>{' '}
          {preferences.displayPreferences.distanceUnit ||
            'kilometres'}
        </p>

        <p>
          <strong>Duration unit:</strong>{' '}
          {preferences.displayPreferences.durationUnit ||
            'minutes'}
        </p>

        <ul>
          <li>
            Fuel estimates:{' '}
            {preferences.displayPreferences.showFuel
              ? 'Shown'
              : 'Hidden'}
          </li>
          <li>
            Cost estimates:{' '}
            {preferences.displayPreferences.showCost
              ? 'Shown'
              : 'Hidden'}
          </li>
          <li>
            Emissions estimates:{' '}
            {preferences.displayPreferences.showEmissions
              ? 'Shown'
              : 'Hidden'}
          </li>
        </ul>
      </section>

      <section>
        <h2>RouteNinja modules</h2>

        <div>
          {Object.entries(services).map(([key, service]) => (
            <article key={key}>
              <h3>{service.name}</h3>
              <p>Status: {service.status}</p>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}

export default Dashboard;