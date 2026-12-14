import { X } from "lucide-react";
import type { InventoryDetailResponse, InventoryItem } from "../../../../shared/api/dto/inventory.dto";
import { formatDate } from "../inventoryHelpers";

interface Props {
  detailTarget: InventoryItem;
  setDetailTarget: (value: InventoryItem | null) => void;
  detail: InventoryDetailResponse | null;
  detailLoading: boolean;
  detailError: string | null;
}

export function InventoryDetailDialog({
  detailTarget,
  setDetailTarget,
  detail,
  detailLoading,
  detailError,
}: Props) {
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/50 p-4" onMouseDown={(event) => {
      if (event.target === event.currentTarget) setDetailTarget(null);
    }}>
      <section role="dialog" aria-modal="true" aria-labelledby="inventory-detail-title" className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="inventory-detail-title" className="text-lg font-bold">Chi tiết tồn kho</h2>
            <p className="mt-1 text-sm text-slate-500">{detailTarget.productName} · {detailTarget.sku}</p>
          </div>
          <button type="button" onClick={() => setDetailTarget(null)} aria-label="Đóng" className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500"><X className="h-5 w-5" /></button>
        </div>
        {detailLoading ? (
          <div className="mt-5 h-36 animate-pulse rounded-xl bg-slate-100" />
        ) : detailError ? (
          <p role="alert" className="mt-5 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{detailError}</p>
        ) : detail ? (
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-slate-500">Sản phẩm</p><p className="mt-1 font-semibold">{detail.productName}</p></div>
            <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-slate-500">Biến thể</p><p className="mt-1 font-semibold">{detail.variantName}</p></div>
            <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-slate-500">SKU</p><p className="mt-1 break-all font-mono text-sm font-semibold">{detail.sku}</p></div>
            <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-slate-500">Variant ID</p><p className="mt-1 break-all text-xs font-semibold">{detail.variantId}</p></div>
            <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-slate-500">Tồn thực tế</p><p className="mt-1 text-lg font-extrabold">{detail.onHand}</p></div>
            <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-slate-500">Đang giữ</p><p className="mt-1 text-lg font-extrabold text-amber-700">{detail.reserved}</p></div>
            <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-slate-500">Khả dụng</p><p className="mt-1 text-lg font-extrabold text-emerald-700">{detail.available}</p></div>
            <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-slate-500">Ngưỡng cảnh báo</p><p className="mt-1 text-lg font-extrabold">{detail.lowStockThreshold}</p></div>
            <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-slate-500">Cảnh báo tồn thấp</p><p className="mt-1 font-semibold">{detail.isLowStock ? 'Có' : 'Không'}</p></div>
            <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-slate-500">Cập nhật lần cuối</p><p className="mt-1 text-sm font-semibold">{formatDate(detail.updatedAt)}</p></div>
            {detail.version !== undefined && <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-slate-500">Phiên bản</p><p className="mt-1 break-all text-sm font-semibold">{detail.version}</p></div>}
          </div>
        ) : null}
      </section>
    </div>
  );
}
