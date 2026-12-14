import assert from 'node:assert/strict';
import { test } from 'node:test';
import { validateReceipt } from '../src/features/admin/goods-receipts/receiptHelpers.ts';
import { canRequestReturn, returnActions, validQuantity, validCondition } from '../src/features/returns/returnHelpers.ts';

test('draft receipts reject duplicate variants, invalid quantities/costs and overflowing totals', () => {
  const line = { variantId: 'variant', quantity: 1, unitCost: 0 };
  const receipt = { supplierId: 'supplier', items: [line] };
  assert.equal(validateReceipt(receipt), null);
  assert.ok(validateReceipt({ ...receipt, items: [line, line] }));
  assert.ok(validateReceipt({ ...receipt, supplierId: '' }));
  assert.ok(validateReceipt({ ...receipt, items: [] }));
  for (const invalid of [{ quantity: 0 }, { quantity: 1.5 }, { quantity: 2147483648 }, { unitCost: -1 }, { unitCost: Infinity }, { quantity: 2, unitCost: Number.MAX_VALUE }]) {
    assert.ok(validateReceipt({ ...receipt, items: [{ ...line, ...invalid }] }));
  }
});

test('return availability and receipt transitions preserve backend-owned stock/refund boundaries', () => {
  assert.equal(canRequestReturn('Delivered'), true);
  assert.equal(canRequestReturn('Completed'), true);
  for (const status of ['Confirmed', 'Shipped', 'Cancelled', 'DELIVERED', undefined]) assert.equal(canRequestReturn(status), false);
  assert.deepEqual(returnActions.Requested, ['approve', 'reject']);
  assert.deepEqual(returnActions.Approved, ['markReturning', 'receive']);
  assert.deepEqual(returnActions.Returning, ['receive']);
  assert.deepEqual(returnActions.Received, ['complete']);
  assert.deepEqual(returnActions.Completed, []);
  assert.deepEqual(returnActions.Rejected, []);
  assert.equal(validQuantity(0, 0, 3), true);
  assert.equal(validQuantity(4, 0, 3), false);
  assert.equal(validQuantity(1.5, 0, 3), false);
  assert.equal(validCondition(' OPENED '), true);
  assert.equal(validCondition(' '), false);
  assert.equal(validCondition('x'.repeat(51)), false);
});
