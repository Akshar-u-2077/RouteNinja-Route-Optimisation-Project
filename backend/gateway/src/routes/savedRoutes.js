const express = require('express');
const authenticateToken = require('../middleware/authMiddleware');
const {
  getSavedRoutes,
  getSavedRoute,
  createSavedRoute,
  deleteSavedRoute
} = require('../controllers/savedRouteController');
const { updateSavedRoute } = require('../controllers/savedRouteDetailController');

const router = express.Router();

router.get('/', authenticateToken, getSavedRoutes);
router.get('/:savedRouteId', authenticateToken, getSavedRoute);
router.post('/', authenticateToken, createSavedRoute);
router.put('/:savedRouteId', authenticateToken, updateSavedRoute);
router.delete('/:savedRouteId', authenticateToken, deleteSavedRoute);

module.exports = router;
