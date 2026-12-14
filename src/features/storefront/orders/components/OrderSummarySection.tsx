import type { OrderDetailsResponse } from '../../../../shared/api/endpoints/checkoutApi';
import { formatCurrency } from "../orderDetailHelpers";

interface Props {
  order: OrderDetailsResponse;
  normalizedOrderStatus: string;
}

export function OrderSummarySection({
  order,
  normalizedOrderStatus,
}: Props) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-base font-bold">Tổng kết đơn hàng</h2>
      <dl className="mt-4 space-y-3 text-sm">
        <div className="flex justify-between gap-3 text-slate-600"><dt>Tạm tính</dt><dd>{formatCurrency(order.subtotal)}</dd></div>
        <div className="flex justify-between gap-3 text-slate-600"><dt>Phí vận chuyển</dt><dd>{formatCurrency(order.shippingFee)}</dd></div>
        <div className="flex justify-between gap-3 text-slate-600"><dt>Giảm giá</dt><dd>{formatCurrency(order.discount)}</dd></div>
        <div className="flex justify-between gap-3 border-t border-slate-100 pt-3 font-bold text-slate-900">
          <dt>Tổng thanh toán</dt>
          <dd className="text-red-600">{formatCurrency(order.grandTotal)}</dd>
        </div>
      </dl>
      {normalizedOrderStatus === 'CANCELLED' && order.cancelReason && (
        <p className="mt-4 rounded-lg bg-red-50 px-3 py-2.5 text-xs text-red-700">Lý do hủy: {order.cancelReason}</p>
      )}
    </section>
  );
}
