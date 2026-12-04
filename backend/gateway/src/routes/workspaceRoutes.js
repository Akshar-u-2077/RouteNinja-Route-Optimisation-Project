const express = require('express');
const authenticateToken = require('../middleware/authMiddleware');
const {
  canonicalBoundary,
  canonicalNotFound
} = require('../adapters/canonicalCaseAdapter');
const { getDashboard } = require('../controllers/dashboardController');
const {
  getVehicles,
  createVehicle,
  updateVehicle,
  deleteVehicle
} = require('../controllers/vehicleController');
const {
  getSavedRoutes,
  getSavedRoute,
  createSavedRoute,
  deleteSavedRoute
} = require('../controllers/savedRouteController');
const {
  getRouteHistory,
  getRouteHistoryEntry
} = require('../controllers/routeHistoryController');
const {
  getPreferences,
  updatePreferences
} = require('../controllers/preferencesController');

const { getVehicleById } = require('../controllers/vehicleDetailController');
const { updateSavedRoute } = require('../controllers/savedRouteDetailController');

const router = express.Router();

router.use(canonicalBoundary);

const canonical = (controller) => [
  authenticateToken,
  controller
];

router.get('/dashboard', ...canonical(getDashboard));

router.get('/vehicles', ...canonical(getVehicles));
router.post('/vehicles', ...canonical(createVehicle));
router.get('/vehicles/:vehicle_id', ...canonical(getVehicleById));
router.put('/vehicles/:vehicle_id', ...canonical(updateVehicle));
router.delete('/vehicles/:vehicle_id', ...canonical(deleteVehicle));

router.get('/routes', ...canonical(getSavedRoutes));
router.post('/routes', ...canonical(createSavedRoute));
router.get('/routes/:route_id', ...canonical(getSavedRoute));
router.put('/routes/:route_id', ...canonical(updateSavedRoute));
router.delete('/routes/:route_id', ...canonical(deleteSavedRoute));

router.get('/history', ...canonical(getRouteHistory));
router.get('/history/:history_id', ...canonical(getRouteHistoryEntry));

router.get('/preferences', ...canonical(getPreferences));
router.put('/preferences', ...canonical(updatePreferences));

router.use(canonicalNotFound);

module.exports = router;
