import type { CreateGoodsReceiptRequest, GoodsReceiptStatus } from '../../../shared/api/dto/goodsReceipts.dto';

export const receiptStatuses: Record<GoodsReceiptStatus, { label: string; style: string }> = {
  Draft: { label: 'Phiếu nháp', style: 'bg-amber-50 text-amber-800 ring-amber-200' },
  Completed: { label: 'Đã nhập kho', style: 'bg-emerald-50 text-emerald-800 ring-emerald-200' },
  Cancelled: { label: 'Đã hủy', style: 'bg-slate-100 text-slate-600 ring-slate-200' },
};

export const money = (value: number) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 2 }).format(value);

export function validateReceipt(data: CreateGoodsReceiptRequest): string | null {
  if (!data.supplierId) return 'Vui lòng chọn nhà cung cấp đang hợp tác.';
  if (!data.items.length) return 'Phiếu nhập cần ít nhất một biến thể sản phẩm.';
  const ids = new Set<string>();
  for (const [index, item] of data.items.entries()) {
    if (!item.variantId) return `Dòng ${index + 1}: Vui lòng chọn biến thể sản phẩm.`;
    if (ids.has(item.variantId)) return `Dòng ${index + 1}: Biến thể đã có trong phiếu nhập.`;
    ids.add(item.variantId);
    if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 2147483647) return `Dòng ${index + 1}: Số lượng phải là số nguyên từ 1 đến 2.147.483.647.`;
    if (!Number.isFinite(item.unitCost) || item.unitCost < 0) return `Dòng ${index + 1}: Đơn giá nhập phải là số không âm.`;
  }
  if (!Number.isFinite(data.items.reduce((sum, item) => sum + item.quantity * item.unitCost, 0))) return 'Tổng giá trị phiếu nhập vượt giới hạn cho phép.';
  return null;
}

export function validDateRange(from: string, to: string): boolean {
  return !from || !to || from <= to;
}

/** Include the entire selected local calendar day, rather than stopping at midnight. */
export function dateBoundary(value: string, end: boolean): string | undefined {
  return value ? new Date(`${value}T${end ? '23:59:59.999' : '00:00:00.000'}`).toISOString() : undefined;
}
