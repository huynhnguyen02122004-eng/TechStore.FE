import axios from 'axios';

export function apiError(error: unknown): string {
  if (axios.isAxiosError<{ detail?: string; message?: string; errors?: Record<string, string[]> }>(error)) {
    return error.response?.data?.detail || Object.values(error.response?.data?.errors ?? {}).flat().join(' ') || error.response?.data?.message || (error.response?.status === 403 ? 'Bạn không có quyền thực hiện thao tác này.' : 'Không thể tải dữ liệu từ máy chủ. Vui lòng thử lại.');
  }
  return error instanceof Error ? error.message : 'Đã xảy ra lỗi. Vui lòng thử lại.';
}

export function dateText(value?: string | null) {
  if (!value || Number.isNaN(Date.parse(value))) return '—';
  return new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}
