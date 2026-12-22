import express from 'express';
import axios from 'axios';
import { v4 as uuidv4 } from 'uuid';

import db from '../database/connection.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();
const INTELLIGENCE_SERVICE_URL = process.env.INTELLIGENCE_SERVICE_URL || 'http://localhost:8003';

// GET /api/v1/workspace/dashboard
router.get('/dashboard', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const [vehicleCountRow] = await db('workspace.vehicles').where({ user_id: userId }).count('* as count');
    const [routeCountRow] = await db('workspace.saved_routes').where({ user_id: userId }).count('* as count');
    const [historyCountRow] = await db('workspace.route_history').where({ user_id: userId }).count('* as count');
    const distanceRow = await db('workspace.saved_routes')
      .where({ user_id: userId })
      .sum('total_distance_km as total_km')
      .avg('total_distance_km as avg_km')
      .first();

    const recentRoutes = await db('workspace.saved_routes')
      .where({ user_id: userId })
      .orderBy('created_at', 'desc')
      .limit(5);

    return res.json({
      dashboard: {
        vehicle_count: Number(vehicleCountRow?.count || 0),
        saved_route_count: Number(routeCountRow?.count || 0),
        history_count: Number(historyCountRow?.count || 0),
        total_distance_km: Number(Number(distanceRow?.total_km || 0).toFixed(2)),
        average_distance_km: Number(Number(distanceRow?.avg_km || 0).toFixed(2)),
        recent_routes: recentRoutes,
      },
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    return res.status(500).json({ error: { code: 'DASHBOARD_ERROR', message: 'Failed to load dashboard summary' } });
  }
});

// ---- Vehicles CRUD ----
router.post('/vehicles', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const name = (req.body.name || '').trim();
    const vehicle_type = (req.body.vehicle_type || 'petrol').trim().toLowerCase();
    const fuel_efficiency_km_per_l = Number(req.body.fuel_efficiency_km_per_l ?? req.body.efficiency ?? 0);
    const fuel_price_inr_per_l = Number(req.body.fuel_price_inr_per_l ?? req.body.fuel_price_inr ?? 0);

    if (!name) {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Vehicle name is required' } });
    }
    if (!Number.isFinite(fuel_efficiency_km_per_l) || fuel_efficiency_km_per_l <= 0) {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Vehicle efficiency must be greater than 0' } });
    }
    if (!Number.isFinite(fuel_price_inr_per_l) || fuel_price_inr_per_l < 0) {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Fuel/energy price must be non-negative' } });
    }

    const [vehicle] = await db('workspace.vehicles')
      .insert({
        id: uuidv4(),
        user_id: userId,
        name,
        vehicle_type,
        fuel_efficiency_km_per_l,
        fuel_price_inr_per_l,
      })
      .returning('*');

    return res.status(201).json({ vehicle });
  } catch (error) {
    console.error('Create vehicle error:', error);
    return res.status(500).json({ error: { code: 'VEHICLE_CREATE_ERROR', message: 'Failed to create vehicle' } });
  }
});

router.get('/vehicles', authenticateToken, async (req, res) => {
  try {
    const vehicles = await db('workspace.vehicles')
      .where({ user_id: req.user.userId })
      .orderBy('created_at', 'desc');
    return res.json({ vehicles });
  } catch (error) {
    return res.status(500).json({ error: { code: 'VEHICLE_LIST_ERROR', message: 'Failed to load vehicles' } });
  }
});

router.get('/vehicles/:vehicle_id', authenticateToken, async (req, res) => {
  try {
    const vehicle = await db('workspace.vehicles')
      .where({ id: req.params.vehicle_id, user_id: req.user.userId })
      .first();
    if (!vehicle) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Vehicle not found' } });
    }
    return res.json({ vehicle });
  } catch (error) {
    return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Vehicle not found' } });
  }
});

router.put('/vehicles/:vehicle_id', authenticateToken, async (req, res) => {
  try {
    const allowed = {};
    if (req.body.name !== undefined) allowed.name = String(req.body.name).trim();
    if (req.body.vehicle_type !== undefined) allowed.vehicle_type = String(req.body.vehicle_type).trim().toLowerCase();
    if (req.body.fuel_efficiency_km_per_l !== undefined) allowed.fuel_efficiency_km_per_l = Number(req.body.fuel_efficiency_km_per_l);
    if (req.body.fuel_price_inr_per_l !== undefined) allowed.fuel_price_inr_per_l = Number(req.body.fuel_price_inr_per_l);
    allowed.updated_at = db.fn.now();

    const [updated] = await db('workspace.vehicles')
      .where({ id: req.params.vehicle_id, user_id: req.user.userId })
      .update(allowed)
      .returning('*');

    if (!updated) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Vehicle not found' } });
    }
    return res.json({ vehicle: updated });
  } catch (error) {
    return res.status(500).json({ error: { code: 'VEHICLE_UPDATE_ERROR', message: 'Failed to update vehicle' } });
  }
});

router.delete('/vehicles/:vehicle_id', authenticateToken, async (req, res) => {
  try {
    const [deleted] = await db('workspace.vehicles')
      .where({ id: req.params.vehicle_id, user_id: req.user.userId })
      .del()
      .returning('*');
    if (!deleted) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Vehicle not found' } });
    }
    return res.json({ success: true, deleted_id: deleted.id });
  } catch (error) {
    return res.status(500).json({ error: { code: 'VEHICLE_DELETE_ERROR', message: 'Failed to delete vehicle' } });
  }
});

// ---- Saved Routes CRUD ----
router.post('/routes', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const {
      name,
      description = null,
      locations = [],
      total_distance_km = null,
      total_duration_min = null,
      algorithm = 'nearest_neighbor_2opt',
      route_sequence = [],
      geometry = null,
      metrics_snapshot = {},
      source_module = 'workspace',
      source_type = 'optimization',
      source_route_id = null,
      simulation_id = null,
    } = req.body;

    if (!name || !String(name).trim()) {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Route name is required' } });
    }

    const [route] = await db('workspace.saved_routes')
      .insert({
        id: uuidv4(),
        user_id: userId,
        name: String(name).trim(),
        description,
        locations: JSON.stringify(locations),
        total_distance_km,
        total_duration_min,
        algorithm,
        route_sequence: JSON.stringify(route_sequence),
        geometry: geometry ? JSON.stringify(geometry) : null,
        metrics_snapshot: JSON.stringify(metrics_snapshot),
        source_module,
        source_type,
        source_route_id,
        simulation_id,
      })
      .returning('*');

    await db('workspace.route_history').insert({
      id: uuidv4(),
      user_id: userId,
      saved_route_id: route.id,
      route_data: JSON.stringify({
        name: route.name,
        algorithm: route.algorithm,
        total_distance_km: Number(route.total_distance_km || 0),
        total_duration_min: Number(route.total_duration_min || 0),
        stop_count: Array.isArray(locations) ? locations.length : 0,
        source_type: route.source_type,
      }),
    });

    return res.status(201).json({ route });
  } catch (error) {
    console.error('Save route error:', error);
    return res.status(500).json({ error: { code: 'ROUTE_SAVE_ERROR', message: 'Failed to save route' } });
  }
});

// POST /api/v1/workspace/routes/selection (Module 3 -> Module 4 callback)
router.post('/routes/selection', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId; // NEVER trust user_id from request body
    const {
      selected_route_id,
      source_module = 'intelligence',
      source_type = 'alternative',
      simulation_id = null,
      save_requested = false,
      name = null,
    } = req.body;

    if (!selected_route_id) {
      return res.status(400).json({
        error: { code: 'VALIDATION_ERROR', message: 'selected_route_id is required' },
      });
    }

    // Retrieve complete route data from Module 3 Intelligence Service
    let selectedData;
    try {
      const resp = await axios.get(`${INTELLIGENCE_SERVICE_URL}/api/v1/intelligence/routes/${selected_route_id}`, {
        timeout: 15000,
      });
      selectedData = resp.data;
    } catch (err) {
      return res.status(502).json({
        error: {
          code: 'INTELLIGENCE_LOOKUP_FAILED',
          message: 'Could not retrieve selected route from Intelligence service',
        },
      });
    }

    if (!save_requested) {
      return res.json({
        selected: true,
        saved: false,
        route: selectedData,
      });
    }

    const metrics = selectedData.metrics || {};
    const routeName = name || selectedData.name || `Selected ${source_type} route`;
    const [savedRoute] = await db('workspace.saved_routes')
      .insert({
        id: uuidv4(),
        user_id: userId,
        name: routeName,
        description: `Saved from ${source_module} (${source_type})`,
        locations: JSON.stringify(selectedData.locations || []),
        total_distance_km: metrics.total_distance_km ?? null,
        total_duration_min: metrics.total_duration_min ?? null,
        algorithm: selectedData.algorithm || 'nearest_neighbor_2opt',
        source_module,
        source_type,
        source_route_id: selected_route_id,
        simulation_id: simulation_id || selectedData.simulation_id || null,
        route_sequence: JSON.stringify(selectedData.route || []),
        geometry: selectedData.geometry ? JSON.stringify(selectedData.geometry) : null,
        metrics_snapshot: JSON.stringify(metrics),
      })
      .returning('*');

    await db('workspace.route_history').insert({
      id: uuidv4(),
      user_id: userId,
      saved_route_id: savedRoute.id,
      route_data: JSON.stringify({
        name: savedRoute.name,
        algorithm: savedRoute.algorithm,
        total_distance_km: Number(savedRoute.total_distance_km || 0),
        total_duration_min: Number(savedRoute.total_duration_min || 0),
        source_module,
        source_type,
        simulation_id: savedRoute.simulation_id,
      }),
    });

    return res.status(201).json({
      selected: true,
      saved: true,
      route: savedRoute,
    });
  } catch (error) {
    console.error('Route selection error:', error);
    return res.status(500).json({ error: { code: 'ROUTE_SELECTION_ERROR', message: 'Failed to process route selection' } });
  }
});

router.get('/routes', authenticateToken, async (req, res) => {
  try {
    const routes = await db('workspace.saved_routes')
      .where({ user_id: req.user.userId })
      .orderBy('created_at', 'desc');
    return res.json({ routes });
  } catch (error) {
    return res.status(500).json({ error: { code: 'ROUTE_LIST_ERROR', message: 'Failed to load saved routes' } });
  }
});

router.get('/routes/:route_id', authenticateToken, async (req, res) => {
  try {
    const route = await db('workspace.saved_routes')
      .where({ id: req.params.route_id, user_id: req.user.userId })
      .first();
    if (!route) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Route not found' } });
    }
    return res.json({ route });
  } catch (error) {
    return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Route not found' } });
  }
});

router.put('/routes/:route_id', authenticateToken, async (req, res) => {
  try {
    const allowed = {};
    if (req.body.name !== undefined) allowed.name = String(req.body.name).trim();
    if (req.body.description !== undefined) allowed.description = req.body.description;
    allowed.updated_at = db.fn.now();

    const [updated] = await db('workspace.saved_routes')
      .where({ id: req.params.route_id, user_id: req.user.userId })
      .update(allowed)
      .returning('*');
    if (!updated) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Route not found' } });
    }
    return res.json({ route: updated });
  } catch (error) {
    return res.status(500).json({ error: { code: 'ROUTE_UPDATE_ERROR', message: 'Failed to update route' } });
  }
});

router.delete('/routes/:route_id', authenticateToken, async (req, res) => {
  try {
    const [deleted] = await db('workspace.saved_routes')
      .where({ id: req.params.route_id, user_id: req.user.userId })
      .del()
      .returning('*');
    if (!deleted) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Route not found' } });
    }
    return res.json({ success: true, deleted_id: deleted.id });
  } catch (error) {
    return res.status(500).json({ error: { code: 'ROUTE_DELETE_ERROR', message: 'Failed to delete route' } });
  }
});

// ---- History ----
router.get('/history', authenticateToken, async (req, res) => {
  try {
    const history = await db('workspace.route_history')
      .where({ user_id: req.user.userId })
      .orderBy('viewed_at', 'desc')
      .limit(100);
    return res.json({ history });
  } catch (error) {
    return res.status(500).json({ error: { code: 'HISTORY_LIST_ERROR', message: 'Failed to load route history' } });
  }
});

router.get('/history/:history_id', authenticateToken, async (req, res) => {
  try {
    const entry = await db('workspace.route_history')
      .where({ id: req.params.history_id, user_id: req.user.userId })
      .first();
    if (!entry) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'History entry not found' } });
    }
    return res.json({ entry });
  } catch (error) {
    return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'History entry not found' } });
  }
});

// ---- Preferences ----
router.get('/preferences', authenticateToken, async (req, res) => {
  try {
    let prefs = await db('workspace.user_preferences').where({ user_id: req.user.userId }).first();
    if (!prefs) {
      const [created] = await db('workspace.user_preferences')
        .insert({
          id: uuidv4(),
          user_id: req.user.userId,
          default_algorithm: 'nearest_neighbor_2opt',
          map_settings: JSON.stringify({}),
        })
        .returning('*');
      prefs = created;
    }
    return res.json({ preferences: prefs });
  } catch (error) {
    return res.status(500).json({ error: { code: 'PREFERENCES_ERROR', message: 'Failed to load preferences' } });
  }
});

router.put('/preferences', authenticateToken, async (req, res) => {
  try {
    const default_algorithm = req.body.default_algorithm || 'nearest_neighbor_2opt';
    const map_settings = req.body.map_settings || {};
    const [prefs] = await db('workspace.user_preferences')
      .insert({
        id: uuidv4(),
        user_id: req.user.userId,
        default_algorithm,
        map_settings: JSON.stringify(map_settings),
      })
      .onConflict('user_id')
      .merge({ default_algorithm, map_settings: JSON.stringify(map_settings), updated_at: db.fn.now() })
      .returning('*');
    return res.json({ preferences: prefs });
  } catch (error) {
    return res.status(500).json({ error: { code: 'PREFERENCES_ERROR', message: 'Failed to update preferences' } });
  }
});

export default router;
