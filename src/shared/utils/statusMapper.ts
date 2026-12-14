import type { ReturnStatus } from '../api/dto/returns.dto';
import type { ShipmentStatus } from '../api/dto/checkout.dto';

export const orderStatusOptions = [
  { value: '', label: 'Tất cả trạng thái' },
  { value: 'PENDING_PAYMENT', label: 'Chờ thanh toán' },
  { value: 'CONFIRMED', label: 'Đã xác nhận' },
  { value: 'PACKING', label: 'Đang đóng gói' },
  { value: 'READY_TO_SHIP', label: 'Chờ bàn giao' },
  { value: 'SHIPPED', label: 'Đang giao hàng' },
  { value: 'DELIVERED', label: 'Đã giao hàng' },
  { value: 'COMPLETED', label: 'Hoàn tất' },
  { value: 'CANCELLED', label: 'Đã hủy' },
  { value: 'DELIVERY_FAILED', label: 'Giao thất bại' },
  { value: 'RETURNING', label: 'Đang trả hàng' },
  { value: 'RETURNED', label: 'Đã trả hàng' },
] as const;

const orderStatusNumericCodes: Record<string, string> = {
  '1': 'PENDINGPAYMENT',
  '2': 'CONFIRMED',
  '3': 'PACKING',
  '4': 'READYTOSHIP',
  '5': 'SHIPPED',
  '6': 'DELIVERED',
  '7': 'COMPLETED',
  '8': 'CANCELLED',
  '9': 'DELIVERYFAILED',
  '10': 'RETURNING',
  '11': 'RETURNED',
};

const orderStatusLabels: Record<string, string> = {
  PENDINGPAYMENT: 'Chờ thanh toán',
  CONFIRMED: 'Đã xác nhận',
  PACKING: 'Đang đóng gói',
  READYTOSHIP: 'Chờ bàn giao',
  SHIPPED: 'Đang giao hàng',
  DELIVERED: 'Đã giao hàng',
  COMPLETED: 'Hoàn tất',
  CANCELLED: 'Đã hủy',
  DELIVERYFAILED: 'Giao thất bại',
  RETURNING: 'Đang trả hàng',
  RETURNED: 'Đã trả hàng',
};

const orderStatusStyles: Record<string, string> = {
  PENDINGPAYMENT: 'bg-amber-50 text-amber-700',
  CONFIRMED: 'bg-blue-50 text-blue-700',
  PACKING: 'bg-blue-50 text-blue-700',
  READYTOSHIP: 'bg-blue-50 text-blue-700',
  SHIPPED: 'bg-blue-50 text-blue-700',
  DELIVERED: 'bg-emerald-50 text-emerald-700',
  COMPLETED: 'bg-emerald-50 text-emerald-700',
  CANCELLED: 'bg-red-50 text-red-700',
  DELIVERYFAILED: 'bg-red-50 text-red-700',
  RETURNING: 'bg-amber-50 text-amber-700',
  RETURNED: 'bg-slate-100 text-slate-700',
};

export const normalizeStatusKey = (status?: string | number) =>
  String(status ?? '').trim().replace(/[^a-z0-9]/gi, '').toUpperCase();

export const getOrderStatusKey = (status?: string | number) => {
  const normalized = normalizeStatusKey(status);
  return orderStatusNumericCodes[normalized] ?? normalized;
};

export const getOrderStatusLabel = (status?: string | number) => {
  if (status === undefined || status === null || status === '') return 'Chưa cập nhật';
  return orderStatusLabels[getOrderStatusKey(status)] ?? 'Trạng thái chưa được hỗ trợ';
};

export const getOrderStatusStyle = (status?: string | number) =>
  orderStatusStyles[getOrderStatusKey(status)] ?? 'bg-slate-100 text-slate-700';

export const shipmentStatusOptions: { value: ShipmentStatus; label: string }[] = [
  { value: 'Created', label: 'Mới tạo vận đơn' },
  { value: 'ReadyForPickup', label: 'Chờ lấy hàng' },
  { value: 'PickedUp', label: 'Đã lấy hàng' },
  { value: 'InTransit', label: 'Đang trung chuyển' },
  { value: 'Delivering', label: 'Đang giao đến khách' },
  { value: 'Delivered', label: 'Đã giao thành công' },
  { value: 'DeliveryFailed', label: 'Giao hàng thất bại' },
  { value: 'Returning', label: 'Đang hoàn trả' },
  { value: 'Returned', label: 'Đã trả về kho' },
  { value: 'Cancelled', label: 'Đã hủy vận đơn' },
];

export const shipmentEditableStatusOptions: {
  value: Exclude<ShipmentStatus, 'Cancelled'>;
  label: string;
}[] = shipmentStatusOptions.filter(
  (status): status is { value: Exclude<ShipmentStatus, 'Cancelled'>; label: string } =>
    status.value !== 'Cancelled',
);

const shipmentTransitions: Record<string, Exclude<ShipmentStatus, 'Cancelled'>[]> = {
  CREATED: ['ReadyForPickup'],
  READYFORPICKUP: ['PickedUp'],
  PICKEDUP: ['InTransit'],
  INTRANSIT: ['Delivering'],
  DELIVERING: ['Delivered', 'DeliveryFailed', 'Returning'],
  DELIVERYFAILED: ['Delivering', 'Returning'],
  RETURNING: ['Returned'],
};

export const getShipmentStatusTransitions = (status?: string | number) => {
  const allowedStatuses = shipmentTransitions[normalizeStatusKey(status)] ?? [];
  return shipmentEditableStatusOptions.filter((option) => allowedStatuses.includes(option.value));
};

const shipmentStatusLabels: Record<string, string> = Object.fromEntries(
  shipmentStatusOptions.map(({ value, label }) => [normalizeStatusKey(value), label]),
);

const shipmentStatusStyles: Record<string, string> = {
  CREATED: 'border-slate-200 bg-slate-100 text-slate-700',
  READYFORPICKUP: 'border-amber-200 bg-amber-50 text-amber-800',
  PICKEDUP: 'border-blue-200 bg-blue-50 text-blue-700',
  INTRANSIT: 'border-blue-200 bg-blue-50 text-blue-700',
  DELIVERING: 'border-blue-200 bg-blue-50 text-blue-700',
  DELIVERED: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  DELIVERYFAILED: 'border-red-200 bg-red-50 text-red-700',
  RETURNING: 'border-amber-200 bg-amber-50 text-amber-800',
  RETURNED: 'border-slate-200 bg-slate-100 text-slate-700',
  CANCELLED: 'border-red-200 bg-red-50 text-red-700',
};

export const getShipmentStatusLabel = (status?: string | number) =>
  shipmentStatusLabels[normalizeStatusKey(status)] ?? String(status ?? 'Không xác định');

export const getShipmentStatusStyle = (status?: string | number) =>
  shipmentStatusStyles[normalizeStatusKey(status)] ?? 'border-slate-200 bg-slate-100 text-slate-700';

export const returnStatusPresentation: Record<ReturnStatus, { label: string; style: string }> = {
  Requested: { label: 'Chờ duyệt', style: 'bg-amber-50 text-amber-800 ring-amber-200' },
  Approved: { label: 'Đã duyệt', style: 'bg-blue-50 text-blue-800 ring-blue-200' },
  Rejected: { label: 'Từ chối', style: 'bg-red-50 text-red-800 ring-red-200' },
  Returning: { label: 'Đang hoàn hàng', style: 'bg-violet-50 text-violet-800 ring-violet-200' },
  Received: { label: 'Đã nhận hàng', style: 'bg-cyan-50 text-cyan-800 ring-cyan-200' },
  Completed: { label: 'Hoàn tất', style: 'bg-emerald-50 text-emerald-800 ring-emerald-200' },
};
