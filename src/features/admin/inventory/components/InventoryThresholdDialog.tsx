import type { FormEvent } from 'react';
import { X } from "lucide-react";
import type { InventoryItem } from "../../../../shared/api/dto/inventory.dto";

interface Props {
  thresholdTarget: InventoryItem;
  setThresholdTarget: (value: InventoryItem | null) => void;
  submitThreshold: (event: FormEvent<HTMLFormElement>) => void;
  threshold: number;
  setThreshold: (value: number) => void;
  formError: string | null;
  working: boolean;
}

export function InventoryThresholdDialog({
  thresholdTarget,
  setThresholdTarget,
  submitThreshold,
  threshold,
  setThreshold,
  formError,
  working,
}: Props) {
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/50 p-4">
      <section role="dialog" aria-modal="true" className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
        <div className="flex items-start justify-between"><div><h2 className="text-lg font-bold">Ngưỡng cảnh báo tồn kho</h2><p className="mt-1 text-sm text-slate-500">{thresholdTarget.productName} - {thresholdTarget.sku}</p></div><button type="button" onClick={() => setThresholdTarget(null)} aria-label="Đóng" className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500"><X className="h-5 w-5" /></button></div>
        <form onSubmit={submitThreshold} className="mt-4 space-y-4">
          <label className="block text-sm font-semibold">Số lượng tối thiểu<input required type="number" min={0} step={1} value={threshold} onChange={(event) => setThreshold(Number(event.target.value))} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 font-normal" /></label>
          {formError && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>}
          <div className="flex justify-end gap-2"><button type="button" onClick={() => setThresholdTarget(null)} className="h-10 rounded-xl border border-slate-200 px-4 text-sm font-semibold">Hủy</button><button type="submit" disabled={working} className="h-10 rounded-xl bg-blue-600 px-4 text-sm font-bold text-white">{working ? 'Đang lưu...' : 'Cập nhật ngưỡng'}</button></div>
        </form>
      </section>
    </div>
  );
}
