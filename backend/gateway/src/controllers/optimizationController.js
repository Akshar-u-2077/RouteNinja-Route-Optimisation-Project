const optimizationClient = require('../clients/optimizationClient');

const solveOptimization = async (req, res) => {
  try {
    const result = await optimizationClient.solveOptimization(req.userId, req.body);
    return res.status(200).json(result);
  } catch (error) {
    console.error('Optimization proxy error (solveOptimization):', error.message);
    const status = error.response?.status || 503;
    return res.status(status).json({
      error: error.response?.data?.error || 'Optimization service unavailable'
    });
  }
};

const getOptimizationRun = async (req, res) => {
  try {
    const { runId } = req.params;
    const result = await optimizationClient.getOptimizationRun(req.userId, runId);
    return res.status(200).json(result);
  } catch (error) {
    console.error('Optimization proxy error (getOptimizationRun):', error.message);
    const status = error.response?.status || 503;
    return res.status(status).json({
      error: error.response?.data?.error || 'Optimization service unavailable'
    });
  }
};

module.exports = {
  solveOptimization,
  getOptimizationRun
};
