const axios = require('axios');

const getServiceConfig = () => {
  const baseURL = process.env.INTELLIGENCE_SERVICE_URL;
  const timeout = Number(process.env.INTELLIGENCE_SERVICE_TIMEOUT_MS) || 15000;
  const internalCredential = process.env.ROUTENINJA_INTERNAL_SERVICE_CREDENTIAL;

  if (!baseURL) {
    throw new Error('INTELLIGENCE_SERVICE_URL environment variable is not configured');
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

const getExplanation = async (userId, payload) => {
  const client = getServiceConfig();
  const response = await client.post('/api/v1/intelligence/explanations', payload, {
    headers: { 'X-User-Id': userId }
  });
  return response.data;
};

const getAlternatives = async (userId, payload) => {
  const client = getServiceConfig();
  const response = await client.post('/api/v1/intelligence/alternatives', payload, {
    headers: { 'X-User-Id': userId }
  });
  return response.data;
};

const getComparison = async (userId, payload) => {
  const client = getServiceConfig();
  const response = await client.post('/api/v1/intelligence/comparisons', payload, {
    headers: { 'X-User-Id': userId }
  });
  return response.data;
};

const getSimulation = async (userId, simulationId) => {
  const client = getServiceConfig();
  const response = await client.get(`/api/v1/intelligence/simulations/${simulationId}`, {
    headers: { 'X-User-Id': userId }
  });
  return response.data;
};

const createSimulation = async (userId, payload) => {
  const client = getServiceConfig();
  const response = await client.post('/api/v1/intelligence/simulations', payload, {
    headers: { 'X-User-Id': userId }
  });
  return response.data;
};

const getVehicleAnalysis = async (userId, payload) => {
  const client = getServiceConfig();
  const response = await client.post('/api/v1/intelligence/vehicle-analysis', payload, {
    headers: { 'X-User-Id': userId }
  });
  return response.data;
};

const getCompleteSelectedRoute = async (userId, selectedRouteId) => {
  const client = getServiceConfig();
  const response = await client.get(`/api/v1/intelligence/routes/${selectedRouteId}`, {
    headers: { 'X-User-Id': userId }
  });
  return response.data;
};

module.exports = {
  getExplanation,
  getAlternatives,
  getComparison,
  getSimulation,
  createSimulation,
  getVehicleAnalysis,
  getCompleteSelectedRoute
};
