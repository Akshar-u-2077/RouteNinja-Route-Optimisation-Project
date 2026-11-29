const db = require('../config/db');

const getVehicles = async (req, res) => {
  try {
    const result = await db.query(
      `
      SELECT
        vehicle_id,
        vehicle_name,
        vehicle_type,
        registration_number,
        capacity_kg,
        status,
        created_at,
        updated_at
      FROM workspace.vehicles
      WHERE user_id = $1
      ORDER BY created_at DESC
      `,
      [req.userId]
    );

    return res.status(200).json({
      vehicles: result.rows.map((vehicle) => ({
        vehicleId: vehicle.vehicle_id,
        vehicleName: vehicle.vehicle_name,
        vehicleType: vehicle.vehicle_type,
        registrationNumber: vehicle.registration_number,
        capacityKg: vehicle.capacity_kg,
        status: vehicle.status,
        createdAt: vehicle.created_at,
        updatedAt: vehicle.updated_at
      }))
    });
  } catch (error) {
    console.error('Get vehicles error:', error);

    return res.status(500).json({
      error: 'Unable to retrieve vehicles'
    });
  }
};

const createVehicle = async (req, res) => {
  try {
    const {
      vehicleName,
      vehicleType,
      registrationNumber,
      capacityKg
    } = req.body;

    if (!vehicleName || !vehicleType) {
      return res.status(400).json({
        error: 'Vehicle name and vehicle type are required'
      });
    }

    if (
      capacityKg !== undefined &&
      capacityKg !== null &&
      (Number.isNaN(Number(capacityKg)) || Number(capacityKg) < 0)
    ) {
      return res.status(400).json({
        error: 'Capacity must be a non-negative number'
      });
    }

    const result = await db.query(
      `
      INSERT INTO workspace.vehicles (
        user_id,
        vehicle_name,
        vehicle_type,
        registration_number,
        capacity_kg
      )
      VALUES ($1, $2, $3, $4, $5)
      RETURNING
        vehicle_id,
        vehicle_name,
        vehicle_type,
        registration_number,
        capacity_kg,
        status,
        created_at,
        updated_at
      `,
      [
        req.userId,
        vehicleName,
        vehicleType,
        registrationNumber || null,
        capacityKg ?? null
      ]
    );

    const vehicle = result.rows[0];

    return res.status(201).json({
      message: 'Vehicle created successfully',
      vehicle: {
        vehicleId: vehicle.vehicle_id,
        vehicleName: vehicle.vehicle_name,
        vehicleType: vehicle.vehicle_type,
        registrationNumber: vehicle.registration_number,
        capacityKg: vehicle.capacity_kg,
        status: vehicle.status,
        createdAt: vehicle.created_at,
        updatedAt: vehicle.updated_at
      }
    });
  } catch (error) {
    console.error('Create vehicle error:', error);

    return res.status(500).json({
      error: 'Unable to create vehicle'
    });
  }
};

const updateVehicle = async (req, res) => {
  try {
    const { vehicleId } = req.params;
    const {
      vehicleName,
      vehicleType,
      registrationNumber,
      capacityKg,
      status
    } = req.body;

    if (
      vehicleName === undefined &&
      vehicleType === undefined &&
      registrationNumber === undefined &&
      capacityKg === undefined &&
      status === undefined
    ) {
      return res.status(400).json({
        error: 'At least one vehicle field is required'
      });
    }

    if (
      capacityKg !== undefined &&
      capacityKg !== null &&
      (Number.isNaN(Number(capacityKg)) || Number(capacityKg) < 0)
    ) {
      return res.status(400).json({
        error: 'Capacity must be a non-negative number'
      });
    }

    if (status !== undefined && !['active', 'inactive'].includes(status)) {
      return res.status(400).json({
        error: 'Status must be active or inactive'
      });
    }

    const result = await db.query(
      `
      UPDATE workspace.vehicles
      SET
        vehicle_name = COALESCE($1, vehicle_name),
        vehicle_type = COALESCE($2, vehicle_type),
        registration_number = COALESCE($3, registration_number),
        capacity_kg = COALESCE($4, capacity_kg),
        status = COALESCE($5, status),
        updated_at = CURRENT_TIMESTAMP
      WHERE vehicle_id = $6
        AND user_id = $7
      RETURNING
        vehicle_id,
        vehicle_name,
        vehicle_type,
        registration_number,
        capacity_kg,
        status,
        created_at,
        updated_at
      `,
      [
        vehicleName,
        vehicleType,
        registrationNumber,
        capacityKg,
        status,
        vehicleId,
        req.userId
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: 'Vehicle not found'
      });
    }

    const vehicle = result.rows[0];

    return res.status(200).json({
      message: 'Vehicle updated successfully',
      vehicle: {
        vehicleId: vehicle.vehicle_id,
        vehicleName: vehicle.vehicle_name,
        vehicleType: vehicle.vehicle_type,
        registrationNumber: vehicle.registration_number,
        capacityKg: vehicle.capacity_kg,
        status: vehicle.status,
        createdAt: vehicle.created_at,
        updatedAt: vehicle.updated_at
      }
    });
  } catch (error) {
    console.error('Update vehicle error:', error);

    return res.status(500).json({
      error: 'Unable to update vehicle'
    });
  }
};

const deleteVehicle = async (req, res) => {
  try {
    const { vehicleId } = req.params;

    const result = await db.query(
      `
      DELETE FROM workspace.vehicles
      WHERE vehicle_id = $1
        AND user_id = $2
      RETURNING vehicle_id
      `,
      [vehicleId, req.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: 'Vehicle not found'
      });
    }

    return res.status(200).json({
      message: 'Vehicle deleted successfully'
    });
  } catch (error) {
    console.error('Delete vehicle error:', error);

    return res.status(500).json({
      error: 'Unable to delete vehicle'
    });
  }
};

module.exports = {
  getVehicles,
  createVehicle,
  updateVehicle,
  deleteVehicle
};