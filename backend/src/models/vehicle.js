import db from '../database/connection.js';

export async function createVehicle(userId, vehicleData) {
  const { name, fuelEfficiencyKmL, fuelPriceINRL } = vehicleData;
  const [vehicle] = await db('workspace.vehicles')
    .insert({ user_id: userId, name, fuel_efficiency_km_per_l: fuelEfficiencyKmL || 15, fuel_price_inr_per_l: fuelPriceINRL || 100 })
    .returning('*');
  return vehicle;
}

export async function getVehicles(userId) {
  const vehicles = await db('workspace.vehicles').where({ user_id: userId });
  return vehicles;
}

export async function getVehicleById(userId, vehicleId) {
  const vehicle = await db('workspace.vehicles')
    .where({ id: vehicleId, user_id: userId })
    .first();
  return vehicle;
}

export async function updateVehicle(userId, vehicleId, updateData) {
  const [updated] = await db('workspace.vehicles')
    .where({ id: vehicleId, user_id: userId })
    .update(updateData)
    .returning('*');
  return updated || null;
}

export async function deleteVehicle(userId, vehicleId) {
  const [deleted] = await db('workspace.vehicles')
    .where({ id: vehicleId, user_id: userId })
    .del()
    .returning('*');
  return deleted || null;
}