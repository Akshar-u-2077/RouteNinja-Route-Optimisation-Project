const db = require('../config/db');
const intelligenceClient = require('../clients/intelligenceClient');
const { savedRouteColumns, mapSavedRoute } = require('./savedRouteController');

const isUuid = (value) =>
  typeof value === 'string' &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value
  );

const handleRouteSelection = async (req, res) => {
  try {
    const {
      selectedRouteId,
      sourceModule,
      sourceType,
      simulationId,
      saveRequested
    } = req.body;

    if (!isUuid(selectedRouteId)) {
      return res.status(400).json({
        error: 'A valid selected route ID is required'
      });
    }

    if (sourceModule !== 'intelligence') {
      return res.status(400).json({
        error: 'Source module must be intelligence'
      });
    }

    if (!['alternative', 'simulation'].includes(sourceType)) {
      return res.status(400).json({
        error: 'Source type must be alternative or simulation'
      });
    }

    if (sourceType === 'simulation' && !isUuid(simulationId)) {
      return res.status(400).json({
        error: 'Simulation ID must be a valid UUID when source type is simulation'
      });
    }

    const shouldSave = saveRequested === true;

    if (!shouldSave) {
      return res.status(200).json({
        success: true,
        message: 'Route selection received',
        data: {
          selectedRouteId,
          saved: false,
          savedRouteId: null
        }
      });
    }

    let routeDetails;
    try {
      routeDetails = await intelligenceClient.getCompleteSelectedRoute(
        req.userId,
        selectedRouteId
      );
    } catch (serviceError) {
      console.error('Failed to retrieve complete route from Intelligence service:', serviceError.message);
      return res.status(502).json({
        error: 'Unable to retrieve complete route details from Intelligence service'
      });
    }

    const routeName = routeDetails.routeName || 'Selected Intelligence Route';
    const description = routeDetails.description || `Imported from Module 3 (${sourceType})`;
    const optimizationRunId = routeDetails.optimizationRunId || routeDetails.optimization_run_id || null;
    const locationReferences = routeDetails.locationReferences || routeDetails.location_references || [];
    const routeSequence = routeDetails.route || routeDetails.routeSequence || [];
    const routeMeasurements = routeDetails.metrics || routeDetails.routeMeasurements || {};

    const insertResult = await db.query(
      `
      INSERT INTO workspace.saved_routes (
        user_id,
        route_name,
        description,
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
        $1, $2, $3, $4, $5, $6, $7, $8,
        $9::jsonb, $10::jsonb, $11::jsonb
      )
      RETURNING ${savedRouteColumns}
      `,
      [
        req.userId,
        routeName,
        description,
        selectedRouteId,
        sourceModule,
        sourceType,
        simulationId || null,
        optimizationRunId,
        JSON.stringify(locationReferences),
        JSON.stringify(routeSequence),
        JSON.stringify(routeMeasurements)
      ]
    );

    const savedRouteRecord = insertResult.rows[0];

    return res.status(201).json({
      success: true,
      message: 'Route selected and saved successfully',
      data: {
        selectedRouteId,
        saved: true,
        savedRouteId: savedRouteRecord.saved_route_id
      },
      savedRoute: mapSavedRoute(savedRouteRecord)
    });
  } catch (error) {
    console.error('Handle route selection error:', error);
    return res.status(500).json({
      error: 'Unable to process route selection'
    });
  }
};

module.exports = {
  handleRouteSelection
};
