const test = require('node:test');
const assert = require('node:assert/strict');
const geospatialClient = require('../src/clients/geospatialClient');

test('geospatial client fails closed when GEOSPATIAL_SERVICE_URL is missing', async () => {
  const originalUrl = process.env.GEOSPATIAL_SERVICE_URL;
  delete process.env.GEOSPATIAL_SERVICE_URL;

  try {
    await assert.rejects(
      async () => geospatialClient.submitLocations('user-uuid', []),
      /GEOSPATIAL_SERVICE_URL environment variable is not configured/
    );
  } finally {
    if (originalUrl) {
      process.env.GEOSPATIAL_SERVICE_URL = originalUrl;
    }
  }
});
