const db = require('../config/db');

const getDashboard = async (req, res) => {
  try {
    const result = await db.query(
      `
      SELECT
        u.user_id,
        u.email,
        u.status,
        p.display_name
      FROM workspace.users AS u
      LEFT JOIN workspace.user_profiles AS p
        ON p.user_id = u.user_id
      WHERE u.user_id = $1
      `,
      [req.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: 'User not found'
      });
    }

    const user = result.rows[0];

    return res.status(200).json({
      user: {
        userId: user.user_id,
        email: user.email,
        displayName: user.display_name,
        status: user.status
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