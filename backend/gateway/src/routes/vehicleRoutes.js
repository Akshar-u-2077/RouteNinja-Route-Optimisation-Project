const express = require('express');
const authenticateToken = require('../middleware/authMiddleware');
const {
  getVehicles,
  createVehicle,
  updateVehicle,
  deleteVehicle
} = require('../controllers/vehicleController');

const { getVehicleById } = require('../controllers/vehicleDetailController');

const router = express.Router();

router.get('/', authenticateToken, getVehicles);
router.post('/', authenticateToken, createVehicle);
router.get('/:vehicleId', authenticateToken, getVehicleById);
router.patch('/:vehicleId', authenticateToken, updateVehicle);
router.delete('/:vehicleId', authenticateToken, deleteVehicle);

module.exports = router;