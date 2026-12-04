const axios = require('axios');

const getServiceConfig = () => {
  const baseURL = process.env.GEOSPATIAL_SERVICE_URL;
  const timeout = Number(process.env.GEOSPATIAL_SERVICE_TIMEOUT_MS) || 10000;
  const internalCredential = process.env.ROUTENINJA_INTERNAL_SERVICE_CREDENTIAL;

  if (!baseURL) {
    throw new Error('GEOSPATIAL_SERVICE_URL environment variable is not configured');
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

const submitLocations = async (userId, locations) => {
  const client = getServiceConfig();
  const response = await client.post('/api/v1/geospatial/locations', {
    locations
  }, {
    headers: {
      'X-User-Id': userId
    }
  });
  return response.data;
};

const getLocation = async (userId, locationId) => {
  const client = getServiceConfig();
  const response = await client.get(`/api/v1/geospatial/locations/${locationId}`, {
    headers: {
      'X-User-Id': userId
    }
  });
  return response.data;
};

const createLocationSet = async (userId, locationIds) => {
  const client = getServiceConfig();
  const response = await client.post('/api/v1/geospatial/location-sets', {
    location_ids: locationIds
  }, {
    headers: {
      'X-User-Id': userId
    }
  });
  return response.data;
};

const getLocationSet = async (userId, locationSetId) => {
  const client = getServiceConfig();
  const response = await client.get(`/api/v1/geospatial/location-sets/${locationSetId}`, {
    headers: {
      'X-User-Id': userId
    }
  });
  return response.data;
};

const generateMatrix = async (userId, locationSetId, profile = 'driving') => {
  const client = getServiceConfig();
  const response = await client.post('/api/v1/geospatial/matrices', {
    location_set_id: locationSetId,
    profile
  }, {
    headers: {
      'X-User-Id': userId
    }
  });
  return response.data;
};

const getMatrix = async (userId, matrixId) => {
  const client = getServiceConfig();
  const response = await client.get(`/api/v1/geospatial/matrices/${matrixId}`, {
    headers: {
      'X-User-Id': userId
    }
  });
  return response.data;
};

module.exports = {
  submitLocations,
  getLocation,
  createLocationSet,
  getLocationSet,
  generateMatrix,
  getMatrix
};
