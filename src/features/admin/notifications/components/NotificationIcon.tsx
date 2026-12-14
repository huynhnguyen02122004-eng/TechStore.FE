import { Bell, Headset, Package, PackagePlus } from "lucide-react";
import type { NotificationItem } from "../../../../shared/api/dto/notifications.dto";

export function NotificationIcon({ item }: { item: NotificationItem }) {
  if (item.entityType.toLowerCase() === 'order' || item.type === 'ORDER_CREATED') {
    return <Package className="h-5 w-5" aria-hidden="true" />;
  }
  if (item.entityType.toLowerCase() === 'conversation' || item.type === 'CHAT_SUPPORT_REQUESTED') {
    return <Headset className="h-5 w-5" aria-hidden="true" />;
  }
  if (item.entityType.toLowerCase() === 'goodsreceipt') {
    return <PackagePlus className="h-5 w-5" aria-hidden="true" />;
  }
  return <Bell className="h-5 w-5" aria-hidden="true" />;
}
