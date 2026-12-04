const express = require('express');
const authenticateToken = require('../middleware/authMiddleware');
const { canonicalBoundary } = require('../adapters/canonicalCaseAdapter');
const {
  solveOptimization,
  getOptimizationRun
} = require('../controllers/optimizationController');

const router = express.Router();

router.use(canonicalBoundary);
router.use(authenticateToken);

router.post('/solve', solveOptimization);
router.get('/runs/:runId', getOptimizationRun);

module.exports = router;
