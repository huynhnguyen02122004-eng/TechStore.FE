import axios from 'axios';
import type { NewShippingAddress, ShippingAddress } from '../../../shared/api/endpoints/checkoutApi';

export const emptyAddress: NewShippingAddress = {
  recipientName: '',
  phone: '',
  province: '',
  district: '',
  ward: '',
  streetAddress: '',
  isDefault: false,
};

export const getApiError = (error: unknown) => {
  if (axios.isAxiosError<{ detail?: string; message?: string; errors?: Record<string, string[]> }>(error)) {
    const validation = Object.values(error.response?.data?.errors ?? {}).flat().join(' ');
    return validation || error.response?.data?.detail || error.response?.data?.message || (error.response
      ? `Máy chủ trả về lỗi ${error.response.status}. Vui lòng thử lại.`
      : 'Không thể kết nối đến máy chủ. Vui lòng thử lại.');
  }
  return error instanceof Error ? error.message : 'Không thể kết nối đến máy chủ. Vui lòng thử lại.';
};

export const toAddressForm = (address: ShippingAddress): NewShippingAddress => ({
  recipientName: address.recipientName,
  phone: address.phone,
  province: address.province,
  provinceCode: address.provinceCode,
  district: address.district,
  districtCode: address.districtCode,
  ward: address.ward,
  wardCode: address.wardCode,
  streetAddress: address.streetAddress,
  isDefault: Boolean(address.isDefault),
});
