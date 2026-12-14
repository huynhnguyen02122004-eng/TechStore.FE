import axios from 'axios';
import { httpClient } from '../httpClient';
import type {
  NotificationPage,
  NotificationUnreadCount,
} from '../dto/notifications.dto';

const notificationsPath = '/notifications';

const withToken = (token: string, signal?: AbortSignal) => ({
  headers: { Authorization: `Bearer ${token}` },
  signal,
});

export const notificationsApi = {
  list: async (
    token: string,
    pageNumber = 1,
    pageSize = 20,
    unreadOnly = false,
    signal?: AbortSignal,
  ) => {
    const { data } = await httpClient.get<NotificationPage>(notificationsPath, {
      ...withToken(token, signal),
      params: {
        pageNumber: Math.max(1, pageNumber),
        pageSize: Math.min(100, Math.max(1, pageSize)),
        unreadOnly,
      },
    });
    return data;
  },

  unreadCount: async (token: string, signal?: AbortSignal) => {
    const { data } = await httpClient.get<NotificationUnreadCount>(
      `${notificationsPath}/unread-count`,
      withToken(token, signal),
    );
    return data;
  },

  markRead: async (token: string, notificationId: string, signal?: AbortSignal) => {
    await httpClient.patch(
      `${notificationsPath}/${encodeURIComponent(notificationId)}/read`,
      undefined,
      withToken(token, signal),
    );
  },

  markAllRead: async (token: string, signal?: AbortSignal) => {
    await httpClient.post(
      `${notificationsPath}/read-all`,
      undefined,
      withToken(token, signal),
    );
  },
};

export function getNotificationError(error: unknown, fallback: string): string {
  if (!axios.isAxiosError(error)) {
    return error instanceof Error ? error.message : fallback;
  }

  const status = error.response?.status;
  if (status === 400) return 'Tham số thông báo không hợp lệ.';
  if (status === 401) return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';
  if (status === 403) return 'Tài khoản không còn quyền quản trị thông báo.';
  if (status === 404) return 'Không tìm thấy thông báo. Danh sách đang được làm mới.';

  const data = error.response?.data;
  if (data && typeof data === 'object') {
    const problem = data as {
      detail?: unknown;
      title?: unknown;
      message?: unknown;
      errors?: Record<string, unknown>;
    };
    if (typeof problem.detail === 'string' && problem.detail.trim()) return problem.detail;
    if (typeof problem.message === 'string' && problem.message.trim()) return problem.message;
    if (typeof problem.title === 'string' && problem.title.trim()) return problem.title;
    for (const value of Object.values(problem.errors ?? {})) {
      if (typeof value === 'string' && value.trim()) return value;
      if (Array.isArray(value)) {
        const firstMessage = value.find((item) => typeof item === 'string' && item.trim());
        if (typeof firstMessage === 'string') return firstMessage;
      }
    }
  }

  if (!error.response) return 'Không thể kết nối máy chủ. Vui lòng kiểm tra mạng.';
  return fallback;
}
