const express = require('express');
const { register, login } = require('../controllers/authControllers');
const authenticateToken = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/register', register);
router.post('/login', login);

router.get('/me', authenticateToken, (req, res) => {
  res.status(200).json({
    message: 'You are authenticated',
    userId: req.userId,
    email: req.userEmail
  });
});

module.exports = router;