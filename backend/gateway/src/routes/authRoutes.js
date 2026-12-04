const express = require('express');
const { register, login } = require('../controllers/authControllers');
const authenticateToken = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/register', register);
router.post('/login', login);

router.post('/logout', authenticateToken, (req, res) => {
  return res.status(200).json({
    message: 'Logout successful'
  });
});

module.exports = router;