import axios from 'axios';
import type { NewShippingAddress } from '../../../shared/api/endpoints/checkoutApi';

export const formatCurrency = (value: number) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(value);

export const emptyAddress: NewShippingAddress = {
  recipientName: '',
  phone: '',
  province: '',
  district: '',
  ward: '',
  streetAddress: '',
};

export const getApiError = (error: unknown) => {
  if (axios.isAxiosError<{ detail?: string; message?: string }>(error)) {
    return error.response?.data?.detail || error.response?.data?.message ||
      (error.response ? `Yêu cầu chưa hoàn tất (HTTP ${error.response.status}). Vui lòng thử lại.` : 'Không thể kết nối đến máy chủ. Vui lòng thử lại.');
  }
  return 'Không thể kết nối đến dịch vụ đặt hàng. Vui lòng thử lại.';
};
