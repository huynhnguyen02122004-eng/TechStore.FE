import type { FormEvent } from 'react';
import { X } from 'lucide-react';
import type { OrderDetailsResponse } from '../../../../shared/api/dto/checkout.dto';

interface Props {
  cancelTarget: OrderDetailsResponse;
  isCancelling: boolean;
  cancelReason: string;
  cancelError: string | null;
  setCancelTarget: (target: OrderDetailsResponse | null) => void;
  setCancelReason: (value: string) => void;
  cancelOrder: (event: FormEvent<HTMLFormElement>) => void;
}

export function OrderCancelDialog({ cancelTarget, isCancelling, cancelReason, cancelError, setCancelTarget, setCancelReason, cancelOrder }: Props) {
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/50 p-4" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !isCancelling) setCancelTarget(null);
    }}>
      <section role="dialog" aria-modal="true" aria-labelledby="cancel-order-title" className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="cancel-order-title" className="text-lg font-bold">Hủy đơn hàng</h2>
            <p className="mt-1 text-sm text-slate-500">Đơn #{cancelTarget.orderCode ?? cancelTarget.id}</p>
          </div>
          <button type="button" onClick={() => setCancelTarget(null)} disabled={isCancelling} aria-label="Đóng" className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-50">
            <X className="h-5 w-5" />
          </button>
        </div>
        <form onSubmit={cancelOrder} className="mt-4">
          <label className="block text-sm font-semibold">
            Lý do hủy <span className="text-red-600">*</span>
            <textarea required value={cancelReason} onChange={(event) => setCancelReason(event.target.value)} maxLength={1000} rows={4} className="mt-1.5 w-full resize-y rounded-xl border border-slate-200 px-3 py-2 font-normal outline-none focus:border-blue-500" placeholder="Nhập lý do hủy đơn hàng" />
            <span className="mt-1 block text-right text-xs font-normal text-slate-400">{cancelReason.length}/1000</span>
          </label>
          {cancelError && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{cancelError}</p>}
          <div className="mt-5 flex justify-end gap-2">
            <button type="button" onClick={() => setCancelTarget(null)} disabled={isCancelling} className="h-10 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
              Đóng
            </button>
            <button type="submit" disabled={isCancelling || !cancelReason.trim()} className="inline-flex h-10 items-center justify-center rounded-xl bg-red-600 px-4 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-60">
              {isCancelling ? 'Đang hủy...' : 'Xác nhận hủy'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
