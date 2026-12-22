import db from '../database/connection.js';

export async function createRoute(userId, routeData) {
  const { name, algorithm, location_ids, total_distance_km, total_duration_min } = routeData;
  const [route] = await db('workspace.routes')
    .insert({ user_id: userId, name, algorithm, location_ids, total_distance_km, total_duration_min })
    .returning('*');
  return route;
}

export async function getRoutes(userId) {
  const routes = await db('workspace.routes').where({ user_id: userId });
  return routes;
}

export async function getRouteById(userId, routeId) {
  const route = await db('workspace.routes')
    .where({ id: routeId, user_id: userId })
    .first();
  return route;
}

export async function updateRoute(userId, routeId, updateData) {
  const [updated] = await db('workspace.routes')
    .where({ id: routeId, user_id: userId })
    .update(updateData)
    .returning('*');
  return updated || null;
}

export async function deleteRoute(userId, routeId) {
  const [deleted] = await db('workspace.routes')
    .where({ id: routeId, user_id: userId })
    .del()
    .returning('*');
  return deleted || null;
}