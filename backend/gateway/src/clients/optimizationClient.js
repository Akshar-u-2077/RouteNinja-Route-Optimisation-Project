const axios = require('axios');

const getServiceConfig = () => {
  const baseURL = process.env.OPTIMIZATION_SERVICE_URL;
  const timeout = Number(process.env.OPTIMIZATION_SERVICE_TIMEOUT_MS) || 15000;
  const internalCredential = process.env.ROUTENINJA_INTERNAL_SERVICE_CREDENTIAL;

  if (!baseURL) {
    throw new Error('OPTIMIZATION_SERVICE_URL environment variable is not configured');
  }

  const headers = {
    'Content-Type': 'application/json'
  };

  if (internalCredential) {
    headers['X-Internal-Service-Credential'] = internalCredential;
  }

  return axios.create({
    baseURL,
    timeout,
    headers
  });
};

const solveOptimization = async (userId, payload) => {
  const client = getServiceConfig();
  const response = await client.post('/api/v1/optimization/solve', payload, {
    headers: {
      'X-User-Id': userId
    }
  });
  return response.data;
};

const getOptimizationRun = async (userId, runId) => {
  const client = getServiceConfig();
  const response = await client.get(`/api/optimization/runs/${runId}`, {
    headers: {
      'X-User-Id': userId
    }
  });
  return response.data;
};

module.exports = {
  solveOptimization,
  getOptimizationRun
};
