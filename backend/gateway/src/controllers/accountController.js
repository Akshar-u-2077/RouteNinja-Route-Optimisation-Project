const db = require('../config/db');
const bcrypt = require('bcryptjs');

const getProfile = async (req, res) => {
  try {
    const result = await db.query(
      `
      SELECT
        u.user_id,
        u.email,
        u.status,
        u.created_at,
        p.display_name,
        p.contact_number
      FROM workspace.users AS u
      LEFT JOIN workspace.user_profiles AS p
        ON p.user_id = u.user_id
      WHERE u.user_id = $1
      `,
      [req.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: 'User profile not found'
      });
    }

    const profile = result.rows[0];

    return res.status(200).json({
      user: {
        userId: profile.user_id,
        email: profile.email,
        status: profile.status,
        displayName: profile.display_name,
        contactNumber: profile.contact_number,
        createdAt: profile.created_at
      }
    });
  } catch (error) {
    console.error('Get profile error:', error);

    return res.status(500).json({
      error: 'Unable to retrieve profile'
    });
  }
};

const updateProfile = async (req, res) => {
  try {
    const { displayName, contactNumber } = req.body;

    if (displayName === undefined && contactNumber === undefined) {
      return res.status(400).json({
        error: 'At least one profile field is required'
      });
    }

    const result = await db.query(
      `
      UPDATE workspace.user_profiles
      SET
        display_name = COALESCE($1, display_name),
        contact_number = COALESCE($2, contact_number),
        updated_at = CURRENT_TIMESTAMP
      WHERE user_id = $3
      RETURNING profile_id, user_id, display_name, contact_number, updated_at
      `,
      [displayName, contactNumber, req.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: 'User profile not found'
      });
    }

    const profile = result.rows[0];

    return res.status(200).json({
      message: 'Profile updated successfully',
      profile: {
        profileId: profile.profile_id,
        userId: profile.user_id,
        displayName: profile.display_name,
        contactNumber: profile.contact_number,
        updatedAt: profile.updated_at
      }
    });
  } catch (error) {
    console.error('Update profile error:', error);

    return res.status(500).json({
      error: 'Unable to update profile'
    });
  }
};

const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        error: 'Current password and new password are required'
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        error: 'New password must be at least 8 characters long'
      });
    }

    const userResult = await db.query(
      `
      SELECT
        user_id,
        password_hash
      FROM workspace.users
      WHERE user_id = $1
      `,
      [req.userId]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({
        error: 'User not found'
      });
    }

    const user = userResult.rows[0];

    const isPasswordValid = await bcrypt.compare(
      currentPassword,
      user.password_hash
    );

    if (!isPasswordValid) {
      return res.status(401).json({
        error: 'Invalid current password'
      });
    }

    const hashedNewPassword = await bcrypt.hash(newPassword, 10);

    await db.query(
      `
      UPDATE workspace.users
      SET
        password_hash = $1,
        updated_at = CURRENT_TIMESTAMP
      WHERE user_id = $2
      `,
      [hashedNewPassword, req.userId]
    );

    return res.status(200).json({
      message: 'Password changed successfully'
    });
  } catch (error) {
    console.error('Change password error:', error);

    return res.status(500).json({
      error: 'Unable to change password'
    });
  }
};

module.exports = {
  getProfile,
  updateProfile,
  changePassword
};


