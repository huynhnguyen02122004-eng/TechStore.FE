import type { InventoryTransaction } from "../../../shared/api/dto/inventory.dto";

export const transactionLabels: Record<string, string> = {
  '1': 'Nhập kho', IMPORT: 'Nhập kho',
  '2': 'Đặt hàng', RESERVE: 'Đặt hàng',
  '3': 'Giải phóng đặt hàng', RESERVATIONRELEASE: 'Giải phóng đặt hàng',
  '4': 'Bán hàng', SALE: 'Bán hàng',
  '5': 'Trả hàng', RETURN: 'Trả hàng',
  '6': 'Điều chỉnh', ADJUSTMENT: 'Điều chỉnh',
};

export const transactionLabel = (type: InventoryTransaction['type']) =>
  transactionLabels[String(type).toUpperCase()] ?? String(type);

export const transactionStyle = (type: InventoryTransaction['type']) => {
  const value = String(type).toUpperCase();
  if (['1', 'IMPORT', '5', 'RETURN'].includes(value)) return 'bg-emerald-50 text-emerald-700';
  if (['2', 'RESERVE'].includes(value)) return 'bg-amber-50 text-amber-700';
  if (['3', 'RESERVATIONRELEASE'].includes(value)) return 'bg-blue-50 text-blue-700';
  if (['4', 'SALE'].includes(value)) return 'bg-red-50 text-red-700';
  return 'bg-slate-100 text-slate-700';
};

export const reservationStatusLabels: Record<string, string> = {
  '1': 'Đang hoạt động', ACTIVE: 'Đang hoạt động',
  '2': 'Đã sử dụng', CONSUMED: 'Đã sử dụng',
  '3': 'Đã giải phóng', RELEASED: 'Đã giải phóng',
  '4': 'Hết hạn', EXPIRED: 'Hết hạn',
};

export const reservationStatusLabel = (status: string) =>
  reservationStatusLabels[status.trim().toUpperCase()] ?? status;

export const reservationStatusStyle = (status: string) => {
  const value = status.trim().toUpperCase();
  if (['1', 'ACTIVE'].includes(value)) return 'bg-emerald-50 text-emerald-700';
  if (['2', 'CONSUMED'].includes(value)) return 'bg-blue-50 text-blue-700';
  if (['3', 'RELEASED'].includes(value)) return 'bg-slate-100 text-slate-700';
  if (['4', 'EXPIRED'].includes(value)) return 'bg-red-50 text-red-700';
  return 'bg-slate-100 text-slate-700';
};

export const signedQuantity = (value: number) => `${value > 0 ? '+' : ''}${value}`;

export const toDateTimeOffset = (value: string) => value ? new Date(value).toISOString() : undefined;
