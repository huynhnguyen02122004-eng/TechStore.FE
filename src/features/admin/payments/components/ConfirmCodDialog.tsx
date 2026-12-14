import type { FormEvent } from 'react';

import { CheckCircle2, X } from 'lucide-react';
import type { PaymentOrderResponse } from '../../../../shared/api/endpoints/checkoutApi';

import { formatCurrency } from '../paymentHelpers';

interface Props {
  confirmTarget: PaymentOrderResponse;
  isConfirming: boolean;
  setConfirmTarget: (value: PaymentOrderResponse | null) => void;
  confirmPayment: (event: FormEvent<HTMLFormElement>) => void;
  confirmNote: string;
  setConfirmNote: (value: string) => void;
  confirmError: string | null;
}

export function ConfirmCodDialog({
  confirmTarget,
  isConfirming,
  setConfirmTarget,
  confirmPayment,
  confirmNote,
  setConfirmNote,
  confirmError
}: Props) {
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/50 p-4" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !isConfirming) setConfirmTarget(null);
    }}>
      <section role="dialog" aria-modal="true" aria-labelledby="confirm-cod-title" className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="confirm-cod-title" className="text-lg font-bold">Xác nhận thu tiền COD</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">Thanh toán #{confirmTarget.id} · {formatCurrency(confirmTarget.amount ?? confirmTarget.grandTotal)}</p>
          </div>
          <button type="button" onClick={() => setConfirmTarget(null)} disabled={isConfirming} aria-label="Đóng" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-50">
            <X className="h-5 w-5" />
          </button>
        </div>
        <form onSubmit={confirmPayment}>
          <label className="mt-4 block text-sm font-semibold text-slate-700">
            Ghi chú (không bắt buộc)
            <textarea
              value={confirmNote}
              onChange={(event) => setConfirmNote(event.target.value)}
              maxLength={1000}
              rows={3}
              disabled={isConfirming}
              className="mt-1.5 w-full resize-y rounded-xl border border-slate-200 px-3 py-2 font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50"
              placeholder="Nhập ghi chú xác nhận thu tiền"
            />
            <span className="mt-1 block text-right text-xs font-normal text-slate-400">{confirmNote.length}/1000</span>
          </label>
          {confirmError && <p role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{confirmError}</p>}
          <div className="mt-5 flex justify-end gap-2">
            <button type="button" onClick={() => setConfirmTarget(null)} disabled={isConfirming} className="h-10 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
              Hủy
            </button>
            <button type="submit" disabled={isConfirming} className="inline-flex h-10 items-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60">
              <CheckCircle2 className="h-4 w-4" />
              {isConfirming ? 'Đang xác nhận...' : 'Xác nhận đã thu'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
