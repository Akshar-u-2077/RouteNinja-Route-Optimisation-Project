const db = require('../config/db');

const isUuid = (value) =>
  typeof value === 'string' &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value
  );

const savedRouteColumns = `
  saved_route_id,
  route_name,
  description,
  vehicle_id,
  selected_route_id,
  source_module,
  source_type,
  simulation_id,
  module2_run_id,
  location_references,
  route_sequence,
  route_measurements,
  created_at,
  updated_at
`;

const mapSavedRoute = (route) => ({
  savedRouteId: route.saved_route_id,
  routeName: route.route_name,
  description: route.description,
  vehicleId: route.vehicle_id,
  selectedRouteId: route.selected_route_id,
  sourceModule: route.source_module,
  sourceType: route.source_type,
  simulationId: route.simulation_id,
  module2RunId: route.module2_run_id,
  locationReferences: route.location_references,
  routeSequence: route.route_sequence,
  routeMeasurements: route.route_measurements,
  createdAt: route.created_at,
  updatedAt: route.updated_at
});

const updateSavedRoute = async (req, res) => {
  try {
    const { savedRouteId } = req.params;
    const {
      routeName,
      description,
      vehicleId,
      locationReferences,
      routeSequence,
      routeMeasurements
    } = req.body;

    if (!isUuid(savedRouteId)) {
      return res.status(400).json({
        error: 'A valid saved route ID is required'
      });
    }

    if (
      routeName === undefined &&
      description === undefined &&
      vehicleId === undefined &&
      locationReferences === undefined &&
      routeSequence === undefined &&
      routeMeasurements === undefined
    ) {
      return res.status(400).json({
        error: 'At least one route field is required for update'
      });
    }

    if (routeName !== undefined && (!routeName || !routeName.trim())) {
      return res.status(400).json({
        error: 'Route name cannot be empty'
      });
    }

    if (vehicleId !== undefined && vehicleId !== null && !isUuid(vehicleId)) {
      return res.status(400).json({
        error: 'Vehicle ID must be a valid UUID'
      });
    }

    if (locationReferences !== undefined && !Array.isArray(locationReferences)) {
      return res.status(400).json({
        error: 'Location references must be an array'
      });
    }

    if (routeSequence !== undefined && !Array.isArray(routeSequence)) {
      return res.status(400).json({
        error: 'Route sequence must be an array'
      });
    }

    if (
      routeMeasurements !== undefined &&
      (
        routeMeasurements === null ||
        typeof routeMeasurements !== 'object' ||
        Array.isArray(routeMeasurements)
      )
    ) {
      return res.status(400).json({
        error: 'Route measurements must be an object'
      });
    }

    if (vehicleId) {
      const vehicleResult = await db.query(
        `
        SELECT vehicle_id
        FROM workspace.vehicles
        WHERE vehicle_id = $1
          AND user_id = $2
        `,
        [vehicleId, req.userId]
      );

      if (vehicleResult.rows.length === 0) {
        return res.status(404).json({
          error: 'Vehicle not found for this user'
        });
      }
    }

    const currentResult = await db.query(
      `
      SELECT ${savedRouteColumns}
      FROM workspace.saved_routes
      WHERE saved_route_id = $1
        AND user_id = $2
      `,
      [savedRouteId, req.userId]
    );

    if (currentResult.rows.length === 0) {
      return res.status(404).json({
        error: 'Saved route not found'
      });
    }

    const current = currentResult.rows[0];

    const nextRouteName = routeName !== undefined ? routeName.trim() : current.route_name;
    const nextDescription = description !== undefined ? (description || null) : current.description;
    const nextVehicleId = vehicleId !== undefined ? (vehicleId || null) : current.vehicle_id;
    const nextLocationReferences = locationReferences !== undefined ? JSON.stringify(locationReferences) : current.location_references;
    const nextRouteSequence = routeSequence !== undefined ? JSON.stringify(routeSequence) : current.route_sequence;
    const nextRouteMeasurements = routeMeasurements !== undefined ? JSON.stringify(routeMeasurements) : current.route_measurements;

    const result = await db.query(
      `
      UPDATE workspace.saved_routes
      SET
        route_name = $1,
        description = $2,
        vehicle_id = $3,
        location_references = $4::jsonb,
        route_sequence = $5::jsonb,
        route_measurements = $6::jsonb,
        updated_at = CURRENT_TIMESTAMP
      WHERE saved_route_id = $7
        AND user_id = $8
      RETURNING ${savedRouteColumns}
      `,
      [
        nextRouteName,
        nextDescription,
        nextVehicleId,
        nextLocationReferences,
        nextRouteSequence,
        nextRouteMeasurements,
        savedRouteId,
        req.userId
      ]
    );

    return res.status(200).json({
      message: 'Saved route updated successfully',
      savedRoute: mapSavedRoute(result.rows[0])
    });
  } catch (error) {
    console.error('Update saved route error:', error);

    return res.status(500).json({
      error: 'Unable to update saved route'
    });
  }
};

module.exports = {
  updateSavedRoute
};
