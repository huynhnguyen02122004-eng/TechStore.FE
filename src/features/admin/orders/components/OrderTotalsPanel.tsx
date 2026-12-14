import type { OrderDetailsResponse } from '../../../../shared/api/dto/checkout.dto';
import { formatCurrency, paymentStatusLabel } from '../orderHelpers';

interface Props {
  detailTarget: OrderDetailsResponse;
  canManage: boolean;
}

export function OrderTotalsPanel({ detailTarget, canManage }: Props) {
  return (
    <section aria-labelledby="order-total-title" className="rounded-2xl border border-slate-200 p-4 sm:p-5">
      <h3 id="order-total-title" className="text-base font-bold text-slate-900">Tổng kết thanh toán</h3>
      <dl className="mt-4 space-y-3 text-sm">
        {!canManage && <div className="flex justify-between gap-4"><dt>Trạng thái thanh toán</dt><dd>{detailTarget.paymentStatus ? paymentStatusLabel(detailTarget.paymentStatus) : 'Chưa có giao dịch'}</dd></div>}
        <div className="flex justify-between gap-4"><dt className="text-slate-500">Tạm tính</dt><dd className="text-right font-medium">{formatCurrency(detailTarget.subtotal)}</dd></div>
        <div className="flex justify-between gap-4"><dt className="text-slate-500">Giảm giá</dt><dd className="text-right font-medium">{formatCurrency(detailTarget.discountTotal ?? detailTarget.discount)}</dd></div>
        <div className="flex justify-between gap-4"><dt className="text-slate-500">Phí vận chuyển</dt><dd className="text-right font-medium">{formatCurrency(detailTarget.shippingFee)}</dd></div>
        <div className="flex items-end justify-between gap-4 border-t border-slate-100 pt-4">
          <dt className="font-semibold text-slate-700">Tổng thanh toán</dt>
          <dd className="text-right text-lg font-bold text-red-600">{formatCurrency(detailTarget.grandTotal)}</dd>
        </div>
      </dl>
    </section>
  );
}
