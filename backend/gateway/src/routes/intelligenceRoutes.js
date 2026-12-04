const express = require('express');
const authenticateToken = require('../middleware/authMiddleware');
const { canonicalBoundary } = require('../adapters/canonicalCaseAdapter');
const {
  getExplanation,
  getAlternatives,
  getVehicleAnalysis,
  createSimulation,
  getCompleteSelectedRoute
} = require('../controllers/intelligenceProxyController');

const router = express.Router();

router.use(canonicalBoundary);
router.use(authenticateToken);

router.post('/explanations', getExplanation);
router.post('/alternatives', getAlternatives);
router.post('/vehicle-analysis', getVehicleAnalysis);
router.post('/simulations', createSimulation);
router.get('/routes/:selectedRouteId', getCompleteSelectedRoute);

module.exports = router;
