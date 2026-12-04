const intelligenceClient = require('../clients/intelligenceClient');

const getExplanation = async (req, res) => {
  try {
    const result = await intelligenceClient.getExplanation(req.userId, req.body);
    return res.status(200).json(result);
  } catch (error) {
    console.error('Intelligence proxy error (getExplanation):', error.message);
    const status = error.response?.status || 503;
    return res.status(status).json({
      error: error.response?.data?.error || 'Intelligence service unavailable'
    });
  }
};

const getAlternatives = async (req, res) => {
  try {
    const result = await intelligenceClient.getAlternatives(req.userId, req.body);
    return res.status(200).json(result);
  } catch (error) {
    console.error('Intelligence proxy error (getAlternatives):', error.message);
    const status = error.response?.status || 503;
    return res.status(status).json({
      error: error.response?.data?.error || 'Intelligence service unavailable'
    });
  }
};

const getVehicleAnalysis = async (req, res) => {
  try {
    const result = await intelligenceClient.getVehicleAnalysis(req.userId, req.body);
    return res.status(200).json(result);
  } catch (error) {
    console.error('Intelligence proxy error (getVehicleAnalysis):', error.message);
    const status = error.response?.status || 503;
    return res.status(status).json({
      error: error.response?.data?.error || 'Intelligence service unavailable'
    });
  }
};

const createSimulation = async (req, res) => {
  try {
    const result = await intelligenceClient.createSimulation(req.userId, req.body);
    return res.status(201).json(result);
  } catch (error) {
    console.error('Intelligence proxy error (createSimulation):', error.message);
    const status = error.response?.status || 503;
    return res.status(status).json({
      error: error.response?.data?.error || 'Intelligence service unavailable'
    });
  }
};

const getCompleteSelectedRoute = async (req, res) => {
  try {
    const { selectedRouteId } = req.params;
    const result = await intelligenceClient.getCompleteSelectedRoute(req.userId, selectedRouteId);
    return res.status(200).json(result);
  } catch (error) {
    console.error('Intelligence proxy error (getCompleteSelectedRoute):', error.message);
    const status = error.response?.status || 503;
    return res.status(status).json({
      error: error.response?.data?.error || 'Intelligence service unavailable'
    });
  }
};

module.exports = {
  getExplanation,
  getAlternatives,
  getVehicleAnalysis,
  createSimulation,
  getCompleteSelectedRoute
};
