import axios from 'axios';

import type { PaymentOrderResponse } from '../../../shared/api/endpoints/checkoutApi';
import { getOrderStatusKey, getOrderStatusLabel } from '../../../shared/utils/statusMapper.ts';

export const formatCurrency = (value?: number) =>
  value === undefined
    ? '—'
    : new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(value);

export const formatDate = (value?: string) => {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? '—'
    : new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
};

export const getApiError = (error: unknown) => {
  if (axios.isAxiosError<{ detail?: string; message?: string }>(error)) {
    return error.response?.data?.detail ||
      error.response?.data?.message ||
      'Yêu cầu chưa hoàn tất. Vui lòng thử lại.';
  }
  return error instanceof Error ? error.message : 'Không thể kết nối đến máy chủ.';
};

export const normalizeStatus = (status?: string | number) => String(status ?? '').toUpperCase();

export const orderStatusLabel = (status?: string | number) =>
  status === undefined || status === null ? '—' : getOrderStatusLabel(status);

export const isPaid = (status?: string | number) => ['2', 'PAID', 'SUCCESS', 'COMPLETED'].includes(normalizeStatus(status));

export const isPending = (status?: string | number) => ['1', 'PENDING'].includes(normalizeStatus(status));

export const statusLabel = (status?: string | number) => {
  const value = normalizeStatus(status);
  if (value === '1' || value === 'PENDING') return 'Chờ thanh toán';
  if (isPaid(status)) return 'Đã thanh toán';
  if (value === '3' || value === 'FAILED') return 'Thanh toán thất bại';
  if (value === '4' || value === 'EXPIRED') return 'Thanh toán hết hạn';
  if (value === '5' || value === 'REFUNDED') return 'Đã hoàn trả';
  if (value === 'CANCELLED') return 'Đã hủy';
  return status || 'Chưa cập nhật';
};

export const statusStyle = (status?: string | number) => {
  const value = normalizeStatus(status);
  if (isPaid(status)) return 'bg-emerald-50 text-emerald-700';
  if (value === '1' || value === 'PENDING') return 'bg-amber-50 text-amber-700';
  if (value === '3' || value === 'FAILED' || value === 'CANCELLED') return 'bg-red-50 text-red-700';
  if (value === '4' || value === 'EXPIRED') return 'bg-slate-100 text-slate-700';
  if (value === '5' || value === 'REFUNDED') return 'bg-violet-50 text-violet-700';
  return 'bg-slate-100 text-slate-700';
};

export const isCod = (payment: PaymentOrderResponse) => {
  const method = String(payment.method ?? payment.paymentMethod ?? '').toUpperCase();
  return method === 'COD' || method === '1' || String(payment.provider ?? '').toUpperCase() === 'COD';
};

export const canConfirmCod = (payment: PaymentOrderResponse) =>
  Boolean(payment.id) && isCod(payment) && isPending(payment.status) && getOrderStatusKey(payment.orderStatus) === 'DELIVERED';

export const noPayments: PaymentOrderResponse[] = [];

export const methodLabel = (payment: PaymentOrderResponse) => {
  if (isCod(payment)) return 'Thanh toán khi nhận hàng (COD)';
  const method = String(payment.method ?? payment.paymentMethod ?? payment.provider ?? '').toUpperCase();
  if (method === 'ONLINE' || method === 'VNPAY' || method === '2') return 'Thanh toán trực tuyến (VNPAY)';
  return String(payment.method ?? payment.paymentMethod ?? '—');
};
