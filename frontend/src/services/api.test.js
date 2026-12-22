import { describe, it, expect } from 'vitest';
import { getErrorMessage } from './api.js';

describe('getErrorMessage', () => {
  it('returns plain string error messages', () => {
    const err = { response: { data: { error: { message: 'Service down' } } } };
    expect(getErrorMessage(err)).toBe('Service down');
  });

  it('formats FastAPI 422 validation detail arrays into a readable string', () => {
    const err = {
      response: {
        data: {
          detail: [
            { type: 'missing', loc: ['body', 'route'], msg: 'Field required' },
            { type: 'missing', loc: ['body', 'depot_id'], msg: 'Field required' },
          ],
        },
      },
    };
    const msg = getErrorMessage(err);
    expect(typeof msg).toBe('string');
    expect(msg).toContain('route: Field required');
    expect(msg).toContain('depot_id: Field required');
  });

  it('formats nested error.message arrays or objects safely', () => {
    const err = {
      response: {
        data: {
          error: {
            message: [{ loc: ['body', 'locations'], msg: 'Input should be a valid list' }],
          },
        },
      },
    };
    const msg = getErrorMessage(err);
    expect(typeof msg).toBe('string');
    expect(msg).toContain('locations: Input should be a valid list');
  });

  it('falls back when no error detail exists', () => {
    expect(getErrorMessage({}, 'Fallback')).toBe('Fallback');
  });
});
