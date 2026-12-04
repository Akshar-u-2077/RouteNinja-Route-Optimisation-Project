const test = require('node:test');
const assert = require('node:assert/strict');
const {
  camelToSnake,
  snakeToCamel
} = require('../src/adapters/canonicalCaseAdapter');

test('canonical case conversion preserves nested values and dates', () => {
  const createdAt = new Date('2026-12-04T10:00:00.000Z');
  const input = {
    userId: '550e8400-e29b-41d4-a716-446655440000',
    createdAt,
    routeMetrics: {
      totalDistanceKm: 12.5,
      feasible: true,
      nullableValue: null
    },
    locations: [
      { locationId: 'location-a', displayName: 'Depot' },
      { locationId: 'location-b', displayName: 'Stop' }
    ],
    already_snake: 'unchanged'
  };

  const snake = camelToSnake(input);
  const roundTrip = snakeToCamel(snake);

  assert.equal(snake.user_id, input.userId);
  assert.equal(snake.route_metrics.total_distance_km, 12.5);
  assert.equal(snake.route_metrics.feasible, true);
  assert.equal(snake.route_metrics.nullable_value, null);
  assert.equal(snake.locations[1].location_id, 'location-b');
  assert.equal(snake.created_at, createdAt);
  assert.equal(roundTrip.userId, input.userId);
  assert.equal(roundTrip.routeMetrics.totalDistanceKm, 12.5);
  assert.equal(roundTrip.locations[0].displayName, 'Depot');
  assert.equal(roundTrip.createdAt, createdAt);
});
