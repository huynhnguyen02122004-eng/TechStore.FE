import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseDimension } from '../src/features/admin/shipments/shipmentHelpers.ts';
import { canConfirmCod, isPaid, methodLabel } from '../src/features/admin/payments/paymentHelpers.ts';

test('shipment dimensions keep optional blanks, integer 1–200cm limits and existing messages', () => {
  assert.equal(parseDimension('', 'Chiều dài'), null);
  assert.equal(parseDimension('  ', 'Chiều dài'), null);
  assert.equal(parseDimension(' 1 ', 'Chiều dài'), 1);
  assert.equal(parseDimension('200', 'Chiều cao'), 200);
  for (const value of ['0','201','1.5','NaN','Infinity','abc']) {
    assert.throws(() => parseDimension(value, 'Chiều rộng'), { message:'Chiều rộng phải là số nguyên từ 1 đến 200 cm.' });
  }
});

test('payment screen COD confirmation keeps delivered/pending/id/provider requirements', () => {
  const payment = { id:'payment', method:'COD', status:'Pending', orderStatus:'Delivered' };
  assert.equal(canConfirmCod(payment), true);
  for (const invalid of [{id:undefined},{method:'VNPAY'},{status:'Paid'},{orderStatus:'Shipped'}]) {
    assert.equal(canConfirmCod({...payment,...invalid}), false);
  }
  assert.equal(canConfirmCod({...payment,method:1,status:1,orderStatus:6}), true);
  assert.equal(canConfirmCod({...payment,method:'ONLINE',provider:'COD'}), true);
  assert.equal(methodLabel({method:2}), 'Thanh toán trực tuyến (VNPAY)');
  // This screen deliberately recognizes provider-style success aliases; Orders has narrower rules.
  assert.equal(isPaid('SUCCESS'), true);
  assert.equal(isPaid('COMPLETED'), true);
});
