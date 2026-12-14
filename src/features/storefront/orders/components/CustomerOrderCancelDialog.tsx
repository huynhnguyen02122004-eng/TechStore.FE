import type { FormEvent } from 'react';
import { RefreshCw, X } from "lucide-react";
import type { OrderDetailsResponse } from '../../../../shared/api/endpoints/checkoutApi';

interface Props {
  order: OrderDetailsResponse;
  cancelling: boolean;
  setShowCancelDialog: (value: boolean) => void;
  submitCancellation: (event: FormEvent<HTMLFormElement>) => void;
  cancelReason: string;
  setCancelReason: (value: string) => void;
  cancelError: string | null;
}

export function CustomerOrderCancelDialog({
  order,
  cancelling,
  setShowCancelDialog,
  submitCancellation,
  cancelReason,
  setCancelReason,
  cancelError,
}: Props) {
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/50 p-4" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !cancelling) setShowCancelDialog(false);
    }}>
      <section role="dialog" aria-modal="true" aria-labelledby="cancel-order-title" className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="cancel-order-title" className="text-lg font-bold">Hủy đơn hàng?</h2>
            <p className="mt-1 text-sm text-slate-500">Đơn #{order.orderCode || order.id}</p>
          </div>
          <button type="button" onClick={() => setShowCancelDialog(false)} disabled={cancelling} aria-label="Đóng" className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-50">
            <X className="h-5 w-5" />
          </button>
        </div>
        <form onSubmit={submitCancellation}>
          <label htmlFor="cancel-reason" className="mt-5 block text-sm font-semibold">Lý do hủy đơn</label>
          <textarea
            id="cancel-reason"
            value={cancelReason}
            onChange={(event) => setCancelReason(event.target.value)}
            maxLength={500}
            rows={4}
            required
            className="mt-2 w-full resize-y rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            placeholder="Nhập lý do bạn muốn hủy đơn..."
          />
          {cancelError && <p role="alert" className="mt-2 text-sm text-red-600">{cancelError}</p>}
          <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => setShowCancelDialog(false)} disabled={cancelling} className="h-10 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
              Giữ đơn hàng
            </button>
            <button type="submit" disabled={cancelling || !cancelReason.trim()} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 text-sm font-bold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50">
              {cancelling && <RefreshCw className="h-4 w-4 animate-spin" />}
              {cancelling ? 'Đang hủy...' : 'Xác nhận hủy'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
