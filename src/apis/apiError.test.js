import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeApiError } from './apiError.js';

test('normalizes timeout, network, client and cancellation failures', () => {
  assert.equal(normalizeApiError({ code: 'ECONNABORTED' }).code, 'timeout');
  assert.equal(normalizeApiError({ message: 'offline' }).code, 'network');
  assert.equal(normalizeApiError({ response: { status: 404, data: { message: 'Không có' } } }).message, 'Không có');
  assert.equal(normalizeApiError({ name: 'CanceledError' }).code, 'cancelled');
});
