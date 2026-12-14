import type { FormEvent } from 'react';
import { X } from 'lucide-react';
import type { OrderDetailsResponse } from '../../../../shared/api/dto/checkout.dto';

interface Props {
  statusTarget: OrderDetailsResponse;
  isUpdating: boolean;
  nextStatus: string;
  statusNote: string;
  statusError: string | null;
  setStatusTarget: (target: OrderDetailsResponse | null) => void;
  setNextStatus: (value: string) => void;
  setStatusNote: (value: string) => void;
  getAllowedTransitions: (status?: string | number) => { value: string; label: string }[];
  updateStatus: (event: FormEvent<HTMLFormElement>) => void;
}

export function OrderStatusDialog({ statusTarget, isUpdating, nextStatus, statusNote, statusError, setStatusTarget, setNextStatus, setStatusNote, getAllowedTransitions, updateStatus }: Props) {
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/50 p-4" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !isUpdating) setStatusTarget(null);
    }}>
      <section role="dialog" aria-modal="true" aria-labelledby="update-status-title" className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="update-status-title" className="text-lg font-bold">Cập nhật trạng thái</h2>
            <p className="mt-1 text-sm text-slate-500">Đơn #{statusTarget.orderCode ?? statusTarget.id}</p>
          </div>
          <button type="button" onClick={() => setStatusTarget(null)} disabled={isUpdating} aria-label="Đóng" className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-50">
            <X className="h-5 w-5" />
          </button>
        </div>
        <form onSubmit={updateStatus} className="mt-4">
          <label className="block text-sm font-semibold">
            Trạng thái mới
            <select value={nextStatus} onChange={(event) => setNextStatus(event.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 font-normal outline-none focus:border-blue-500">
              {getAllowedTransitions(statusTarget.status).map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </label>
          <label className="mt-4 block text-sm font-semibold">
            Ghi chú chuyển trạng thái (không bắt buộc)
            <textarea value={statusNote} onChange={(event) => setStatusNote(event.target.value)} maxLength={2000} rows={3} className="mt-1.5 w-full resize-y rounded-xl border border-slate-200 px-3 py-2 font-normal outline-none focus:border-blue-500" placeholder="Ghi chú cho lần cập nhật này" />
            <span className="mt-1 block text-right text-xs font-normal text-slate-400">{statusNote.length}/2000</span>
          </label>
          {statusError && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{statusError}</p>}
          <div className="mt-5 flex justify-end gap-2">
            <button type="button" onClick={() => setStatusTarget(null)} disabled={isUpdating} className="h-10 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
              Hủy
            </button>
            <button type="submit" disabled={isUpdating} className="inline-flex h-10 items-center justify-center rounded-xl bg-blue-600 px-4 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60">
              {isUpdating ? 'Đang cập nhật...' : 'Cập nhật'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
