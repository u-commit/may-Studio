import test from 'node:test';
import assert from 'node:assert/strict';
import { getItem, getJSON, resetMemoryStorage, setItem, setJSON } from './storage.js';

test('uses in-memory storage when window is unavailable', () => {
  resetMemoryStorage();
  assert.equal(setItem('key', 'value'), true);
  assert.equal(getItem('key'), 'value');
  assert.equal(setJSON('json', { count: 2 }), true);
  assert.deepEqual(getJSON('json', {}), { count: 2 });
});

test('returns the requested fallback for malformed JSON', () => {
  resetMemoryStorage();
  setItem('bad', '{no json');
  assert.deepEqual(getJSON('bad', []), []);
});
