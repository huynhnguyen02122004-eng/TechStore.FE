import axios from 'axios';
import type { InventoryItem } from "../../../shared/api/dto/inventory.dto";

export const PAGE_SIZE = 20;

export const getError = (error: unknown) => {
  if (axios.isAxiosError<{ detail?: string; message?: string }>(error)) {
    return error.response?.data?.detail || error.response?.data?.message || 'Yêu cầu chưa hoàn tất.';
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

export const stockStatus = (item: InventoryItem) => {
  if (item.available === 0) return { label: 'Hết hàng', style: 'bg-red-50 text-red-700' };
  if (item.isLowStock) return { label: 'Sắp hết hàng', style: 'bg-amber-50 text-amber-700' };
  return { label: 'Còn hàng', style: 'bg-emerald-50 text-emerald-700' };
};
