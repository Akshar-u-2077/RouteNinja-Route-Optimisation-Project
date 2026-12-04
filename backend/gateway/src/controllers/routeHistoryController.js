const db = require('../config/db');

const isUuid = (value) =>
  typeof value === 'string' &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value
  );

const mapHistory = (history) => ({
  historyId: history.history_id,
  savedRouteId: history.saved_route_id,
  vehicleId: history.vehicle_id,
  locationSetReference: history.location_set_reference,
  module2RunId: history.module2_run_id,
  module3ResultId: history.module3_result_id,
  inputSnapshot: history.input_snapshot,
  optimizationSnapshot: history.optimization_snapshot,
  intelligenceSnapshot: history.intelligence_snapshot,
  status: history.status,
  errorDetails: history.error_details,
  createdAt: history.created_at
});

const historyColumns = `
  history_id,
  saved_route_id,
  vehicle_id,
  location_set_reference,
  module2_run_id,
  module3_result_id,
  input_snapshot,
  optimization_snapshot,
  intelligence_snapshot,
  status,
  error_details,
  created_at
`;

const getRouteHistory = async (req, res) => {
  try {
    const result = await db.query(
      `
      SELECT ${historyColumns}
      FROM workspace.route_history
      WHERE user_id = $1
      ORDER BY created_at DESC
      `,
      [req.userId]
    );

    return res.status(200).json({
      history: result.rows.map(mapHistory)
    });
  } catch (error) {
    console.error('Get route history error:', error);

    return res.status(500).json({
      error: 'Unable to retrieve route history'
    });
  }
};

const getRouteHistoryEntry = async (req, res) => {
  try {
    const { historyId } = req.params;

    if (!isUuid(historyId)) {
      return res.status(400).json({
        error: 'A valid history ID is required'
      });
    }

    const result = await db.query(
      `
      SELECT ${historyColumns}
      FROM workspace.route_history
      WHERE history_id = $1
        AND user_id = $2
      `,
      [historyId, req.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: 'Route history entry not found'
      });
    }

    return res.status(200).json({
      historyEntry: mapHistory(result.rows[0])
    });
  } catch (error) {
    console.error('Get route history entry error:', error);

    return res.status(500).json({
      error: 'Unable to retrieve route history entry'
    });
  }
};

const createRouteHistory = async (req, res) => {
  try {
    const {
      savedRouteId,
      vehicleId,
      locationSetReference,
      module2RunId,
      module3ResultId,
      inputSnapshot,
      optimizationSnapshot,
      intelligenceSnapshot,
      status,
      errorDetails
    } = req.body;

    const historyStatus = status || 'completed';

    if (!['started', 'completed', 'failed'].includes(historyStatus)) {
      return res.status(400).json({
        error: 'Status must be started, completed, or failed'
      });
    }

    const uuidFields = [
      ['savedRouteId', savedRouteId],
      ['vehicleId', vehicleId],
      ['module2RunId', module2RunId],
      ['module3ResultId', module3ResultId]
    ];

    for (const [fieldName, fieldValue] of uuidFields) {
      if (
        fieldValue !== undefined &&
        fieldValue !== null &&
        !isUuid(fieldValue)
      ) {
        return res.status(400).json({
          error: `${fieldName} must be a valid UUID`
        });
      }
    }

    const snapshotFields = [
      ['inputSnapshot', inputSnapshot],
      ['optimizationSnapshot', optimizationSnapshot],
      ['intelligenceSnapshot', intelligenceSnapshot]
    ];

    for (const [fieldName, fieldValue] of snapshotFields) {
      if (
        fieldValue !== undefined &&
        (
          fieldValue === null ||
          typeof fieldValue !== 'object' ||
          Array.isArray(fieldValue)
        )
      ) {
        return res.status(400).json({
          error: `${fieldName} must be an object`
        });
      }
    }

    if (savedRouteId) {
      const savedRouteResult = await db.query(
        `
        SELECT saved_route_id
        FROM workspace.saved_routes
        WHERE saved_route_id = $1
          AND user_id = $2
        `,
        [savedRouteId, req.userId]
      );

      if (savedRouteResult.rows.length === 0) {
        return res.status(404).json({
          error: 'Saved route not found for this user'
        });
      }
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
      INSERT INTO workspace.route_history (
        user_id,
        saved_route_id,
        vehicle_id,
        location_set_reference,
        module2_run_id,
        module3_result_id,
        input_snapshot,
        optimization_snapshot,
        intelligence_snapshot,
        status,
        error_details
      )
      VALUES (
        $1, $2, $3, $4, $5, $6,
        $7::jsonb, $8::jsonb, $9::jsonb, $10, $11
      )
      RETURNING ${historyColumns}
      `,
      [
        req.userId,
        savedRouteId || null,
        vehicleId || null,
        locationSetReference || null,
        module2RunId || null,
        module3ResultId || null,
        JSON.stringify(inputSnapshot || {}),
        JSON.stringify(optimizationSnapshot || {}),
        JSON.stringify(intelligenceSnapshot || {}),
        historyStatus,
        errorDetails || null
      ]
    );

    return res.status(201).json({
      message: 'Route history entry created successfully',
      historyEntry: mapHistory(result.rows[0])
    });
  } catch (error) {
    console.error('Create route history error:', error);

    return res.status(500).json({
      error: 'Unable to create route history entry'
    });
  }
};

module.exports = {
  getRouteHistory,
  getRouteHistoryEntry,
  createRouteHistory
};