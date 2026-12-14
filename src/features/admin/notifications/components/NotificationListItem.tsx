import { NotificationIcon } from "./NotificationIcon";

import { Circle } from "lucide-react";

import type { NotificationItem } from "../../../../shared/api/dto/notifications.dto";

import { fullNotificationTime, relativeNotificationTime } from "../notificationUtils";

interface Props {
  item: NotificationItem;
  markingIds: Set<string>;
  openNotification: (item: NotificationItem) => Promise<void>;
  markRead: (item: NotificationItem) => Promise<void>;
}

export function NotificationListItem({ item, markingIds, openNotification, markRead }: Props) {
  return (
    <li key={item.id} className={`border-b border-slate-100 px-3 py-3 ${item.readAt ? 'bg-white' : 'bg-blue-50/50'}`}>
      <div className="flex items-start gap-3">
        <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${item.readAt ? 'bg-slate-100 text-slate-500' : 'bg-blue-100 text-blue-700'}`}>
          <NotificationIcon item={item} />
        </span>
        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={() => void openNotification(item)}
            className="block w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <span className="flex items-start gap-2">
              <span className={`flex-1 text-sm leading-5 ${item.readAt ? 'font-medium text-slate-800' : 'font-bold text-slate-950'}`}>{item.title}</span>
              {!item.readAt && <Circle className="mt-1 h-2.5 w-2.5 shrink-0 fill-blue-600 text-blue-600" aria-label="Chưa đọc" />}
            </span>
            <span className="mt-1 block whitespace-pre-wrap break-words text-xs leading-5 text-slate-600">{item.body}</span>
            <time className="mt-2 block text-[11px] text-slate-400" dateTime={item.createdAt} title={fullNotificationTime(item.createdAt)}>
              {relativeNotificationTime(item.createdAt)}
            </time>
          </button>
          {!item.readAt && (
            <button
              type="button"
              disabled={markingIds.has(item.id)}
              onClick={() => void markRead(item)}
              className="mt-1 min-h-8 rounded px-2 text-[11px] font-semibold text-blue-700 hover:bg-blue-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:opacity-50"
            >
              {markingIds.has(item.id) ? 'Đang cập nhật…' : 'Đánh dấu đã đọc'}
            </button>
          )}
        </div>
      </div>
    </li>
  );
}
