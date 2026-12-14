import axios from 'axios';
import type { AdminUser, UserRole, UserStatus } from "../../../shared/api/dto/users.dto";

export const roles: UserRole[] = ['CUSTOMER', 'WAREHOUSE_STAFF', 'SHIPPER', 'ADMIN', 'OWNER'];

export const statusOptions: { value: UserStatus; label: string }[] = [
  { value: 1, label: 'Đang hoạt động' },
  { value: 2, label: 'Khóa tài khoản' },
];

export const roleLabels: Record<UserRole, string> = {
  CUSTOMER: 'Khách hàng',
  WAREHOUSE_STAFF: 'Nhân viên kho',
  SHIPPER: 'Nhân viên giao hàng',
  ADMIN: 'Quản trị viên',
  OWNER: 'Chủ cửa hàng',
};

export const inputClass = 'mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100';

export const buttonClass = 'inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white transition hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50';

export const statusLabel = (status: number) => statusOptions.find((item) => item.value === status)?.label ?? `Trạng thái ${status}`;

export const statusClass = (status: number) => status === 1
  ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
  : status === 2
    ? 'bg-red-50 text-red-700 ring-red-200'
    : 'bg-slate-100 text-slate-600 ring-slate-200';

export const formatDate = (value?: string) => {
  if (!value) return 'Chưa đăng nhập';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Chưa đăng nhập' : new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
};

export const getError = (error: unknown) => {
  if (axios.isAxiosError<{ detail?: string; message?: string; errors?: Record<string, string[]> }>(error)) {
    const validation = Object.values(error.response?.data?.errors ?? {}).flat().join(' ');
    return validation || error.response?.data?.detail || error.response?.data?.message || (error.response?.status === 403
      ? 'Bạn không có quyền thực hiện thao tác này.'
      : error.response ? `Máy chủ trả về lỗi ${error.response.status}. Vui lòng thử lại.` : 'Không thể kết nối đến máy chủ. Vui lòng thử lại.');
  }
  return error instanceof Error ? error.message : 'Đã xảy ra lỗi. Vui lòng thử lại.';
};

export interface StatusTarget {
  user: AdminUser;
  status: UserStatus;
}
