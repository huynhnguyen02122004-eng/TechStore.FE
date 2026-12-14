import { CreditCard } from "lucide-react";
import type { OrderDetailsResponse, PaymentOrderResponse } from '../../../../shared/api/endpoints/checkoutApi';
import { formatCurrency, formatDate, paymentMethodLabel, paymentStatusLabel, isPaymentPaid, paymentStatusStyle } from "../orderDetailHelpers";

interface Props {
  paymentError: string | null;
  isLoadingPayments: boolean;
  payments: PaymentOrderResponse[];
  order: OrderDetailsResponse;
}

export function OrderPaymentsSection({
  paymentError,
  isLoadingPayments,
  payments,
  order,
}: Props) {
  return (
    <section aria-labelledby="order-payment-title" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center gap-2">
        <CreditCard className="h-5 w-5 text-blue-600" aria-hidden="true" />
        <h2 id="order-payment-title" className="text-base font-bold">Thông tin thanh toán</h2>
      </div>
      {paymentError && (
        <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
          Không tải được giao dịch thanh toán: {paymentError}
        </p>
      )}
      {isLoadingPayments ? (
        <div role="status" className="mt-4 space-y-3">
          <span className="sr-only">Đang tải thông tin thanh toán...</span>
          <div className="h-4 w-2/3 animate-pulse rounded bg-slate-100" />
          <div className="h-4 w-1/2 animate-pulse rounded bg-slate-100" />
        </div>
      ) : payments.length ? (
        <div className="mt-4 space-y-3">
          {payments.map((payment, index) => {
            const paymentStatus = payment.status ?? order.paymentStatus;
            const method = payment.method ?? payment.paymentMethod ?? order.paymentMethod;
            return (
              <article key={payment.id ?? payment.paymentReference ?? `${payment.createdAt ?? 'payment'}-${index}`} className="rounded-xl border border-slate-200 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-800">{paymentMethodLabel(method, payment.provider)}</p>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${paymentStatusStyle(paymentStatus)}`}>
                    {paymentStatusLabel(paymentStatus)}
                  </span>
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-3 text-xs">
                  <div>
                    <dt className="text-slate-500">Số tiền</dt>
                    <dd className="mt-1 font-semibold text-slate-800">{formatCurrency(payment.amount ?? order.grandTotal)}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Thời gian thanh toán</dt>
                    <dd className="mt-1 font-semibold text-slate-800">{formatDate(payment.paidAt)}</dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-slate-500">Mã tham chiếu</dt>
                    <dd className="mt-1 break-all font-semibold text-slate-800">{payment.paymentReference ?? payment.payment?.paymentReference ?? '—'}</dd>
                  </div>
                  {!isPaymentPaid(paymentStatus) && payment.expiresAt && (
                    <div className="col-span-2">
                      <dt className="text-slate-500">Hạn thanh toán</dt>
                      <dd className="mt-1 font-semibold text-slate-800">{formatDate(payment.expiresAt)}</dd>
                    </div>
                  )}
                </dl>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="mt-4 rounded-xl bg-slate-50 p-4">
          <p className="text-sm font-semibold text-slate-800">{paymentMethodLabel(order.paymentMethod)}</p>
          <p className="mt-1 text-xs text-slate-500">
            Trạng thái: {paymentStatusLabel(order.paymentStatus)} · Chưa có giao dịch chi tiết.
          </p>
        </div>
      )}
    </section>
  );
}
