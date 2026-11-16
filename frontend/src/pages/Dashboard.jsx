import { useEffect, useState } from 'react';
import { getDashboard } from '../services/api';

function Dashboard({ onLogout }) {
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

  return (
    <main>
      <h1>RouteNinja Dashboard</h1>

      <section>
        <h2>Welcome, {dashboard.user.displayName}</h2>
        <p>Email: {dashboard.user.email}</p>
        <p>Account status: {dashboard.user.status}</p>
      </section>

      <section>
        <h2>RouteNinja Modules</h2>

        <div>
          {Object.entries(dashboard.services).map(([key, service]) => (
            <article key={key}>
              <h3>{service.name}</h3>
              <p>Status: {service.status}</p>
            </article>
          ))}
        </div>
      </section>

      <button type="button" onClick={onLogout}>
        Log out
      </button>
    </main>
  );
}

export default Dashboard;