import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getAuthErrorResponse } from '../src/features/storefront/auth/authErrors.ts';

test('login and registration retain server status/detail while network errors have no response', () => {
  for (const status of [400, 401, 404, 409, 500]) {
    const response = { status, data: { detail: 'Server message' } };
    assert.equal(getAuthErrorResponse({ response }), response);
  }
  for (const error of [new Error('Network'), null, undefined, 'failure', { response: null }]) {
    assert.equal(getAuthErrorResponse(error), null);
  }
});
