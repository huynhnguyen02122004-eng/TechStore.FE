import axios from 'axios';
import type { OrderDetailsResponse, PaymentOrderResponse, ShippingAddress } from '../../../shared/api/dto/checkout.dto.ts';
import { getOrderStatusKey, getOrderStatusLabel, orderStatusOptions } from '../../../shared/utils/statusMapper.ts';

export const PAGE_SIZE = 10;

export const statusOptions = orderStatusOptions;
export const normalizeOrderStatus = getOrderStatusKey;
export const statusLabel = getOrderStatusLabel;

export const historyStatusLabel = (status?: string | number) =>
  status ? getOrderStatusLabel(status) : '—';

export const statusTransitions: Record<string, string[]> = {
  PENDINGPAYMENT: ['Confirmed'],
  CONFIRMED: ['Packing'],
  PACKING: ['ReadyToShip'],
  DELIVERED: ['Completed'],
};

export const orderTransitions = (status?: string | number) =>
  (statusTransitions[normalizeOrderStatus(status) ?? ''] ?? []).map((value) => ({
    value,
    label: statusOptions.find((option) => normalizeOrderStatus(option.value) === normalizeOrderStatus(value))?.label ?? value,
  }));

export const canCancelOrder = (status?: string | number) => ['PENDINGPAYMENT', 'CONFIRMED'].includes(normalizeOrderStatus(status));

export const allowedOrderTransitions = (status: string | number | undefined, canManage: boolean) =>
  orderTransitions(status).filter((option) => canManage || option.value === 'Packing');

export function validateOrderCancellation(status: string | number | undefined, reason: string): string | null {
  if (!canCancelOrder(status)) return 'Chỉ có thể hủy đơn đang chờ thanh toán hoặc đã xác nhận.';
  if (!reason.trim() || reason.trim().length > 1000) return 'Lý do hủy phải có từ 1 đến 1000 ký tự.';
  return null;
}

export function validateOrderStatusChange(status: string | number | undefined, nextStatus: string,
  note: string, canManage: boolean, payments: PaymentOrderResponse[]): string | null {
  if (!allowedOrderTransitions(status, canManage).some((transition) => transition.value === nextStatus)) {
    return 'Trạng thái được chọn không hợp lệ với trạng thái đơn hiện tại.';
  }
  if (note.trim().length > 2000) return 'Ghi chú không được vượt quá 2000 ký tự.';
  if (nextStatus === 'Completed' && !payments.some(isPaymentPaid)) {
    return 'Chỉ có thể hoàn tất đơn hàng sau khi xác nhận đã thanh toán.';
  }
  return null;
}

export const paymentStatusKey = (payment: PaymentOrderResponse) =>
  String(payment.status ?? payment.payment?.status ?? '').trim().toUpperCase();

export const isPaymentPaid = (payment: PaymentOrderResponse) => ['2', 'PAID'].includes(paymentStatusKey(payment));
export const isPaymentPending = (payment: PaymentOrderResponse) => ['1', 'PENDING'].includes(paymentStatusKey(payment));

export const isCodPayment = (payment: PaymentOrderResponse) => {
  const method = String(payment.method ?? payment.paymentMethod ?? '').trim().toUpperCase();
  return ['1', 'COD', 'CASHONDELIVERY'].includes(method) || payment.provider?.trim().toUpperCase() === 'COD';
};

export const formatCurrency = (value?: number) =>
  value === undefined
    ? '—'
    : new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(value);

export const paymentMethodLabel = (payment: PaymentOrderResponse) => {
  const method = String(payment.method ?? payment.paymentMethod ?? payment.provider ?? '').toUpperCase();
  if (method === 'COD' || method === '1') return 'COD';
  if (method === 'ONLINE' || method === 'VNPAY' || method === '2') return 'VNPAY';
  return method || '—';
};

export const paymentStatusLabel = (status?: string | number) => {
  const value = String(status ?? '').toUpperCase();
  if (value === 'PENDING' || value === '1') return 'Chờ thanh toán';
  if (value === 'PAID' || value === '2') return 'Đã thanh toán';
  if (value === 'FAILED' || value === '3') return 'Thất bại';
  if (value === 'EXPIRED' || value === '4') return 'Hết hạn';
  if (value === 'REFUNDED' || value === '5') return 'Đã hoàn tiền';
  return status ?? '—';
};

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

export const customerName = (order: OrderDetailsResponse) => {
  if (order.customerName) return order.customerName;
  if (typeof order.shippingAddress === 'object') return order.shippingAddress.recipientName;
  return 'Khách hàng';
};

export const addressText = (address?: ShippingAddress | string) => {
  if (!address) return '—';
  if (typeof address === 'string') return address;
  return [address.streetAddress, address.ward, address.district, address.province].filter(Boolean).join(', ');
};

