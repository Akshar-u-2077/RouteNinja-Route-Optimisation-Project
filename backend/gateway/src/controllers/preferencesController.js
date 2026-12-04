const db = require('../config/db');

const isUuid = (value) =>
  typeof value === 'string' &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value
  );

const mapPreferences = (preferences) => ({
  preferenceId: preferences.preference_id,
  defaultVehicleId: preferences.default_vehicle_id,
  preferredAlgorithm: preferences.preferred_algorithm,
  displayPreferences: preferences.display_preferences,
  createdAt: preferences.created_at,
  updatedAt: preferences.updated_at
});

const getPreferences = async (req, res) => {
  try {
    const result = await db.query(
      `
      SELECT
        preference_id,
        default_vehicle_id,
        preferred_algorithm,
        display_preferences,
        created_at,
        updated_at
      FROM workspace.user_preferences
      WHERE user_id = $1
      `,
      [req.userId]
    );

    if (result.rows.length === 0) {
      return res.status(200).json({
        preferences: {
          defaultVehicleId: null,
          preferredAlgorithm: null,
          displayPreferences: {}
        }
      });
    }

    return res.status(200).json({
      preferences: mapPreferences(result.rows[0])
    });
  } catch (error) {
    console.error('Get preferences error:', error);

    return res.status(500).json({
      error: 'Unable to retrieve preferences'
    });
  }
};

const updatePreferences = async (req, res) => {
  try {
    const {
      defaultVehicleId,
      preferredAlgorithm,
      displayPreferences
    } = req.body;

    const hasDefaultVehicleId = Object.prototype.hasOwnProperty.call(
      req.body,
      'defaultVehicleId'
    );

    const hasPreferredAlgorithm = Object.prototype.hasOwnProperty.call(
      req.body,
      'preferredAlgorithm'
    );

    const hasDisplayPreferences = Object.prototype.hasOwnProperty.call(
      req.body,
      'displayPreferences'
    );

    if (
      !hasDefaultVehicleId &&
      !hasPreferredAlgorithm &&
      !hasDisplayPreferences
    ) {
      return res.status(400).json({
        error: 'At least one preference field is required'
      });
    }

    if (
      defaultVehicleId !== null &&
      defaultVehicleId !== undefined &&
      !isUuid(defaultVehicleId)
    ) {
      return res.status(400).json({
        error: 'Default vehicle ID must be a valid UUID or null'
      });
    }

    if (
      preferredAlgorithm !== null &&
      preferredAlgorithm !== undefined &&
      (typeof preferredAlgorithm !== 'string' ||
        !preferredAlgorithm.trim())
    ) {
      return res.status(400).json({
        error: 'Preferred algorithm must be a non-empty string or null'
      });
    }

    if (
      displayPreferences !== null &&
      displayPreferences !== undefined &&
      (
        typeof displayPreferences !== 'object' ||
        Array.isArray(displayPreferences)
      )
    ) {
      return res.status(400).json({
        error: 'Display preferences must be an object or null'
      });
    }

    if (defaultVehicleId) {
      const vehicleResult = await db.query(
        `
        SELECT vehicle_id
        FROM workspace.vehicles
        WHERE vehicle_id = $1
          AND user_id = $2
        `,
        [defaultVehicleId, req.userId]
      );

      if (vehicleResult.rows.length === 0) {
        return res.status(404).json({
          error: 'Default vehicle not found for this user'
        });
      }
    }

    const currentResult = await db.query(
      `
      SELECT
        default_vehicle_id,
        preferred_algorithm,
        display_preferences
      FROM workspace.user_preferences
      WHERE user_id = $1
      `,
      [req.userId]
    );

    const current = currentResult.rows[0];

    const nextDefaultVehicleId = hasDefaultVehicleId
      ? defaultVehicleId
      : current?.default_vehicle_id || null;

    const nextPreferredAlgorithm = hasPreferredAlgorithm
      ? preferredAlgorithm
      : current?.preferred_algorithm || null;

    const nextDisplayPreferences = hasDisplayPreferences
      ? displayPreferences || {}
      : current?.display_preferences || {};

    const result = await db.query(
      `
      INSERT INTO workspace.user_preferences (
        user_id,
        default_vehicle_id,
        preferred_algorithm,
        display_preferences
      )
      VALUES ($1, $2, $3, $4::jsonb)
      ON CONFLICT (user_id)
      DO UPDATE SET
        default_vehicle_id = EXCLUDED.default_vehicle_id,
        preferred_algorithm = EXCLUDED.preferred_algorithm,
        display_preferences = EXCLUDED.display_preferences,
        updated_at = CURRENT_TIMESTAMP
      RETURNING
        preference_id,
        default_vehicle_id,
        preferred_algorithm,
        display_preferences,
        created_at,
        updated_at
      `,
      [
        req.userId,
        nextDefaultVehicleId,
        nextPreferredAlgorithm
          ? nextPreferredAlgorithm.trim()
          : null,
        JSON.stringify(nextDisplayPreferences)
      ]
    );

    return res.status(200).json({
      message: 'Preferences updated successfully',
      preferences: mapPreferences(result.rows[0])
    });
  } catch (error) {
    console.error('Update preferences error:', error);

    return res.status(500).json({
      error: 'Unable to update preferences'
    });
  }
};

module.exports = {
  getPreferences,
  updatePreferences
};