import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildShippingFeeRequest } from '../src/features/storefront/checkout/shippingFeeRequest.ts';
import type { NewShippingAddress } from '../src/shared/api/endpoints/checkoutApi.ts';

const address: NewShippingAddress = {
  recipientName: '  Nguyễn An  ',
  phone: ' 0900000000 ',
  province: ' Hà Nội ',
  provinceCode: '01',
  district: ' Ba Đình ',
  districtCode: '001',
  ward: ' Phúc Xá ',
  wardCode: '00001',
  streetAddress: ' 12 Điện Biên Phủ ',
};

test('shipping fee request keeps saved-address payload and trimmed note', () => {
  assert.deepEqual(buildShippingFeeRequest({
    cartReady: true,
    itemCount: 1,
    useNewAddress: false,
    selectedAddressId: 'address-1',
    newAddress: address,
    note: '  Giao buổi sáng  ',
  }), {
    addressId: 'address-1',
    shippingAddress: null,
    note: 'Giao buổi sáng',
  });
});

test('shipping fee request trims new-address fields and preserves division codes', () => {
  assert.deepEqual(buildShippingFeeRequest({
    cartReady: true,
    itemCount: 2,
    useNewAddress: true,
    selectedAddressId: '',
    newAddress: address,
    note: '  ',
  }), {
    addressId: null,
    shippingAddress: {
      receiverName: 'Nguyễn An',
      receiverPhone: '0900000000',
      province: 'Hà Nội',
      provinceCode: '01',
      district: 'Ba Đình',
      districtCode: '001',
      ward: 'Phúc Xá',
      wardCode: '00001',
      addressLine: '12 Điện Biên Phủ',
    },
    note: '',
  });
});

test('shipping fee request is unavailable without cart, complete address, and division codes', () => {
  const input = {
    cartReady: true,
    itemCount: 1,
    useNewAddress: true,
    selectedAddressId: '',
    newAddress: address,
    note: '',
  };
  assert.equal(buildShippingFeeRequest({ ...input, cartReady: false }), null);
  assert.equal(buildShippingFeeRequest({ ...input, itemCount: 0 }), null);
  assert.equal(buildShippingFeeRequest({
    ...input,
    newAddress: { ...address, wardCode: undefined },
  }), null);
  assert.equal(buildShippingFeeRequest({
    ...input,
    newAddress: { ...address, streetAddress: '   ' },
  }), null);
});
