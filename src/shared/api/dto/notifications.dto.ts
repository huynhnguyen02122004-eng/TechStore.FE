export type NotificationType = 'ORDER_CREATED' | 'CHAT_SUPPORT_REQUESTED' | 'GOODS_RECEIPT_PENDING_APPROVAL' | string;

export interface NotificationItem {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  entityType: string;
  entityId: string;
  createdAt: string;
  readAt: string | null;
}

export interface NotificationPage {
  items: NotificationItem[];
  pageNumber: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

export interface NotificationUnreadCount {
  unreadCount: number;
}

export interface NotificationsChanged {
  reason: string;
}
