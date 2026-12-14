import axios from 'axios';

import type { OrderDetailsResponse, ShipmentDetailsResponse, ShipmentRequiredNote, ShipmentStatus } from '../../../shared/api/endpoints/checkoutApi';

export type EditableShipmentStatus = Exclude<ShipmentStatus, 'Cancelled'>;

export type ShipmentRow = ShipmentDetailsResponse & {
  id: string;
  orderId: string;
};

export const requiredNotes: Array<{ value: ShipmentRequiredNote; label: string }> = [
  { value: 'KHONGCHOXEMHANG', label: 'Không cho xem hàng' },
  { value: 'CHOXEMHANGKHONGTHU', label: 'Cho xem hàng, không thử' },
  { value: 'CHOTHUHANG', label: 'Cho thử hàng' },
];

export const getError = (error: unknown) => {
  if (axios.isAxiosError<{ detail?: string; message?: string; title?: string }>(error)) {
    const status = error.response?.status;
    const detail = error.response?.data?.detail || error.response?.data?.message || error.response?.data?.title;
    if (detail) return status ? `${detail} (HTTP ${status})` : detail;
    if (status) return `Yêu cầu thất bại (HTTP ${status}).`;
    return 'Không thể kết nối đến máy chủ.';
  }
  return error instanceof Error ? error.message : 'Không thể kết nối đến máy chủ.';
};

export const formatDate = (value?: string) => {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? '—'
    : new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
};

export const formatMoney = (value?: number) =>
  typeof value === 'number' ? new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value) : '—';

export const addressText = (address?: OrderDetailsResponse['shippingAddress']) => {
  if (!address) return '—';
  if (typeof address === 'string') return address;
  return [address.streetAddress, address.ward, address.district, address.province].filter(Boolean).join(', ');
};

export const parseDimension = (value: string, label: string): number | null => {
  if (!value.trim()) return null;
  const dimension = Number(value);
  if (!Number.isInteger(dimension) || dimension < 1 || dimension > 200) {
    throw new Error(`${label} phải là số nguyên từ 1 đến 200 cm.`);
  }
  return dimension;
};
