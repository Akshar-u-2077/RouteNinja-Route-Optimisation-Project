const test = require('node:test');
const assert = require('node:assert/strict');
const intelligenceClient = require('../src/clients/intelligenceClient');

test('intelligence client fails closed when INTELLIGENCE_SERVICE_URL is missing', async () => {
  const originalUrl = process.env.INTELLIGENCE_SERVICE_URL;
  delete process.env.INTELLIGENCE_SERVICE_URL;

  try {
    await assert.rejects(
      async () => intelligenceClient.getCompleteSelectedRoute('user-uuid', 'route-uuid'),
      /INTELLIGENCE_SERVICE_URL environment variable is not configured/
    );
  } finally {
    if (originalUrl) {
      process.env.INTELLIGENCE_SERVICE_URL = originalUrl;
    }
  }
});
