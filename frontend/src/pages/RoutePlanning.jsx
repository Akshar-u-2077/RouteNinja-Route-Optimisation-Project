import { useEffect, useState } from 'react';
import {
  getPreferences,
  getSavedRoutes,
  getVehicles
} from '../services/api';

const initialForm = {
  vehicleId: '',
  savedRouteId: '',
  locationSetReference: '',
  startDepotReference: '',
  algorithm: ''
};

function RoutePlanning() {
  const [form, setForm] = useState(initialForm);
  const [vehicles, setVehicles] = useState([]);
  const [savedRoutes, setSavedRoutes] = useState([]);
  const [preferences, setPreferences] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const loadPlanningOptions = async () => {
      try {
        const [
          vehiclesResponse,
          savedRoutesResponse,
          preferencesResponse
        ] = await Promise.all([
          getVehicles(),
          getSavedRoutes(),
          getPreferences()
        ]);

        const loadedVehicles =
          vehiclesResponse.data.vehicles;

        const loadedSavedRoutes =
          savedRoutesResponse.data.savedRoutes;

        const loadedPreferences =
          preferencesResponse.data.preferences;

        setVehicles(loadedVehicles);
        setSavedRoutes(loadedSavedRoutes);
        setPreferences(loadedPreferences);

        setForm({
          vehicleId:
            loadedPreferences.defaultVehicleId ||
            loadedVehicles[0]?.vehicleId ||
            '',
          savedRouteId: '',
          locationSetReference: '',
          startDepotReference: '',
          algorithm:
            loadedPreferences.preferredAlgorithm ||
            ''
        });
      } catch (requestError) {
        console.error(
          'Planning options request failed:',
          requestError
        );

        setError(
          requestError.response?.data?.error ||
            'Unable to load planning options.'
        );
      } finally {
        setLoading(false);
      }
    };

    loadPlanningOptions();
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((currentForm) => ({
      ...currentForm,
      [name]: value
    }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setError('');
    setMessage('');

    if (!form.vehicleId) {
      setError('Select a vehicle before continuing.');
      return;
    }

    if (!form.locationSetReference.trim()) {
      setError('Enter a location-set reference.');
      return;
    }

    if (!form.algorithm) {
      setError('Select an optimization algorithm.');
      return;
    }

    setMessage(
      'Planning inputs are valid and ready for the next module.'
    );
  };

  if (loading) {
    return <p>Loading planning options...</p>;
  }

  return (
    <main>
      <h1>Plan a Route</h1>

      <p>
        This workspace collects Module 4 planning inputs. Route
        calculation will be handled by the optimization service.
      </p>

      {error && <p>{error}</p>}
      {message && <p>{message}</p>}

      <form onSubmit={handleSubmit}>
        <div>
          <label htmlFor="vehicleId">Vehicle</label>

          <select
            id="vehicleId"
            name="vehicleId"
            value={form.vehicleId}
            onChange={handleChange}
            required
          >
            <option value="">Select a vehicle</option>

            {vehicles.map((vehicle) => (
              <option
                key={vehicle.vehicleId}
                value={vehicle.vehicleId}
              >
                {vehicle.vehicleName} ({vehicle.vehicleType})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="savedRouteId">
            Reuse saved route (optional)
          </label>

          <select
            id="savedRouteId"
            name="savedRouteId"
            value={form.savedRouteId}
            onChange={handleChange}
          >
            <option value="">Start a new planning request</option>

            {savedRoutes.map((route) => (
              <option
                key={route.savedRouteId}
                value={route.savedRouteId}
              >
                {route.routeName}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="locationSetReference">
            Location-set reference
          </label>

          <input
            id="locationSetReference"
            name="locationSetReference"
            type="text"
            placeholder="Provided by Module 1"
            value={form.locationSetReference}
            onChange={handleChange}
            required
          />

          <p>
            Enter the reference returned by the location workflow.
            Module 4 does not geocode or validate addresses here.
          </p>
        </div>

        <div>
          <label htmlFor="startDepotReference">
            Start/depot reference (optional)
          </label>

          <input
            id="startDepotReference"
            name="startDepotReference"
            type="text"
            placeholder="Optional depot reference"
            value={form.startDepotReference}
            onChange={handleChange}
          />
        </div>

        <div>
          <label htmlFor="algorithm">
            Optimization algorithm
          </label>

          <select
            id="algorithm"
            name="algorithm"
            value={form.algorithm}
            onChange={handleChange}
            required
          >
            <option value="">Select an algorithm</option>
            <option value="nearest_neighbor">
              Nearest Neighbor
            </option>
            <option value="nearest_neighbor_2opt">
              Nearest Neighbor with 2-Opt
            </option>
          </select>
        </div>

        <button type="submit">
          Review planning inputs
        </button>
      </form>

      {preferences && (
        <section>
          <h2>Loaded preferences</h2>

          <p>
            Preferred algorithm:{' '}
            {preferences.preferredAlgorithm ||
              'No preference selected'}
          </p>

          <p>
            Default vehicle:{' '}
            {preferences.defaultVehicleId ||
              'No default vehicle selected'}
          </p>
        </section>
      )}
    </main>
  );
}

export default RoutePlanning;