const geospatialClient = require('../clients/geospatialClient');

const submitLocations = async (req, res) => {
  try {
    const { locations } = req.body;
    if (!locations || !Array.isArray(locations) || locations.length === 0) {
      return res.status(400).json({ error: 'Locations array is required' });
    }
    const result = await geospatialClient.submitLocations(req.userId, locations);
    return res.status(200).json(result);
  } catch (error) {
    console.error('Geospatial proxy error (submitLocations):', error.message);
    const status = error.response?.status || 503;
    return res.status(status).json({
      error: error.response?.data?.error || 'Geospatial service unavailable'
    });
  }
};

const createLocationSet = async (req, res) => {
  try {
    const { locationIds } = req.body;
    if (!locationIds || !Array.isArray(locationIds)) {
      return res.status(400).json({ error: 'locationIds array is required' });
    }
    const result = await geospatialClient.createLocationSet(req.userId, locationIds);
    return res.status(201).json(result);
  } catch (error) {
    console.error('Geospatial proxy error (createLocationSet):', error.message);
    const status = error.response?.status || 503;
    return res.status(status).json({
      error: error.response?.data?.error || 'Geospatial service unavailable'
    });
  }
};

const generateMatrix = async (req, res) => {
  try {
    const { locationSetId, profile } = req.body;
    if (!locationSetId) {
      return res.status(400).json({ error: 'locationSetId is required' });
    }
    const result = await geospatialClient.generateMatrix(req.userId, locationSetId, profile);
    return res.status(200).json(result);
  } catch (error) {
    console.error('Geospatial proxy error (generateMatrix):', error.message);
    const status = error.response?.status || 503;
    return res.status(status).json({
      error: error.response?.data?.error || 'Geospatial service unavailable'
    });
  }
};

module.exports = {
  submitLocations,
  createLocationSet,
  generateMatrix
};
