const express = require('express');
const authenticateToken = require('../middleware/authMiddleware');
const { canonicalBoundary } = require('../adapters/canonicalCaseAdapter');
const {
  submitLocations,
  createLocationSet,
  generateMatrix
} = require('../controllers/geospatialController');

const router = express.Router();

router.use(canonicalBoundary);
router.use(authenticateToken);

router.post('/locations', submitLocations);
router.post('/location-sets', createLocationSet);
router.post('/matrices', generateMatrix);

module.exports = router;
