import express from 'express';
import axios from 'axios';

const router = express.Router();
const OPTIMIZATION_SERVICE_URL = () => process.env.OPTIMIZATION_SERVICE_URL || 'http://localhost:8002';

function forwardError(res, error, fallbackMsg) {
  if (error.response) {
    return res.status(error.response.status).json({
      error: {
        code: 'OPTIMIZATION_ERROR',
        message: error.response.data?.detail || fallbackMsg,
      },
    });
  }
  return res.status(502).json({
    error: { code: 'SERVICE_UNAVAILABLE', message: fallbackMsg },
  });
}

router.post('/solve', async (req, res) => {
  try {
    const response = await axios.post(
      `${OPTIMIZATION_SERVICE_URL()}/api/v1/optimization/solve`,
      req.body,
      { timeout: 30000 }
    );
    return res.json(response.data);
  } catch (error) {
    return forwardError(res, error, 'Optimization service unavailable');
  }
});

router.get('/runs/:run_id', async (req, res) => {
  try {
    const response = await axios.get(
      `${OPTIMIZATION_SERVICE_URL()}/api/v1/optimization/runs/${req.params.run_id}`,
      { timeout: 15000 }
    );
    return res.json(response.data);
  } catch (error) {
    return forwardError(res, error, 'Optimization run lookup failed');
  }
});

export default router;
