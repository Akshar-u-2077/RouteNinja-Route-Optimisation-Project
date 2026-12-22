import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import db from '../database/connection.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

router.get('/profile', authenticateToken, async (req, res) => {
  try {
    const user = await db('workspace.users')
      .select('id', 'name', 'email', 'created_at')
      .where({ id: req.user.userId })
      .first();
    if (!user) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'User not found' } });
    }
    const profile = await db('workspace.profiles').where({ user_id: req.user.userId }).first();
    return res.json({
      user: {
        ...user,
        phone: profile?.phone || '',
        address: profile?.address || '',
      },
    });
  } catch (error) {
    return res.status(500).json({ error: { code: 'PROFILE_ERROR', message: 'Failed to load profile' } });
  }
});

router.put('/profile', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { name, phone = null, address = null } = req.body;

    if (name !== undefined && String(name).trim()) {
      await db('workspace.users')
        .where({ id: userId })
        .update({ name: String(name).trim(), updated_at: db.fn.now() });
    }

    const existing = await db('workspace.profiles').where({ user_id: userId }).first();
    if (existing) {
      await db('workspace.profiles')
        .where({ user_id: userId })
        .update({ phone, address, updated_at: db.fn.now() });
    } else {
      await db('workspace.profiles').insert({
        id: uuidv4(),
        user_id: userId,
        phone,
        address,
      });
    }

    const user = await db('workspace.users')
      .select('id', 'name', 'email', 'created_at')
      .where({ id: userId })
      .first();
    const profile = await db('workspace.profiles').where({ user_id: userId }).first();

    return res.json({
      user: {
        ...user,
        phone: profile?.phone || '',
        address: profile?.address || '',
      },
    });
  } catch (error) {
    return res.status(500).json({ error: { code: 'PROFILE_UPDATE_ERROR', message: 'Failed to update profile' } });
  }
});

export default router;
