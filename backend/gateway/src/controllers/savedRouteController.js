const db = require('../config/db');

const isUuid = (value) =>
  typeof value === 'string' &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value
  );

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

const getSavedRoutes = async (req, res) => {
  try {
    const result = await db.query(
      `
      SELECT ${savedRouteColumns}
      FROM workspace.saved_routes
      WHERE user_id = $1
      ORDER BY created_at DESC
      `,
      [req.userId]
    );

    return res.status(200).json({
      savedRoutes: result.rows.map(mapSavedRoute)
    });
  } catch (error) {
    console.error('Get saved routes error:', error);

    return res.status(500).json({
      error: 'Unable to retrieve saved routes'
    });
  }
};

const getSavedRoute = async (req, res) => {
  try {
    const { savedRouteId } = req.params;

    if (!isUuid(savedRouteId)) {
      return res.status(400).json({
        error: 'A valid saved route ID is required'
      });
    }

    const result = await db.query(
      `
      SELECT ${savedRouteColumns}
      FROM workspace.saved_routes
      WHERE saved_route_id = $1
        AND user_id = $2
      `,
      [savedRouteId, req.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: 'Saved route not found'
      });
    }

    return res.status(200).json({
      savedRoute: mapSavedRoute(result.rows[0])
    });
  } catch (error) {
    console.error('Get saved route error:', error);

    return res.status(500).json({
      error: 'Unable to retrieve saved route'
    });
  }
};

const createSavedRoute = async (req, res) => {
  try {
    const {
      routeName,
      description,
      vehicleId,
      selectedRouteId,
      sourceModule,
      sourceType,
      simulationId,
      module2RunId,
      locationReferences,
      routeSequence,
      routeMeasurements
    } = req.body;

    if (!routeName || !routeName.trim()) {
      return res.status(400).json({
        error: 'Route name is required'
      });
    }

    if (vehicleId !== undefined && vehicleId !== null && !isUuid(vehicleId)) {
      return res.status(400).json({
        error: 'Vehicle ID must be a valid UUID'
      });
    }

    if (
      selectedRouteId !== undefined &&
      selectedRouteId !== null &&
      !isUuid(selectedRouteId)
    ) {
      return res.status(400).json({
        error: 'Selected route ID must be a valid UUID'
      });
    }

    if (
      simulationId !== undefined &&
      simulationId !== null &&
      !isUuid(simulationId)
    ) {
      return res.status(400).json({
        error: 'Simulation ID must be a valid UUID'
      });
    }

    if (
      module2RunId !== undefined &&
      module2RunId !== null &&
      !isUuid(module2RunId)
    ) {
      return res.status(400).json({
        error: 'Module 2 run ID must be a valid UUID'
      });
    }

    if (
      sourceType !== undefined &&
      sourceType !== null &&
      !['alternative', 'simulation'].includes(sourceType)
    ) {
      return res.status(400).json({
        error: 'Source type must be alternative or simulation'
      });
    }

    if (
      sourceModule !== undefined &&
      sourceModule !== null &&
      sourceModule !== 'intelligence'
    ) {
      return res.status(400).json({
        error: 'Source module must be intelligence'
      });
    }

    if (
      locationReferences !== undefined &&
      !Array.isArray(locationReferences)
    ) {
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

    const result = await db.query(
      `
      INSERT INTO workspace.saved_routes (
        user_id,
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
        route_measurements
      )
      VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9,
        $10::jsonb, $11::jsonb, $12::jsonb
      )
      RETURNING ${savedRouteColumns}
      `,
      [
        req.userId,
        routeName.trim(),
        description || null,
        vehicleId || null,
        selectedRouteId || null,
        sourceModule || null,
        sourceType || null,
        simulationId || null,
        module2RunId || null,
        JSON.stringify(locationReferences || []),
        JSON.stringify(routeSequence || []),
        JSON.stringify(routeMeasurements || {})
      ]
    );

    return res.status(201).json({
      message: 'Saved route created successfully',
      savedRoute: mapSavedRoute(result.rows[0])
    });
  } catch (error) {
    console.error('Create saved route error:', error);

    return res.status(500).json({
      error: 'Unable to create saved route'
    });
  }
};

const deleteSavedRoute = async (req, res) => {
  try {
    const { savedRouteId } = req.params;

    if (!isUuid(savedRouteId)) {
      return res.status(400).json({
        error: 'A valid saved route ID is required'
      });
    }

    const result = await db.query(
      `
      DELETE FROM workspace.saved_routes
      WHERE saved_route_id = $1
        AND user_id = $2
      RETURNING saved_route_id
      `,
      [savedRouteId, req.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: 'Saved route not found'
      });
    }

    return res.status(200).json({
      message: 'Saved route deleted successfully'
    });
  } catch (error) {
    console.error('Delete saved route error:', error);

    return res.status(500).json({
      error: 'Unable to delete saved route'
    });
  }
};

module.exports = {
  getSavedRoutes,
  getSavedRoute,
  createSavedRoute,
  deleteSavedRoute
};