const express = require('express');
const authenticateToken = require('../middleware/authMiddleware');
const {
  getVehicles,
  createVehicle,
  updateVehicle,
  deleteVehicle
} = require('../controllers/vehicleController');

const router = express.Router();

router.get('/', authenticateToken, getVehicles);
router.post('/', authenticateToken, createVehicle);
router.patch('/:vehicleId', authenticateToken, updateVehicle);
router.delete('/:vehicleId', authenticateToken, deleteVehicle);

module.exports = router;