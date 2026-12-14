import type { NotificationItem, NotificationsChanged } from '../../../shared/api/dto/notifications.dto';

export function mergeRealtimeNotification(
  current: NotificationItem | undefined,
  incoming: NotificationItem,
): NotificationItem {
  return {
    ...incoming,
    readAt: current?.readAt ?? incoming.readAt,
  };
}

export function relativeNotificationTime(value: string, now = Date.now()): string {
  const timestamp = Date.parse(value);
  if (Number.isNaN(timestamp)) return 'Thời gian không xác định';

  const elapsedSeconds = Math.round((timestamp - now) / 1000);
  const formatter = new Intl.RelativeTimeFormat('vi', { numeric: 'auto' });
  if (Math.abs(elapsedSeconds) < 60) return formatter.format(elapsedSeconds, 'second');
  if (Math.abs(elapsedSeconds) < 3600) return formatter.format(Math.round(elapsedSeconds / 60), 'minute');
  if (Math.abs(elapsedSeconds) < 86400) return formatter.format(Math.round(elapsedSeconds / 3600), 'hour');
  if (Math.abs(elapsedSeconds) < 604800) return formatter.format(Math.round(elapsedSeconds / 86400), 'day');
  return new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium' }).format(timestamp);
}

export function fullNotificationTime(value: string): string {
  const timestamp = Date.parse(value);
  return Number.isNaN(timestamp)
    ? 'Thời gian không xác định'
    : new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium', timeStyle: 'short' }).format(timestamp);
}

export function isNotificationItem(value: unknown): value is NotificationItem {
  if (!value || typeof value !== 'object') return false;
  const item = value as Partial<NotificationItem>;
  return typeof item.id === 'string'
    && typeof item.type === 'string'
    && typeof item.title === 'string'
    && typeof item.body === 'string'
    && typeof item.entityType === 'string'
    && typeof item.entityId === 'string'
    && typeof item.createdAt === 'string'
    && (item.readAt === null || typeof item.readAt === 'string');
}

export function isNotificationsChanged(value: unknown): value is NotificationsChanged {
  return Boolean(value && typeof value === 'object' && typeof (value as NotificationsChanged).reason === 'string');
}
