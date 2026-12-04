import { useEffect, useState } from 'react';
import {
  getPreferences,
  getVehicles,
  updatePreferences
} from '../services/api';

const initialForm = {
  defaultVehicleId: '',
  preferredAlgorithm: '',
  showFuel: true,
  showCost: true,
  showEmissions: true
};

function Preferences() {
  const [form, setForm] = useState(initialForm);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const loadPreferences = async () => {
      try {
        const [preferencesResponse, vehiclesResponse] =
          await Promise.all([
            getPreferences(),
            getVehicles()
          ]);

        const preferences =
          preferencesResponse.data.preferences;

        const displayPreferences =
          preferences.displayPreferences || {};

        setVehicles(vehiclesResponse.data.vehicles);

        setForm({
          defaultVehicleId:
            preferences.defaultVehicleId || '',
          preferredAlgorithm:
            preferences.preferredAlgorithm || '',
          showFuel:
            displayPreferences.showFuel !== false,
          showCost:
            displayPreferences.showCost !== false,
          showEmissions:
            displayPreferences.showEmissions !== false
        });
      } catch (requestError) {
        console.error('Preferences request failed:', requestError);
        setError(
          requestError.response?.data?.error ||
            'Unable to load preferences.'
        );
      } finally {
        setLoading(false);
      }
    };

    loadPreferences();
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((currentForm) => ({
      ...currentForm,
      [name]: value
    }));
  };

  const handleDisplayChange = (event) => {
    const { name, checked } = event.target;

    setForm((currentForm) => ({
      ...currentForm,
      [name]: checked
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    setSaving(true);

    try {
      const response = await updatePreferences({
        defaultVehicleId: form.defaultVehicleId || null,
        preferredAlgorithm:
          form.preferredAlgorithm || null,
        displayPreferences: {
          distanceUnit: 'kilometres',
          durationUnit: 'minutes',
          showFuel: form.showFuel,
          showCost: form.showCost,
          showEmissions: form.showEmissions
        }
      });

      const preferences =
        response.data.preferences;

      setForm((currentForm) => ({
        ...currentForm,
        defaultVehicleId:
          preferences.defaultVehicleId || '',
        preferredAlgorithm:
          preferences.preferredAlgorithm || ''
      }));

      setMessage('Preferences updated successfully.');
    } catch (requestError) {
      console.error('Preferences update failed:', requestError);
      setError(
        requestError.response?.data?.error ||
          'Unable to update preferences.'
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <p>Loading preferences...</p>;
  }

  return (
    <main>
      <h1>Preferences</h1>

      {message && <p>{message}</p>}
      {error && <p>{error}</p>}

      <form onSubmit={handleSubmit}>
        <div>
          <label htmlFor="defaultVehicleId">
            Default vehicle
          </label>

          <select
            id="defaultVehicleId"
            name="defaultVehicleId"
            value={form.defaultVehicleId}
            onChange={handleChange}
          >
            <option value="">No default vehicle</option>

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
          <label htmlFor="preferredAlgorithm">
            Preferred optimization algorithm
          </label>

          <select
            id="preferredAlgorithm"
            name="preferredAlgorithm"
            value={form.preferredAlgorithm}
            onChange={handleChange}
          >
            <option value="">No preference</option>
            <option value="nearest_neighbor">
              Nearest Neighbor
            </option>
            <option value="nearest_neighbor_2opt">
              Nearest Neighbor with 2-Opt
            </option>
          </select>
        </div>

        <fieldset>
          <legend>Display preferences</legend>

          <label>
            <input
              type="checkbox"
              name="showFuel"
              checked={form.showFuel}
              onChange={handleDisplayChange}
            />
            Show fuel estimates
          </label>

          <label>
            <input
              type="checkbox"
              name="showCost"
              checked={form.showCost}
              onChange={handleDisplayChange}
            />
            Show cost estimates
          </label>

          <label>
            <input
              type="checkbox"
              name="showEmissions"
              checked={form.showEmissions}
              onChange={handleDisplayChange}
            />
            Show emissions estimates
          </label>
        </fieldset>

        <button type="submit" disabled={saving}>
          {saving ? 'Saving...' : 'Save preferences'}
        </button>
      </form>
    </main>
  );
}

export default Preferences;