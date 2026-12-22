import express from 'express';
import axios from 'axios';

const router = express.Router();
const GEOSPATIAL_SERVICE_URL = () => process.env.GEOSPATIAL_SERVICE_URL || 'http://localhost:8001';

function forwardError(res, error, fallbackMsg) {
  if (error.response) {
    return res.status(error.response.status).json(
      error.response.data?.error
        ? error.response.data
        : { error: { code: 'GEOSPATIAL_ERROR', message: error.response.data?.detail || fallbackMsg } }
    );
  }
  return res.status(502).json({
    error: { code: 'SERVICE_UNAVAILABLE', message: fallbackMsg },
  });
}

router.post('/geocode', async (req, res) => {
  try {
    const response = await axios.post(`${GEOSPATIAL_SERVICE_URL()}/api/v1/geocode`, req.body, { timeout: 25000 });
    return res.json(response.data);
  } catch (error) {
    return forwardError(res, error, 'Geospatial geocoding service unavailable');
  }
});

router.post('/locations', async (req, res) => {
  try {
    const response = await axios.post(`${GEOSPATIAL_SERVICE_URL()}/api/v1/locations`, req.body, { timeout: 25000 });
    return res.status(response.status).json(response.data);
  } catch (error) {
    return forwardError(res, error, 'Geospatial service unavailable');
  }
});

router.get('/locations/:location_id', async (req, res) => {
  try {
    const response = await axios.get(`${GEOSPATIAL_SERVICE_URL()}/api/v1/locations/${req.params.location_id}`, { timeout: 15000 });
    return res.json(response.data);
  } catch (error) {
    return forwardError(res, error, 'Geospatial service unavailable');
  }
});

router.post('/location-sets', async (req, res) => {
  try {
    const response = await axios.post(`${GEOSPATIAL_SERVICE_URL()}/api/v1/location-sets`, req.body, { timeout: 60000 });
    return res.status(response.status).json(response.data);
  } catch (error) {
    return forwardError(res, error, 'Geospatial geocoding failed');
  }
});

router.post('/matrices', async (req, res) => {
  try {
    const endpoint = req.body.locations ? '/api/v1/matrices/resolve' : '/api/v1/matrices';
    const response = await axios.post(`${GEOSPATIAL_SERVICE_URL()}${endpoint}`, req.body, { timeout: 30000 });
    return res.status(response.status).json(response.data);
  } catch (error) {
    return forwardError(res, error, 'Road matrix generation failed');
  }
});

router.post('/matrices/resolve', async (req, res) => {
  try {
    const response = await axios.post(`${GEOSPATIAL_SERVICE_URL()}/api/v1/matrices/resolve`, req.body, { timeout: 30000 });
    return res.json(response.data);
  } catch (error) {
    return forwardError(res, error, 'Road matrix generation failed');
  }
});

router.get('/matrices/:matrix_id', async (req, res) => {
  try {
    const response = await axios.get(`${GEOSPATIAL_SERVICE_URL()}/api/v1/matrices/${req.params.matrix_id}`, { timeout: 15000 });
    return res.json(response.data);
  } catch (error) {
    return forwardError(res, error, 'Geospatial service unavailable');
  }
});

router.post('/route/geometry', async (req, res) => {
  try {
    const response = await axios.post(`${GEOSPATIAL_SERVICE_URL()}/api/v1/route/geometry`, req.body, { timeout: 30000 });
    return res.json(response.data);
  } catch (error) {
    return forwardError(res, error, 'Road route geometry lookup failed');
  }
});

export default router;
