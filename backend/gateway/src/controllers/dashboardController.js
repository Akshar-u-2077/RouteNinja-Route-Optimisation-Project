const db = require('../config/db');

const getDashboard = async (req, res) => {
  try {
    const [
      userResult,
      summaryResult,
      defaultVehicleResult,
      savedRoutesResult,
      historyResult,
      preferencesResult
    ] = await Promise.all([
      db.query(
        `
        SELECT
          u.user_id,
          u.email,
          u.status,
          p.display_name,
          u.created_at
        FROM workspace.users AS u
        LEFT JOIN workspace.user_profiles AS p
          ON p.user_id = u.user_id
        WHERE u.user_id = $1
        `,
        [req.userId]
      ),

      db.query(
        `
        SELECT
          (SELECT COUNT(*)
           FROM workspace.vehicles
           WHERE user_id = $1) AS vehicle_count,

          (SELECT COUNT(*)
           FROM workspace.saved_routes
           WHERE user_id = $1) AS saved_route_count,

          (SELECT COUNT(*)
           FROM workspace.route_history
           WHERE user_id = $1) AS history_count
        `,
        [req.userId]
      ),

      db.query(
        `
        SELECT
          v.vehicle_id,
          v.vehicle_name,
          v.vehicle_type,
          v.registration_number,
          v.capacity_kg,
          v.status
        FROM workspace.user_preferences AS pref
        JOIN workspace.vehicles AS v
          ON v.vehicle_id = pref.default_vehicle_id
         AND v.user_id = pref.user_id
        WHERE pref.user_id = $1
        `,
        [req.userId]
      ),

      db.query(
        `
        SELECT
          saved_route_id,
          route_name,
          description,
          created_at
        FROM workspace.saved_routes
        WHERE user_id = $1
        ORDER BY created_at DESC
        LIMIT 5
        `,
        [req.userId]
      ),

      db.query(
        `
        SELECT
          history_id,
          location_set_reference,
          status,
          created_at
        FROM workspace.route_history
        WHERE user_id = $1
        ORDER BY created_at DESC
        LIMIT 5
        `,
        [req.userId]
      ),

      db.query(
        `
        SELECT
          preferred_algorithm,
          display_preferences
        FROM workspace.user_preferences
        WHERE user_id = $1
        `,
        [req.userId]
      )
    ]);

    if (userResult.rows.length === 0) {
      return res.status(404).json({
        error: 'User not found'
      });
    }

    const user = userResult.rows[0];
    const summary = summaryResult.rows[0];
    const defaultVehicle = defaultVehicleResult.rows[0];
    const preferences = preferencesResult.rows[0];

    return res.status(200).json({
      user: {
        userId: user.user_id,
        email: user.email,
        displayName: user.display_name,
        status: user.status,
        createdAt: user.created_at
      },

      summary: {
        vehicleCount: Number(summary.vehicle_count),
        savedRouteCount: Number(summary.saved_route_count),
        historyCount: Number(summary.history_count)
      },

      defaultVehicle: defaultVehicle
        ? {
            vehicleId: defaultVehicle.vehicle_id,
            vehicleName: defaultVehicle.vehicle_name,
            vehicleType: defaultVehicle.vehicle_type,
            registrationNumber:
              defaultVehicle.registration_number,
            capacityKg: defaultVehicle.capacity_kg,
            status: defaultVehicle.status
          }
        : null,

      savedRoutes: savedRoutesResult.rows.map((route) => ({
        savedRouteId: route.saved_route_id,
        routeName: route.route_name,
        description: route.description,
        createdAt: route.created_at
      })),

      routeHistory: historyResult.rows.map((entry) => ({
        historyId: entry.history_id,
        locationSetReference:
          entry.location_set_reference,
        status: entry.status,
        createdAt: entry.created_at
      })),

      preferences: preferences
        ? {
            preferredAlgorithm:
              preferences.preferred_algorithm,
            displayPreferences:
              preferences.display_preferences
          }
        : {
            preferredAlgorithm: null,
            displayPreferences: {}
          },

      services: {
        geospatial: {
          name: 'Location and Delivery Management',
          status: 'available'
        },
        optimization: {
          name: 'Route Optimization',
          status: 'available'
        },
        intelligence: {
          name: 'Route Intelligence',
          status: 'available'
        }
      }
    });
  } catch (error) {
    console.error('Dashboard error:', error);

    return res.status(500).json({
      error: 'Unable to load dashboard'
    });
  }
};

module.exports = {
  getDashboard
};