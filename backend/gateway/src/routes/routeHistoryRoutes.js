const express = require('express');
const authenticateToken = require('../middleware/authMiddleware');
const {
  getRouteHistory,
  getRouteHistoryEntry,
  createRouteHistory
} = require('../controllers/routeHistoryController');

const router = express.Router();

router.get('/', authenticateToken, getRouteHistory);
router.get('/:historyId', authenticateToken, getRouteHistoryEntry);
router.post('/', authenticateToken, createRouteHistory);

module.exports = router;