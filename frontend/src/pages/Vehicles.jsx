import { useEffect, useState } from 'react';
import {
  createVehicle,
  deleteVehicle,
  getVehicles,
  updateVehicle
} from '../services/api';

const emptyVehicle = {
  vehicleName: '',
  vehicleType: '',
  registrationNumber: '',
  capacityKg: '',
  status: 'active'
};

function Vehicles() {
  const [vehicles, setVehicles] = useState([]);
  const [vehicleForm, setVehicleForm] = useState(emptyVehicle);
  const [editingVehicleId, setEditingVehicleId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const loadVehicles = async () => {
      try {
        const response = await getVehicles();
        setVehicles(response.data.vehicles);
      } catch (requestError) {
        console.error('Vehicle request failed:', requestError);
        setError(
          requestError.response?.data?.error ||
            'Unable to load vehicles.'
        );
      } finally {
        setLoading(false);
      }
    };

    loadVehicles();
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setVehicleForm((currentForm) => ({
      ...currentForm,
      [name]: value
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    setSaving(true);

    const vehicleData = {
      vehicleName: vehicleForm.vehicleName,
      vehicleType: vehicleForm.vehicleType,
      registrationNumber: vehicleForm.registrationNumber || undefined,
      capacityKg:
        vehicleForm.capacityKg === ''
          ? undefined
          : Number(vehicleForm.capacityKg),
      ...(editingVehicleId && {
        status: vehicleForm.status
      })
    };

    try {
      if (editingVehicleId) {
        const response = await updateVehicle(
          editingVehicleId,
          vehicleData
        );

        setVehicles((currentVehicles) =>
          currentVehicles.map((vehicle) =>
            vehicle.vehicleId === editingVehicleId
              ? response.data.vehicle
              : vehicle
          )
        );

        setMessage('Vehicle updated successfully.');
      } else {
        const response = await createVehicle(vehicleData);

        setVehicles((currentVehicles) => [
          response.data.vehicle,
          ...currentVehicles
        ]);

        setMessage('Vehicle created successfully.');
      }

      setVehicleForm(emptyVehicle);
      setEditingVehicleId(null);
    } catch (requestError) {
      console.error('Vehicle save failed:', requestError);
      setError(
        requestError.response?.data?.error ||
          'Unable to save the vehicle.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (vehicle) => {
    setEditingVehicleId(vehicle.vehicleId);
    setVehicleForm({
      vehicleName: vehicle.vehicleName || '',
      vehicleType: vehicle.vehicleType || '',
      registrationNumber: vehicle.registrationNumber || '',
      capacityKg: vehicle.capacityKg || '',
      status: vehicle.status || 'active'
    });
    setMessage('');
    setError('');
  };

  const handleCancelEdit = () => {
    setEditingVehicleId(null);
    setVehicleForm(emptyVehicle);
    setError('');
    setMessage('');
  };

  const handleDelete = async (vehicleId) => {
    const shouldDelete = window.confirm(
      'Are you sure you want to delete this vehicle?'
    );

    if (!shouldDelete) {
      return;
    }

    setError('');
    setMessage('');

    try {
      await deleteVehicle(vehicleId);

      setVehicles((currentVehicles) =>
        currentVehicles.filter(
          (vehicle) => vehicle.vehicleId !== vehicleId
        )
      );

      if (editingVehicleId === vehicleId) {
        handleCancelEdit();
      }

      setMessage('Vehicle deleted successfully.');
    } catch (requestError) {
      console.error('Vehicle deletion failed:', requestError);
      setError(
        requestError.response?.data?.error ||
          'Unable to delete the vehicle.'
      );
    }
  };

  if (loading) {
    return <p>Loading vehicles...</p>;
  }

  return (
    <main>
      <h1>My Vehicles</h1>

      {message && <p>{message}</p>}
      {error && <p>{error}</p>}

      <section>
        <h2>
          {editingVehicleId ? 'Edit vehicle' : 'Add vehicle'}
        </h2>

        <form onSubmit={handleSubmit}>
          <div>
            <label htmlFor="vehicleName">Vehicle name</label>
            <input
              id="vehicleName"
              name="vehicleName"
              type="text"
              value={vehicleForm.vehicleName}
              onChange={handleChange}
              required
            />
          </div>

          <div>
            <label htmlFor="vehicleType">Vehicle type</label>
            <input
              id="vehicleType"
              name="vehicleType"
              type="text"
              placeholder="van, truck, bike"
              value={vehicleForm.vehicleType}
              onChange={handleChange}
              required
            />
          </div>

          <div>
            <label htmlFor="registrationNumber">
              Registration number
            </label>
            <input
              id="registrationNumber"
              name="registrationNumber"
              type="text"
              value={vehicleForm.registrationNumber}
              onChange={handleChange}
            />
          </div>

          <div>
            <label htmlFor="capacityKg">Capacity in kilograms</label>
            <input
              id="capacityKg"
              name="capacityKg"
              type="number"
              min="0"
              step="0.01"
              value={vehicleForm.capacityKg}
              onChange={handleChange}
            />
          </div>

          {editingVehicleId && (
            <div>
              <label htmlFor="status">Status</label>
              <select
                id="status"
                name="status"
                value={vehicleForm.status}
                onChange={handleChange}
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          )}

          <button type="submit" disabled={saving}>
            {saving
              ? 'Saving...'
              : editingVehicleId
                ? 'Update vehicle'
                : 'Add vehicle'}
          </button>

          {editingVehicleId && (
            <button type="button" onClick={handleCancelEdit}>
              Cancel
            </button>
          )}
        </form>
      </section>

      <section>
        <h2>Saved vehicles</h2>

        {vehicles.length === 0 ? (
          <p>No vehicles found.</p>
        ) : (
          <ul>
            {vehicles.map((vehicle) => (
              <li key={vehicle.vehicleId}>
                <h3>{vehicle.vehicleName}</h3>
                <p>Type: {vehicle.vehicleType}</p>
                <p>
                  Registration:{' '}
                  {vehicle.registrationNumber || 'Not provided'}
                </p>
                <p>
                  Capacity:{' '}
                  {vehicle.capacityKg ?? 'Not provided'} kg
                </p>
                <p>Status: {vehicle.status}</p>

                <button
                  type="button"
                  onClick={() => handleEdit(vehicle)}
                >
                  Edit
                </button>

                <button
                  type="button"
                  onClick={() => handleDelete(vehicle.vehicleId)}
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}

export default Vehicles;