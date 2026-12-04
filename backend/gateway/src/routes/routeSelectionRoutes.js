const express = require('express');
const authenticateToken = require('../middleware/authMiddleware');
const {
  canonicalBoundary
} = require('../adapters/canonicalCaseAdapter');
const { handleRouteSelection } = require('../controllers/routeSelectionController');

const router = express.Router();

router.post(
  '/selection',
  canonicalBoundary,
  authenticateToken,
  handleRouteSelection
);

module.exports = router;
