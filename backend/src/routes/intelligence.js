import express from 'express';
import axios from 'axios';

const router = express.Router();
const INTELLIGENCE_SERVICE_URL = () => process.env.INTELLIGENCE_SERVICE_URL || 'http://localhost:8003';

function forwardError(res, error, fallbackMsg) {
  if (error.response) {
    return res.status(error.response.status).json({
      error: {
        code: 'INTELLIGENCE_ERROR',
        message: error.response.data?.detail || fallbackMsg,
      },
    });
  }
  return res.status(502).json({
    error: { code: 'SERVICE_UNAVAILABLE', message: fallbackMsg },
  });
}

router.post('/explanations', async (req, res) => {
  try {
    const response = await axios.post(`${INTELLIGENCE_SERVICE_URL()}/api/v1/intelligence/explanations`, req.body, { timeout: 20000 });
    return res.json(response.data);
  } catch (error) {
    return forwardError(res, error, 'Intelligence explanation service unavailable');
  }
});

router.post('/alternatives', async (req, res) => {
  try {
    const response = await axios.post(`${INTELLIGENCE_SERVICE_URL()}/api/v1/intelligence/alternatives`, req.body, { timeout: 30000 });
    return res.json(response.data);
  } catch (error) {
    return forwardError(res, error, 'Intelligence alternatives service unavailable');
  }
});

router.post('/comparisons', async (req, res) => {
  try {
    const response = await axios.post(`${INTELLIGENCE_SERVICE_URL()}/api/v1/intelligence/comparisons`, req.body, { timeout: 20000 });
    return res.json(response.data);
  } catch (error) {
    return forwardError(res, error, 'Intelligence comparison service unavailable');
  }
});

router.post('/simulations', async (req, res) => {
  try {
    const response = await axios.post(`${INTELLIGENCE_SERVICE_URL()}/api/v1/intelligence/simulations`, req.body, { timeout: 60000 });
    return res.json(response.data);
  } catch (error) {
    return forwardError(res, error, 'Simulation service unavailable');
  }
});

router.get('/simulations/:simulation_id', async (req, res) => {
  try {
    const response = await axios.get(`${INTELLIGENCE_SERVICE_URL()}/api/v1/intelligence/simulations/${req.params.simulation_id}`, { timeout: 15000 });
    return res.json(response.data);
  } catch (error) {
    return forwardError(res, error, 'Simulation lookup failed');
  }
});

router.post('/vehicle-analysis', async (req, res) => {
  try {
    const response = await axios.post(`${INTELLIGENCE_SERVICE_URL()}/api/v1/intelligence/vehicle-analysis`, req.body, { timeout: 15000 });
    return res.json(response.data);
  } catch (error) {
    return forwardError(res, error, 'Vehicle analysis service unavailable');
  }
});

router.get('/routes/:selected_route_id', async (req, res) => {
  try {
    const response = await axios.get(`${INTELLIGENCE_SERVICE_URL()}/api/v1/intelligence/routes/${req.params.selected_route_id}`, { timeout: 15000 });
    return res.json(response.data);
  } catch (error) {
    return forwardError(res, error, 'Selected route lookup failed');
  }
});

export default router;
