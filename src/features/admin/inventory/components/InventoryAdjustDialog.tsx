import type { FormEvent } from 'react';
import { X } from "lucide-react";
import type { InventoryItem } from "../../../../shared/api/dto/inventory.dto";

interface Props {
  adjustTarget: InventoryItem;
  setAdjustTarget: (value: InventoryItem | null) => void;
  submitAdjust: (event: FormEvent<HTMLFormElement>) => void;
  adjustQuantity: number;
  setAdjustQuantity: (value: number) => void;
  adjustReason: string;
  setAdjustReason: (value: string) => void;
  formError: string | null;
  working: boolean;
}

export function InventoryAdjustDialog({
  adjustTarget,
  setAdjustTarget,
  submitAdjust,
  adjustQuantity,
  setAdjustQuantity,
  adjustReason,
  setAdjustReason,
  formError,
  working,
}: Props) {
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/50 p-4">
      <section role="dialog" aria-modal="true" className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
        <div className="flex items-start justify-between"><div><h2 className="text-lg font-bold">Điều chỉnh tồn kho</h2><p className="mt-1 text-sm text-slate-500">{adjustTarget.productName} - {adjustTarget.sku}</p></div><button type="button" onClick={() => setAdjustTarget(null)} aria-label="Đóng" className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500"><X className="h-5 w-5" /></button></div>
        <form onSubmit={submitAdjust} className="mt-4 space-y-4">
          <div className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600">Tồn kho hiện tại: <strong>{adjustTarget.onHand}</strong></div>
          <label className="block text-sm font-semibold">Tồn kho mới<input required type="number" min={0} max={2147483647} step={1} value={adjustQuantity} onChange={(event) => setAdjustQuantity(Number(event.target.value))} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 font-normal" /></label>
          <label className="block text-sm font-semibold">Lý do điều chỉnh<input required type="text" value={adjustReason} onChange={(event) => setAdjustReason(event.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 font-normal" placeholder="Nhập lý do điều chỉnh tồn kho" /></label>
          {formError && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>}
          <div className="flex justify-end gap-2"><button type="button" onClick={() => setAdjustTarget(null)} className="h-10 rounded-xl border border-slate-200 px-4 text-sm font-semibold">Hủy</button><button type="submit" disabled={working} className="h-10 rounded-xl bg-blue-600 px-4 text-sm font-bold text-white">{working ? 'Đang lưu...' : 'Lưu tồn kho'}</button></div>
        </form>
      </section>
    </div>
  );
}
