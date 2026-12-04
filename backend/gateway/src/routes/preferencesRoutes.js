const express = require('express');
const authenticateToken = require('../middleware/authMiddleware');
const {
  getPreferences,
  updatePreferences
} = require('../controllers/preferencesController');

const router = express.Router();

router.get('/', authenticateToken, getPreferences);
router.patch('/', authenticateToken, updatePreferences);

module.exports = router;