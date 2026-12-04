const test = require('node:test');
const assert = require('node:assert/strict');
const optimizationClient = require('../src/clients/optimizationClient');

test('optimization client fails closed when OPTIMIZATION_SERVICE_URL is missing', async () => {
  const originalUrl = process.env.OPTIMIZATION_SERVICE_URL;
  delete process.env.OPTIMIZATION_SERVICE_URL;

  try {
    await assert.rejects(
      async () => optimizationClient.getOptimizationRun('user-uuid', 'run-uuid'),
      /OPTIMIZATION_SERVICE_URL environment variable is not configured/
    );
  } finally {
    if (originalUrl) {
      process.env.OPTIMIZATION_SERVICE_URL = originalUrl;
    }
  }
});
