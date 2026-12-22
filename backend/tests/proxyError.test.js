import assert from 'node:assert/strict';
import test from 'node:test';
import { extractDetailMessage, forwardServiceError } from '../src/utils/proxyError.js';

test('extractDetailMessage handles FastAPI 422 validation array', () => {
  const msg = extractDetailMessage(
    { detail: [{ loc: ['body', 'route'], msg: 'Field required' }] },
    'Fallback'
  );
  assert.equal(msg, 'route: Field required');
});

test('extractDetailMessage handles object and string details', () => {
  assert.equal(extractDetailMessage({ detail: 'Bad request' }, 'Fallback'), 'Bad request');
  assert.equal(extractDetailMessage({ detail: { message: 'Nested msg' } }, 'Fallback'), 'Nested msg');
  assert.equal(extractDetailMessage({}, 'Fallback'), 'Fallback');
});

test('forwardServiceError returns normalized error JSON for downstream error and 502 fallback', () => {
  const makeRes = () => {
    const out = { statusCode: null, body: null };
    return {
      out,
      status(code) {
        out.statusCode = code;
        return this;
      },
      json(payload) {
        out.body = payload;
        return this;
      },
    };
  };

  const res422 = makeRes();
  forwardServiceError(
    res422,
    { response: { status: 422, data: { detail: [{ loc: ['body', 'metrics'], msg: 'Invalid' }] } } },
    'INTELLIGENCE_ERROR',
    'Fallback'
  );
  assert.equal(res422.out.statusCode, 422);
  assert.equal(res422.out.body.error.code, 'INTELLIGENCE_ERROR');
  assert.equal(res422.out.body.error.message, 'metrics: Invalid');

  const res502 = makeRes();
  forwardServiceError(res502, new Error('ECONNREFUSED'), 'INTELLIGENCE_ERROR', 'Unavailable');
  assert.equal(res502.out.statusCode, 502);
  assert.equal(res502.out.body.error.code, 'SERVICE_UNAVAILABLE');
  assert.equal(res502.out.body.error.message, 'Unavailable');
});
