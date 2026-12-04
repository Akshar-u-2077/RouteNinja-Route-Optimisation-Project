const test = require('node:test');
const assert = require('node:assert/strict');
const { canonicalCaseAdapter } = require('../src/adapters/canonicalCaseAdapter');

test('canonicalCaseAdapter converts request body to camelCase and response to snake_case', async () => {
  const req = {
    body: { preferred_algorithm: 'nearest_neighbor', display_preferences: { show_fuel: true } },
    params: { vehicle_id: '550e8400-e29b-41d4-a716-446655440000' }
  };

  let capturedJson;
  const res = {
    statusCode: 200,
    json: (data) => {
      capturedJson = data;
    }
  };

  const dummyController = (innerReq, innerRes) => {
    assert.equal(innerReq.body.preferredAlgorithm, 'nearest_neighbor');
    assert.equal(innerReq.body.displayPreferences.showFuel, true);
    innerRes.json({ message: 'Success', savedRoute: { savedRouteId: innerReq.params.vehicleId } });
  };

  const handler = canonicalCaseAdapter(dummyController);
  await handler(req, res, () => {});

  assert.equal(capturedJson.message, 'Success');
  assert.equal(capturedJson.saved_route.saved_route_id, '550e8400-e29b-41d4-a716-446655440000');
});
