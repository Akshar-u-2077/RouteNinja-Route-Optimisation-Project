import express from 'express';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

router.get('/', authenticateToken, async (req, res) => {
  res.json({ routes: [] });
});

router.post('/', authenticateToken, async (req, res) => {
  res.status(201).json({ route: { id: 'placeholder', status: 'created' } });
});

router.get('/:id', authenticateToken, async (req, res) => {
  res.json({ route: { id: req.params.id } });
});

export default router;
