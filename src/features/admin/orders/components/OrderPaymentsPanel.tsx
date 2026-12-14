import type { PaymentOrderResponse } from '../../../../shared/api/dto/checkout.dto';
import { CreditCard } from 'lucide-react';
import { formatCurrency, paymentMethodLabel, paymentStatusLabel, formatDate } from '../orderHelpers';

interface Props {
  orderPayments: PaymentOrderResponse[];
  isLoadingOrderPayments: boolean;
  orderPaymentsError: string | null;
  openPaymentLog: (payment: PaymentOrderResponse) => void;
}

export function OrderPaymentsPanel({ orderPayments, isLoadingOrderPayments, orderPaymentsError, openPaymentLog }: Props) {
  return (
    <section aria-labelledby="order-payments-title" className="rounded-2xl border border-slate-200 p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <h3 id="order-payments-title" className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <CreditCard className="h-4 w-4 text-slate-400" aria-hidden="true" /> Lịch sử thanh toán
        </h3>
        {isLoadingOrderPayments && <span role="status" className="text-xs text-slate-500">Đang tải...</span>}
      </div>
      {orderPaymentsError ? (
        <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-xs text-red-700">{orderPaymentsError}</p>
      ) : orderPayments.length ? (
        <div className="mt-3 divide-y divide-slate-100">
          {orderPayments.map((payment, index) => (
            <div key={payment.id ?? `${payment.createdAt ?? 'payment'}-${index}`} className="py-3 first:pt-0 last:pb-0">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="break-all text-xs font-semibold text-slate-800">{payment.paymentReference ?? payment.id ?? 'Giao dịch'}</p>
                  <p className="mt-1 text-xs text-slate-500">{paymentMethodLabel(payment)} · {paymentStatusLabel(payment.status)}</p>
                  <p className="mt-1 text-xs text-slate-500">{formatCurrency(payment.amount)} · {formatDate(payment.paidAt ?? payment.createdAt)}</p>
                </div>
                <button
                  type="button"
                  onClick={() => openPaymentLog(payment)}
                  disabled={!payment.id}
                  className="shrink-0 rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-semibold text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Xem chi tiết log
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : !isLoadingOrderPayments ? (
        <p className="mt-3 text-xs text-slate-500">Đơn hàng chưa có giao dịch thanh toán.</p>
      ) : null}
    </section>
  );
}
