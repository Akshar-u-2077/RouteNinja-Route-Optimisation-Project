const db = require('../config/db');

const isUuid = (value) =>
  typeof value === 'string' &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value
  );

const mapVehicle = (vehicle) => ({
  vehicleId: vehicle.vehicle_id,
  vehicleName: vehicle.vehicle_name,
  vehicleType: vehicle.vehicle_type,
  registrationNumber: vehicle.registration_number,
  capacityKg: vehicle.capacity_kg,
  status: vehicle.status,
  createdAt: vehicle.created_at,
  updatedAt: vehicle.updated_at
});

const vehicleColumns = `
  vehicle_id,
  vehicle_name,
  vehicle_type,
  registration_number,
  capacity_kg,
  status,
  created_at,
  updated_at
`;

const getVehicleById = async (req, res) => {
  try {
    const { vehicleId } = req.params;

    if (!isUuid(vehicleId)) {
      return res.status(400).json({
        error: 'A valid vehicle ID is required'
      });
    }

    const result = await db.query(
      `
      SELECT ${vehicleColumns}
      FROM workspace.vehicles
      WHERE vehicle_id = $1
        AND user_id = $2
      `,
      [vehicleId, req.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: 'Vehicle not found'
      });
    }

    return res.status(200).json({
      vehicle: mapVehicle(result.rows[0])
    });
  } catch (error) {
    console.error('Get vehicle by ID error:', error);

    return res.status(500).json({
      error: 'Unable to retrieve vehicle'
    });
  }
};

module.exports = {
  getVehicleById
};
