import axios from 'axios';
import type { ChangePasswordRequest } from "../../../shared/api/dto/profile.dto";

export const emptyPassword: ChangePasswordRequest = {
  currentPassword: '',
  newPassword: '',
  confirmNewPassword: '',
};

export const getApiError = (error: unknown) => {
  if (axios.isAxiosError<{ detail?: string; message?: string; errors?: Record<string, string[]> }>(error)) {
    const validation = Object.values(error.response?.data?.errors ?? {}).flat().join(' ');
    return validation || error.response?.data?.detail || error.response?.data?.message || (error.response
      ? `Máy chủ trả về lỗi ${error.response.status}. Vui lòng thử lại.`
      : 'Không thể kết nối đến máy chủ. Vui lòng thử lại.');
  }
  return error instanceof Error ? error.message : 'Đã xảy ra lỗi. Vui lòng thử lại.';
};

export const formatDate = (value?: string) => {
  if (!value) return 'Chưa có thông tin';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Chưa có thông tin' : new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
};

export const inputClass = 'mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100';

export const submitClass = 'inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60';
