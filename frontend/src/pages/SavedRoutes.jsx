import { useEffect, useState } from 'react';
import {
  createSavedRoute,
  deleteSavedRoute,
  getSavedRoute,
  getSavedRoutes
} from '../services/api';

const emptyForm = {
  routeName: '',
  description: '',
  locationReferences: '',
  routeSequence: '',
  totalDistanceKm: '',
  totalDurationMinutes: ''
};

const parseList = (value) =>
  value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

function SavedRoutes() {
  const [savedRoutes, setSavedRoutes] = useState([]);
  const [selectedRoute, setSelectedRoute] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const loadSavedRoutes = async () => {
      try {
        const response = await getSavedRoutes();
        setSavedRoutes(response.data.savedRoutes);
      } catch (requestError) {
        console.error('Saved routes request failed:', requestError);
        setError(
          requestError.response?.data?.error ||
            'Unable to load saved routes.'
        );
      } finally {
        setLoading(false);
      }
    };

    loadSavedRoutes();
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((currentForm) => ({
      ...currentForm,
      [name]: value
    }));
  };

  const handleCreate = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    setSaving(true);

    const locationReferences = parseList(form.locationReferences);
    const routeSequence = parseList(form.routeSequence);

    if (locationReferences.length === 0 || routeSequence.length === 0) {
      setError(
        'Add at least one location reference and one route-sequence value.'
      );
      setSaving(false);
      return;
    }

    const routeData = {
      routeName: form.routeName,
      description: form.description || undefined,
      locationReferences,
      routeSequence,
      routeMeasurements: {
        totalDistanceKm:
          form.totalDistanceKm === ''
            ? undefined
            : Number(form.totalDistanceKm),
        totalDurationMinutes:
          form.totalDurationMinutes === ''
            ? undefined
            : Number(form.totalDurationMinutes)
      }
    };

    try {
      const response = await createSavedRoute(routeData);

      setSavedRoutes((currentRoutes) => [
        response.data.savedRoute,
        ...currentRoutes
      ]);
      setForm(emptyForm);
      setMessage('Saved route created successfully.');
    } catch (requestError) {
      console.error('Saved route creation failed:', requestError);
      setError(
        requestError.response?.data?.error ||
          'Unable to create saved route.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleView = async (savedRouteId) => {
    setError('');
    setMessage('');
    setLoadingDetail(true);

    try {
      const response = await getSavedRoute(savedRouteId);
      setSelectedRoute(response.data.savedRoute);
    } catch (requestError) {
      console.error('Saved route detail request failed:', requestError);
      setError(
        requestError.response?.data?.error ||
          'Unable to load saved route details.'
      );
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleDelete = async (savedRouteId) => {
    const shouldDelete = window.confirm(
      'Are you sure you want to delete this saved route?'
    );

    if (!shouldDelete) {
      return;
    }

    setError('');
    setMessage('');

    try {
      await deleteSavedRoute(savedRouteId);

      setSavedRoutes((currentRoutes) =>
        currentRoutes.filter(
          (route) => route.savedRouteId !== savedRouteId
        )
      );

      if (selectedRoute?.savedRouteId === savedRouteId) {
        setSelectedRoute(null);
      }

      setMessage('Saved route deleted successfully.');
    } catch (requestError) {
      console.error('Saved route deletion failed:', requestError);
      setError(
        requestError.response?.data?.error ||
          'Unable to delete saved route.'
      );
    }
  };

  if (loading) {
    return <p>Loading saved routes...</p>;
  }

  return (
    <main>
      <h1>Saved Routes</h1>

      {message && <p>{message}</p>}
      {error && <p>{error}</p>}

      <section>
        <h2>Save a route workspace</h2>

        <form onSubmit={handleCreate}>
          <div>
            <label htmlFor="routeName">Route name</label>
            <input
              id="routeName"
              name="routeName"
              type="text"
              value={form.routeName}
              onChange={handleChange}
              required
            />
          </div>

          <div>
            <label htmlFor="description">Description</label>
            <textarea
              id="description"
              name="description"
              value={form.description}
              onChange={handleChange}
            />
          </div>

          <div>
            <label htmlFor="locationReferences">
              Location references
            </label>
            <input
              id="locationReferences"
              name="locationReferences"
              type="text"
              placeholder="location-a, location-b, location-c"
              value={form.locationReferences}
              onChange={handleChange}
              required
            />
          </div>

          <div>
            <label htmlFor="routeSequence">Route sequence</label>
            <input
              id="routeSequence"
              name="routeSequence"
              type="text"
              placeholder="location-a, location-c, location-b"
              value={form.routeSequence}
              onChange={handleChange}
              required
            />
          </div>

          <div>
            <label htmlFor="totalDistanceKm">
              Total distance in kilometres
            </label>
            <input
              id="totalDistanceKm"
              name="totalDistanceKm"
              type="number"
              min="0"
              step="0.01"
              value={form.totalDistanceKm}
              onChange={handleChange}
            />
          </div>

          <div>
            <label htmlFor="totalDurationMinutes">
              Total duration in minutes
            </label>
            <input
              id="totalDurationMinutes"
              name="totalDurationMinutes"
              type="number"
              min="0"
              step="0.01"
              value={form.totalDurationMinutes}
              onChange={handleChange}
            />
          </div>

          <button type="submit" disabled={saving}>
            {saving ? 'Saving...' : 'Save route'}
          </button>
        </form>
      </section>

      <section>
        <h2>My saved routes</h2>

        {savedRoutes.length === 0 ? (
          <p>No saved routes found.</p>
        ) : (
          <ul>
            {savedRoutes.map((route) => (
              <li key={route.savedRouteId}>
                <h3>{route.routeName}</h3>
                <p>{route.description || 'No description provided.'}</p>
                <p>
                  Created:{' '}
                  {new Date(route.createdAt).toLocaleString()}
                </p>

                <button
                  type="button"
                  onClick={() => handleView(route.savedRouteId)}
                  disabled={loadingDetail}
                >
                  {loadingDetail ? 'Loading...' : 'View details'}
                </button>

                <button
                  type="button"
                  onClick={() => handleDelete(route.savedRouteId)}
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {selectedRoute && (
        <section>
          <h2>Route details</h2>

          <p>
            <strong>Name:</strong> {selectedRoute.routeName}
          </p>

          <p>
            <strong>Locations:</strong>{' '}
            {selectedRoute.locationReferences.join(', ')}
          </p>

          <p>
            <strong>Sequence:</strong>{' '}
            {selectedRoute.routeSequence.join(' → ')}
          </p>

          <p>
            <strong>Distance:</strong>{' '}
            {selectedRoute.routeMeasurements.totalDistanceKm ??
              'Not provided'}{' '}
            km
          </p>

          <p>
            <strong>Duration:</strong>{' '}
            {selectedRoute.routeMeasurements.totalDurationMinutes ??
              'Not provided'}{' '}
            minutes
          </p>

          <button
            type="button"
            onClick={() => setSelectedRoute(null)}
          >
            Close details
          </button>
        </section>
      )}
    </main>
  );
}

export default SavedRoutes;