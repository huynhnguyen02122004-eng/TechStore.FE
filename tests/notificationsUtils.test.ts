import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { NotificationItem } from '../src/shared/api/dto/notifications.dto.ts';
import { mergeRealtimeNotification, relativeNotificationTime } from '../src/features/admin/notifications/notificationUtils.ts';
import { isNotificationItem, isNotificationsChanged } from '../src/features/admin/notifications/notificationUtils.ts';

test('realtime payload guards require a complete notification and allow partial change signals', () => {
  assert.equal(isNotificationItem(notification), true);
  assert.equal(isNotificationItem({ ...notification, readAt: undefined }), false);
  assert.equal(isNotificationItem({ ...notification, entityId: 7 }), false);
  assert.equal(isNotificationItem(null), false);
  assert.equal(isNotificationsChanged({ reason: 'Read' }), true);
  assert.equal(isNotificationsChanged({ reason: 7 }), false);
});

const notification: NotificationItem = {
  id: 'notice-1',
  type: 'ORDER_CREATED',
  title: 'Có đơn hàng mới',
  body: 'Đơn hàng chờ thanh toán.',
  entityType: 'Order',
  entityId: 'order-1',
  createdAt: '2026-12-08T08:00:00Z',
  readAt: null,
};

test('a late realtime payload does not revert a read notification to unread', () => {
  const alreadyRead = { ...notification, readAt: '2026-12-08T08:05:00Z' };
  assert.equal(mergeRealtimeNotification(alreadyRead, notification).readAt, alreadyRead.readAt);
});

test('a valid realtime notification remains unread when there is no prior read state', () => {
  assert.equal(mergeRealtimeNotification(undefined, notification).readAt, null);
});

test('notification time formatting is safe for invalid backend timestamps', () => {
  assert.equal(relativeNotificationTime('not-a-date'), 'Thời gian không xác định');
});
