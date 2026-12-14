import type { NewShippingAddress, ShippingFeeRequest } from '../../../shared/api/endpoints/checkoutApi';

interface ShippingFeeRequestInput {
  cartReady: boolean;
  itemCount: number;
  useNewAddress: boolean;
  selectedAddressId: string;
  newAddress: NewShippingAddress;
  note: string;
}

export function buildShippingFeeRequest({
  cartReady,
  itemCount,
  useNewAddress,
  selectedAddressId,
  newAddress,
  note,
}: ShippingFeeRequestInput): ShippingFeeRequest | null {
  if (!cartReady || itemCount === 0) return null;
  if (!useNewAddress && selectedAddressId) {
    return { addressId: selectedAddressId, shippingAddress: null, note: note.trim() };
  }
  if (!useNewAddress) return null;

  const hasAddressNames = [
    newAddress.recipientName,
    newAddress.phone,
    newAddress.province,
    newAddress.district,
    newAddress.ward,
    newAddress.streetAddress,
  ].every((value) => value.trim());
  const { provinceCode, districtCode, wardCode } = newAddress;
  if (!hasAddressNames || !provinceCode || !districtCode || !wardCode) return null;

  return {
    addressId: null,
    shippingAddress: {
      receiverName: newAddress.recipientName.trim(),
      receiverPhone: newAddress.phone.trim(),
      province: newAddress.province.trim(),
      provinceCode,
      district: newAddress.district.trim(),
      districtCode,
      ward: newAddress.ward.trim(),
      wardCode,
      addressLine: newAddress.streetAddress.trim(),
    },
    note: note.trim(),
  };
}
