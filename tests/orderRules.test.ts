import assert from 'node:assert/strict';
import { test } from 'node:test';
import { orderTransitions, canCancelOrder, isCodPayment, isPaymentPaid, isPaymentPending, paymentMethodLabel, paymentStatusLabel, addressText, customerName } from '../src/features/admin/orders/orderHelpers.ts';
import type { OrderDetailsResponse } from '../src/shared/api/dto/checkout.dto.ts';
import { allowedOrderTransitions, validateOrderCancellation, validateOrderStatusChange } from '../src/features/admin/orders/orderHelpers.ts';

test('warehouse staff retain only packing; managers retain completion eligibility', () => {
  assert.deepEqual(allowedOrderTransitions('Confirmed', false).map((item) => item.value), ['Packing']);
  assert.deepEqual(allowedOrderTransitions('Packing', false), []);
  assert.ok(validateOrderStatusChange('Delivered', 'Completed', '', false, [{ status: 'Paid' }]));
  assert.ok(validateOrderStatusChange('Delivered', 'Completed', '', true, []));
  assert.equal(validateOrderStatusChange('Delivered', 'Completed', '', true, [{ status: 2 }]), null);
  assert.ok(validateOrderStatusChange('Delivered', 'Completed', '', true, [{ status: 'SUCCESS' }]));
});

test('status validation preserves exact target names, trimmed note limit and error precedence', () => {
  assert.ok(validateOrderStatusChange('Confirmed', 'packing', '', true, []));
  assert.equal(validateOrderStatusChange('Confirmed', 'Packing', ` ${'x'.repeat(2000)} `, true, []), null);
  assert.equal(validateOrderStatusChange('Confirmed', 'Packing', 'x'.repeat(2001), true, []), 'Ghi chú không được vượt quá 2000 ký tự.');
  assert.equal(validateOrderStatusChange('Confirmed', 'Completed', 'x'.repeat(2001), true, []), 'Trạng thái được chọn không hợp lệ với trạng thái đơn hiện tại.');
});

test('cancellation requires a trimmed reason and preserves 1000-character limit', () => {
  assert.equal(validateOrderCancellation('Confirmed', ` ${'x'.repeat(1000)} `), null);
  assert.ok(validateOrderCancellation('Confirmed', 'x'.repeat(1001)));
  assert.ok(validateOrderCancellation('Confirmed', '  '));
  assert.equal(validateOrderCancellation('Delivered', ''), 'Chỉ có thể hủy đơn đang chờ thanh toán hoặc đã xác nhận.');
});

test('admin order transitions preserve the original preparation and completion rules', () => {
  for (const [status, expected] of [
    ['PENDING_PAYMENT', ['Confirmed']], ['Confirmed', ['Packing']],
    ['PACKING', ['ReadyToShip']], ['Delivered', ['Completed']],
    ['ReadyToShip', []], ['Shipped', []], ['Cancelled', []], ['Completed', []],
  ] as const) assert.deepEqual(orderTransitions(status).map((item) => item.value), expected);
  assert.deepEqual(orderTransitions(1).map((item) => item.value), ['Confirmed']);
});

test('cancellation remains limited to pending payment and confirmed orders', () => {
  for (const status of ['PENDING_PAYMENT', 'Confirmed', 1, 2]) assert.equal(canCancelOrder(status), true);
  for (const status of ['Packing', 'Delivered', 'Completed', 'Cancelled', undefined]) assert.equal(canCancelOrder(status), false);
});

test('order payment eligibility preserves numeric, nested and provider representations', () => {
  assert.equal(isPaymentPaid({ status: 2 }), true);
  assert.equal(isPaymentPaid({ payment: { status: 'Paid' } }), true);
  assert.equal(isPaymentPending({ status: ' PENDING ' }), true);
  assert.equal(isPaymentPaid({ status: 'SUCCESS' }), false);
  assert.equal(isCodPayment({ paymentMethod: 'CashOnDelivery' }), true);
  assert.equal(isCodPayment({ provider: ' cod ' }), true);
  assert.equal(isCodPayment({ method: 'VNPAY' }), false);
  assert.equal(paymentMethodLabel({ method: 2 }), 'VNPAY');
  assert.equal(paymentStatusLabel(4), 'Hết hạn');
});

test('customer and address fallbacks retain legacy string and structured responses', () => {
  assert.equal(customerName({ id: 'order', customerName: 'Customer' }), 'Customer');
  assert.equal(customerName({ id: 'order' }), 'Khách hàng');
  const address = { id: 'address', recipientName: 'Receiver', phone: '', streetAddress: 'Street', ward: 'Ward', district: 'District', province: 'Province' };
  assert.equal(customerName({ id: 'order', shippingAddress: address } as OrderDetailsResponse), 'Receiver');
  assert.equal(addressText(address), 'Street, Ward, District, Province');
  assert.equal(addressText('Legacy address'), 'Legacy address');
  assert.equal(addressText(), '—');
});
