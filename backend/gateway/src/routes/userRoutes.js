const express = require('express');
const authenticateToken = require('../middleware/authMiddleware');
const {
  canonicalBoundary,
  canonicalNotFound
} = require('../adapters/canonicalCaseAdapter');
const {
  getProfile,
  updateProfile
} = require('../controllers/accountController');

const router = express.Router();

router.get(
  '/profile',
  canonicalBoundary,
  authenticateToken,
  getProfile
);

router.put(
  '/profile',
  canonicalBoundary,
  authenticateToken,
  updateProfile
);

router.use(canonicalNotFound);

module.exports = router;
