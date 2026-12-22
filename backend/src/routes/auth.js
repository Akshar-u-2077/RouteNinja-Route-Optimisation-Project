import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';

import { authenticateToken } from '../middleware/auth.js';
import db from '../database/connection.js';
import { createUser, getUserByEmail, getUserById } from '../models/user.js';

const router = express.Router();

const JWT_SECRET = () => process.env.JWT_SECRET || 'routeninja-dev-secret-change-in-prod';

router.post('/register', async (req, res) => {
  try {
    const name = (req.body.name || '').trim();
    const email = (req.body.email || '').trim().toLowerCase();
    const password = req.body.password || '';

    if (!name || !email || !password) {
      return res.status(400).json({
        error: { code: 'VALIDATION_ERROR', message: 'Name, email, and password are required' },
      });
    }
    if (!email.includes('@')) {
      return res.status(400).json({
        error: { code: 'VALIDATION_ERROR', message: 'Please enter a valid email address' },
      });
    }
    if (password.length < 6) {
      return res.status(400).json({
        error: { code: 'VALIDATION_ERROR', message: 'Password must be at least 6 characters' },
      });
    }

    const existingUser = await getUserByEmail(email);
    if (existingUser) {
      return res.status(409).json({
        error: { code: 'USER_EXISTS', message: 'An account with this email already exists' },
      });
    }

    const password_hash = await bcrypt.hash(password, 10);
    const userId = uuidv4();
    const user = await createUser({
      id: userId,
      name,
      email,
      password_hash,
    });

    // Create default profile & preferences row safely
    await db('workspace.profiles').insert({ id: uuidv4(), user_id: user.id }).catch(() => {});
    await db('workspace.user_preferences')
      .insert({ id: uuidv4(), user_id: user.id, default_algorithm: 'nearest_neighbor_2opt', map_settings: {} })
      .onConflict('user_id')
      .ignore()
      .catch(() => {});

    const token = jwt.sign(
      { userId: user.id, email: user.email },
      JWT_SECRET(),
      { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
    );

    return res.status(201).json({
      user: { id: user.id, name: user.name, email: user.email, created_at: user.created_at },
      token,
    });
  } catch (error) {
    console.error('Register error:', error);
    return res.status(500).json({
      error: { code: 'INTERNAL_ERROR', message: 'Registration failed' },
    });
  }
});

router.post('/login', async (req, res) => {
  try {
    const email = (req.body.email || '').trim().toLowerCase();
    const password = req.body.password || '';

    if (!email || !password) {
      return res.status(400).json({
        error: { code: 'VALIDATION_ERROR', message: 'Email and password are required' },
      });
    }

    const user = await getUserByEmail(email);
    if (!user) {
      return res.status(401).json({
        error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' },
      });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({
        error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' },
      });
    }

    const token = jwt.sign(
      { userId: user.id, email: user.email },
      JWT_SECRET(),
      { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
    );

    return res.json({
      user: { id: user.id, name: user.name, email: user.email, created_at: user.created_at },
      token,
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({
      error: { code: 'INTERNAL_ERROR', message: 'Login failed' },
    });
  }
});

router.get('/me', authenticateToken, async (req, res) => {
  try {
    const user = await getUserById(req.user.userId);
    if (!user) {
      return res.status(404).json({
        error: { code: 'NOT_FOUND', message: 'User not found' },
      });
    }
    return res.json({
      user: { id: user.id, name: user.name, email: user.email, created_at: user.created_at },
    });
  } catch (error) {
    return res.status(500).json({
      error: { code: 'INTERNAL_ERROR', message: 'Failed to fetch user' },
    });
  }
});

router.post('/logout', authenticateToken, (_req, res) => {
  return res.json({ success: true, message: 'Logged out successfully' });
});

export default router;
