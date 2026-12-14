import axios from 'axios';
import type { ShipmentDetailsResponse } from '../../../shared/api/endpoints/checkoutApi';
import { getShipmentStatusLabel } from "../../../shared/utils/statusMapper";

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

export const paymentMethodLabel = (method?: string | number, provider?: string) => {
  const value = String(method ?? provider ?? '').trim().toUpperCase();
  if (value === '1' || value === 'COD' || value === 'CASHONDELIVERY') return 'Thanh toán khi nhận hàng (COD)';
  if (value === '2' || value === 'ONLINE' || value === 'VNPAY') return 'Thanh toán online (VNPAY)';
  return 'Chưa cập nhật';
};

export const paymentStatusLabel = (status?: string | number) => {
  const value = String(status ?? '').trim().toUpperCase();
  if (value === '1' || value === 'PENDING') return 'Chờ thanh toán';
  if (value === '2' || value === 'PAID') return 'Đã thanh toán';
  if (value === '3' || value === 'FAILED') return 'Thất bại';
  if (value === '4' || value === 'EXPIRED') return 'Hết hạn';
  if (value === '5' || value === 'REFUNDED') return 'Đã hoàn tiền';
  return status ? String(status) : 'Chưa cập nhật';
};

export const isPaymentPaid = (status?: string | number) => ['2', 'PAID'].includes(String(status ?? '').trim().toUpperCase());

export const paymentStatusStyle = (status?: string | number) => {
  const value = String(status ?? '').trim().toUpperCase();
  if (value === '1' || value === 'PENDING') return 'bg-amber-50 text-amber-700 ring-amber-200';
  if (value === '2' || value === 'PAID') return 'bg-emerald-50 text-emerald-700 ring-emerald-200';
  if (value === '3' || value === 'FAILED') return 'bg-red-50 text-red-700 ring-red-200';
  if (value === '4' || value === 'EXPIRED') return 'bg-slate-100 text-slate-700 ring-slate-200';
  if (value === '5' || value === 'REFUNDED') return 'bg-violet-50 text-violet-700 ring-violet-200';
  return 'bg-slate-100 text-slate-700 ring-slate-200';
};

export const formatStatus = (value?: string) => {
  if (!value) return 'Chưa cập nhật';
  const label = getShipmentStatusLabel(value);
  return label === value ? value.replace(/([a-z])([A-Z])/g, '$1 $2').replaceAll('_', ' ') : label;
};

export const errorMessage = (error: unknown) => {
  if (axios.isAxiosError<{ detail?: string; message?: string }>(error)) {
    return error.response?.data?.detail || error.response?.data?.message ||
      (error.response ? `Không thể tải thông tin đơn hàng (HTTP ${error.response.status}).` : 'Không thể kết nối để tải thông tin đơn hàng.');
  }
  return error instanceof Error ? error.message : 'Không thể tải thông tin đơn hàng.';
};

export const isNotFound = (error: unknown) => axios.isAxiosError(error) && error.response?.status === 404;

export const getShipmentDate = (shipment: ShipmentDetailsResponse) =>
  shipment.expectedDeliveryDate ??
  shipment.estimatedDeliveryDate ??
  shipment.expectedDeliveryAt;

export const getShipmentHistoryDate = (history: NonNullable<ShipmentDetailsResponse['statusHistories']>[number]) =>
  history.occurredAt ?? history.createdAt ?? history.timestamp;

export const getShipmentHistoryStatus = (history: NonNullable<ShipmentDetailsResponse['statusHistories']>[number]) =>
  history.internalStatus ?? history.status ?? history.providerStatus;
