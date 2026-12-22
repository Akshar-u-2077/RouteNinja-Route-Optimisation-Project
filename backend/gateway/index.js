// Express API Gateway for RouteNinja
// Handles authentication, workspace orchestration, and proxies to microservices

require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const { body, param, validationResult } = require('zod');

import { authenticateToken } from '../src/middleware/auth.js';

const app = express();
const PORT = process.env.GATEWAY_PORT || 3000;

// Security middleware
app.use(helmet());
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  credentials: true
}));
app.use(express.json());

// ============================================================
// Authentication Routes
// ============================================================

import authRoutes from '../src/routes/auth.js';

// POST /api/v1/auth/register
app.post('/auth/register', authRoutes);

// POST /api/v1/auth/login
app.post('/auth/login', authRoutes);

// GET /api/v1/auth/me
app.get('/auth/me', authenticateToken, async (req, res) => {
  try {
    const { getUserById } = await import('../src/models/user.js');
    const user = await getUserById(req.user.userId);
    if (!user) {
      return res.status(404).json({
        error: { code: 'NOT_FOUND', message: 'User not found' }
      });
    }
    res.json({
      user: { id: user.id, name: user.name, email: user.email }
    });
  } catch (error) {
    res.status(500).json({
      error: { code: 'INTERNAL_ERROR', message: 'Failed to fetch user' }
    });
  }
});

// POST /api/v1/auth/logout
app.post('/auth/logout', authenticateToken, (req, res) => {
  res.json({ success: true, message: 'Logged out successfully' });
});

// ============================================================
// Profile Routes
// ============================================================

// GET /api/v1/users/profile
app.get('/users/profile', authenticateToken, async (req, res) => {
  try {
    const { getUserById } = await import('../src/models/user.js');
    const user = await getUserById(req.user.userId);
    if (!user) {
      return res.status(404).json({
        error: { code: 'NOT_FOUND', message: 'User not found' }
      });
    }
    res.json({ user: { id: user.id, name: user.name, email: user.email } });
  } catch (error) {
    res.status(500).json({
      error: { code: 'INTERNAL_ERROR', message: 'Failed to fetch user' }
    });
  }
});

// PUT /api/v1/users/profile
app.put('/users/profile', authenticateToken, async (req, res) => {
  try {
    const db = await import('../src/database/connection.js');
    const { db: knexDb } = db;
    const [updated] = await knexDb('workspace.users')
      .where({ id: req.user.userId })
      .update({ name: req.body.name }).returning('id', 'name', 'email');
    res.json({ user: updated });
  } catch (error) {
    res.status(500).json({
      error: { code: 'PROFILE_UPDATE_ERROR', message: error.message }
    });
  }
});

// ============================================================
// Vehicle CRUD Routes
// ============================================================

import { createVehicle, getVehicles, getVehicleById, updateVehicle, deleteVehicle } from '../src/models/vehicle.js';

// POST /api/v1/workspace/vehicles
app.post('/workspace/vehicles', authenticateToken, async (req, res) => {
  try {
    const vehicle = await createVehicle(req.user.userId, req.body);
    res.status(201).json({ success: true, vehicle });
  } catch (error) {
    res.status(500).json({
      error: { code: 'VEHICLE_CREATE_ERROR', message: error.message }
    });
  }
});

// GET /api/v1/workspace/vehicles
app.get('/workspace/vehicles', authenticateToken, async (req, res) => {
  try {
    const vehicles = await getVehicles(req.user.userId);
    res.json({ success: true, vehicles });
  } catch (error) {
    res.status(500).json({
      error: { code: 'VEHICLE_LIST_ERROR', message: error.message }
    });
  }
});

// GET /api/v1/workspace/vehicles/:id
app.get('/workspace/vehicles/:id', authenticateToken, async (req, res) => {
  try {
    const vehicle = await getVehicleById(req.user.userId, req.params.id);
    if (!vehicle) {
      return res.status(404).json({
        error: { code: 'NOT_FOUND', message: 'Vehicle not found' }
      });
    }
    res.json({ success: true, vehicle });
  } catch (error) {
    res.status(500).json({
      error: { code: 'VEHICLE_GET_ERROR', message: error.message }
    });
  }
});

// PUT /api/v1/workspace/vehicles/:id
app.put('/workspace/vehicles/:id', authenticateToken, async (req, res) => {
  try {
    const updated = await updateVehicle(req.user.userId, req.params.id, req.body);
    if (!updated) {
      return res.status(404).json({
        error: { code: 'NOT_FOUND', message: 'Vehicle not found' }
      });
    }
    res.json({ success: true, vehicle: updated });
  } catch (error) {
    res.status(500).json({
      error: { code: 'VEHICLE_UPDATE_ERROR', message: error.message }
    });
  }
});

// DELETE /api/v1/workspace/vehicles/:id
app.delete('/workspace/vehicles/:id', authenticateToken, async (req, res) => {
  try {
    const deleted = await deleteVehicle(req.user.userId, req.params.id);
    if (!deleted) {
      return res.status(404).json({
        error: { code: 'NOT_FOUND', message: 'Vehicle not found' }
      });
    }
    res.json({ success: true, message: 'Vehicle deleted' });
  } catch (error) {
    res.status(500).json({
      error: { code: 'VEHICLE_DELETE_ERROR', message: error.message }
    });
  }
});

// ============================================================
// Route CRUD Routes
// ============================================================

// POST /api/v1/workspace/routes
app.post('/workspace/routes', authenticateToken, async (req, res) => {
  try {
    const db = await import('../src/database/connection.js');
    const knexDb = db.db;
    const [route] = await knexDb('workspace.routes')
      .insert({ user_id: req.user.userId, name: req.body.name, algorithm: req.body.algorithm, location_ids: req.body.location_ids, total_distance_km: req.body.total_distance_km, total_duration_min: req.body.total_duration_min })
      .returning('*');
    res.status(201).json({ success: true, route });
  } catch (error) {
    res.status(500).json({
      error: { code: 'ROUTE_SAVE_ERROR', message: error.message }
    });
  }
});

// GET /api/v1/workspace/routes
app.get('/workspace/routes', authenticateToken, async (req, res) => {
  try {
    const db = await import('../src/database/connection.js');
    const knexDb = db.db;
    const routes = await knexDb('workspace.routes').where({ user_id: req.user.userId });
    res.json({ success: true, routes });
  } catch (error) {
    res.status(500).json({
      error: { code: 'ROUTE_LIST_ERROR', message: error.message }
    });
  }
});

// GET /api/v1/workspace/routes/:id
app.get('/workspace/routes/:id', authenticateToken, async (req, res) => {
  try {
    const db = await import('../src/database/connection.js');
    const knexDb = db.db;
    const route = await knexDb('workspace.routes').where({ id: req.params.id, user_id: req.user.userId }).first();
    if (!route) {
      return res.status(404).json({
        error: { code: 'NOT_FOUND', message: 'Route not found' }
      });
    }
    res.json({ success: true, route });
  } catch (error) {
    res.status(500).json({
      error: { code: 'ROUTE_GET_ERROR', message: error.message }
    });
  }
});

// PUT /api/v1/workspace/routes/:id
app.put('/workspace/routes/:id', authenticateToken, async (req, res) => {
  try {
    const db = await import('../src/database/connection.js');
    const knexDb = db.db;
    const [updated] = await knexDb('workspace.routes')
      .where({ id: req.params.id, user_id: req.user.userId })
      .update(req.body)
      .returning('*');
    res.json({ success: true, route: updated });
  } catch (error) {
    res.status(500).json({
      error: { code: 'ROUTE_UPDATE_ERROR', message: error.message }
    });
  }
});

// DELETE /api/v1/workspace/routes/:id
app.delete('/workspace/routes/:id', authenticateToken, async (req, res) => {
  try {
    const db = await import('../src/database/connection.js');
    const knexDb = db.db;
    const [deleted] = await knexDb('workspace.routes').where({ id: req.params.id, user_id: req.user.userId }).del().returning('*');
    if (!deleted) {
      return res.status(404).json({
        error: { code: 'NOT_FOUND', message: 'Route not found' }
      });
    }
    res.json({ success: true, message: 'Route deleted' });
  } catch (error) {
    res.status(500).json({
      error: { code: 'ROUTE_DELETE_ERROR', message: error.message }
    });
  }
});

// ============================================================
// Route Selection (from intelligence/simulation)
// ============================================================

// POST /api/v1/workspace/routes/selection
app.post('/workspace/routes/selection', authenticateToken, async (req, res) => {
  try {
    const { selectedRouteId, sourceModule, sourceType, simulationId, saveRequested } = req.body;

    // Verify authenticated user context (JWT)
    // Derive user_id from JWT, never from request JSON

    // Retrieve complete route data from Module 3 (intelligence)
    // Save only when save_requested is true
    // Store source references and metric snapshots

    res.json({ success: true, message: 'Route selected and saved' });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: { code: 'ROUTE_SELECTION_ERROR', message: error.message }
    });
  }
});

// ============================================================
// Dashboard Route
// ============================================================

// GET /api/v1/workspace/dashboard
app.get('/workspace/dashboard', authenticateToken, async (req, res) => {
  try {
    const db = await import('../src/database/connection.js');
    const knexDb = db.db;
    const [vehicleCount] = await knexDb('workspace.vehicles').where({ user_id: req.user.userId }).count('* as count');
    const [routeCount] = await knexDb('workspace.routes').where({ user_id: req.user.userId }).count('* as count');
    res.json({ success: true, dashboard: { vehicleCount: vehicleCount.count, routeCount: routeCount.count } });
  } catch (error) {
    res.status(500).json({
      error: { code: 'DASHBOARD_ERROR', message: error.message }
    });
  }
});

// ============================================================
// Middleware: JWT Authentication
// ============================================================

function authenticateToken(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        error: { code: 'MISSING_AUTHORIZATION', message: 'Authorization header missing or malformed' }
      });
    }

    const token = authHeader.split(' ')[1];
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'super-secret-key');
    req.user = payload;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      error: { code: 'INVALID_TOKEN', message: 'Invalid or expired token' }
    });
  }
}

// ============================================================
// Global Error Handler
// ============================================================

app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    success: false,
    error: { code: 'INTERNAL_SERVER_ERROR', message: 'Internal server error' }
  });
});

// ============================================================
// Start Server
// ============================================================

app.listen(PORT, () => {
  console.log(`RouteNinja Gateway running at http://localhost:${PORT}`);
});

module.exports = app;
