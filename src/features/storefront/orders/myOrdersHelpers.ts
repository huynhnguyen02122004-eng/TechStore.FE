import axios from 'axios';

export const formatCurrency = (value?: number) =>
  value === undefined
    ? '—'
    : new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(value);

export const formatDate = (value?: string) => {
  if (!value) return 'Ngày đặt hàng chưa có';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Ngày đặt hàng chưa có'
    : new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
};

export const paymentMethodLabel = (method?: string | number, provider?: string) => {
  const value = String(method ?? provider ?? '').trim().toUpperCase();
  if (value === '1' || value === 'COD' || value === 'CASHONDELIVERY') return 'Thanh toán khi nhận hàng (COD)';
  if (value === '2' || value === 'ONLINE' || value === 'VNPAY') return 'Thanh toán online (VNPAY)';
  return 'Chưa có thông tin thanh toán';
};

export const paymentStatusLabel = (status?: string | number) => {
  const value = String(status ?? '').trim().toUpperCase();
  if (value === '1' || value === 'PENDING') return 'Chờ thanh toán';
  if (value === '2' || value === 'PAID') return 'Đã thanh toán';
  if (value === '3' || value === 'FAILED') return 'Thất bại';
  if (value === '4' || value === 'EXPIRED') return 'Hết hạn';
  if (value === '5' || value === 'REFUNDED') return 'Đã hoàn tiền';
  return status ? String(status) : '';
};

export const paymentStatusStyles: Record<string, string> = {
  PENDING: 'bg-amber-50 text-amber-700 ring-amber-200',
  PAID: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  FAILED: 'bg-red-50 text-red-700 ring-red-200',
  EXPIRED: 'bg-slate-100 text-slate-700 ring-slate-200',
  REFUNDED: 'bg-violet-50 text-violet-700 ring-violet-200',
  '1': 'bg-amber-50 text-amber-700 ring-amber-200',
  '2': 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  '3': 'bg-red-50 text-red-700 ring-red-200',
  '4': 'bg-slate-100 text-slate-700 ring-slate-200',
  '5': 'bg-violet-50 text-violet-700 ring-violet-200',
};

export const getApiError = (error: unknown) => {
  if (axios.isAxiosError<{ detail?: string; message?: string }>(error)) {
    return error.response?.data?.detail || error.response?.data?.message || 'Không thể tải đơn hàng. Vui lòng thử lại.';
  }
  return error instanceof Error ? error.message : 'Không thể tải đơn hàng. Vui lòng thử lại.';
};
