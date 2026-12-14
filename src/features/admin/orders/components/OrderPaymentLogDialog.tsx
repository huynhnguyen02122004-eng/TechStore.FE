import { X } from 'lucide-react';
import type { PaymentDetailResponse } from '../../../../shared/api/dto/checkout.dto';
import { formatDate, formatCurrency, paymentMethodLabel, paymentStatusLabel } from '../orderHelpers';

export function OrderPaymentLogDialog({ paymentLogTarget, paymentLogError, isLoadingPaymentLog, closePaymentLog }: {
  paymentLogTarget: PaymentDetailResponse;
  paymentLogError: string | null;
  isLoadingPaymentLog: boolean;
  closePaymentLog: () => void;
}) {
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/60 p-4" onMouseDown={(event) => {
      if (event.target === event.currentTarget) closePaymentLog();
    }}>
      <section role="dialog" aria-modal="true" aria-labelledby="order-payment-log-title" className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <header className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-blue-600">Đối soát thanh toán</p>
            <h2 id="order-payment-log-title" className="mt-1 break-all text-lg font-bold">
              Giao dịch #{paymentLogTarget.payment.id ?? '—'}
            </h2>
          </div>
          <button type="button" onClick={closePaymentLog} aria-label="Đóng log thanh toán" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        </header>
        <div className="space-y-5 p-5">
          {paymentLogError && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{paymentLogError}</p>}
          <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-xl bg-slate-50 p-3"><dt className="text-xs text-slate-500">Mã đơn</dt><dd className="mt-1 break-all text-sm font-semibold">{paymentLogTarget.payment.orderId ?? '—'}</dd></div>
            <div className="rounded-xl bg-slate-50 p-3"><dt className="text-xs text-slate-500">Phương thức / Provider</dt><dd className="mt-1 text-sm font-semibold">{paymentMethodLabel(paymentLogTarget.payment)} / {paymentLogTarget.payment.provider ?? '—'}</dd></div>
            <div className="rounded-xl bg-slate-50 p-3"><dt className="text-xs text-slate-500">Trạng thái</dt><dd className="mt-1 text-sm font-semibold">{paymentStatusLabel(paymentLogTarget.payment.status)}</dd></div>
            <div className="rounded-xl bg-slate-50 p-3"><dt className="text-xs text-slate-500">Số tiền</dt><dd className="mt-1 text-sm font-semibold">{formatCurrency(paymentLogTarget.payment.amount)}</dd></div>
            <div className="rounded-xl bg-slate-50 p-3"><dt className="text-xs text-slate-500">Mã tham chiếu</dt><dd className="mt-1 break-all text-sm font-semibold">{paymentLogTarget.payment.paymentReference ?? '—'}</dd></div>
            <div className="rounded-xl bg-slate-50 p-3"><dt className="text-xs text-slate-500">Thời gian thanh toán</dt><dd className="mt-1 text-sm font-semibold">{formatDate(paymentLogTarget.payment.paidAt)}</dd></div>
          </dl>
          <section aria-labelledby="order-payment-events-title">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h3 id="order-payment-events-title" className="font-bold">Lịch sử sự kiện</h3>
              {isLoadingPaymentLog && <span role="status" className="text-xs text-slate-500">Đang tải log...</span>}
            </div>
            {paymentLogTarget.events.length ? (
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full min-w-[680px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold text-slate-500">
                    <tr>
                      <th scope="col" className="px-4 py-3">Thời gian</th>
                      <th scope="col" className="px-4 py-3">Sự kiện</th>
                      <th scope="col" className="px-4 py-3">Trạng thái provider</th>
                      <th scope="col" className="px-4 py-3">Payload</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {paymentLogTarget.events.map((item, index) => (
                      <tr key={item.id ?? `${item.createdAt ?? 'event'}-${index}`}>
                        <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-600">{formatDate(item.createdAt)}</td>
                        <td className="px-4 py-3 font-medium">{item.eventType ?? '—'}</td>
                        <td className="px-4 py-3">{item.providerStatus ?? '—'}</td>
                        <td className="max-w-sm px-4 py-3"><pre className="whitespace-pre-wrap break-all font-sans text-xs text-slate-600">{item.payload ?? '—'}</pre></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="rounded-xl border border-dashed border-slate-200 p-4 text-sm text-slate-500">
                {isLoadingPaymentLog ? 'Đang tải danh sách sự kiện...' : 'Chưa có sự kiện thanh toán.'}
              </p>
            )}
          </section>
        </div>
      </section>
    </div>
  );
}
