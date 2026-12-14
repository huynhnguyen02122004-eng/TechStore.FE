import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dateQuery, presetRange, validRange } from '../src/features/admin/dashboard/dashboardUtils.ts';

test('presets use the Vietnam date even before UTC midnight', () => {
  const now = new Date('2026-12-04T18:00:00Z');
  assert.deepEqual(presetRange('today', now), { from: '2026-12-05', to: '2026-12-05' });
  assert.deepEqual(presetRange('week', now), { from: '2026-11-29', to: '2026-12-05' });
  assert.deepEqual(presetRange('month', now), { from: '2026-11-06', to: '2026-12-05' });
  assert.deepEqual(presetRange('year', now), { from: '2026-01-01', to: '2026-12-05' });
});

test('date presets cross month, leap-year and year boundaries', () => {
  assert.deepEqual(presetRange('week', new Date('2026-01-01T00:00:00Z')), { from: '2025-12-26', to: '2026-01-01' });
  assert.deepEqual(presetRange('month', new Date('2024-03-01T00:00:00Z')), { from: '2024-02-01', to: '2024-03-01' });
});

test('queries include the entire selected final day with an explicit offset', () => {
  assert.deepEqual(dateQuery({ from: '2026-12-01', to: '2026-12-05' }), {
    fromDate: '2026-12-01T00:00:00+07:00',
    toDate: '2026-12-05T23:59:59.9999999+07:00',
  });
});

test('same-day and valid leap-day ranges are allowed', () => {
  assert.equal(validRange({ from: '2026-12-05', to: '2026-12-05' }), true);
  assert.equal(validRange({ from: '2024-02-29', to: '2024-03-01' }), true);
});

test('reversed, missing and nonexistent calendar dates never produce requests', () => {
  for (const range of [
    { from: '2026-12-06', to: '2026-12-05' },
    { from: '', to: '2026-12-05' },
    { from: '2026-02-29', to: '2026-03-01' },
    { from: '2026-13-01', to: '2026-13-02' },
  ]) {
    assert.equal(validRange(range), false);
    assert.throws(() => dateQuery(range));
  }
});
