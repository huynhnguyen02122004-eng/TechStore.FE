import { PackageCheck, ShieldCheck } from "lucide-react";
import type { ShippingFeeResponse } from "../../../../shared/api/dto/checkout.dto";
import type { CartItemResponse } from "../../../../shared/api/endpoints/cartApi";
import { formatCurrency } from "../checkoutHelpers";

interface Props {
  cartItems: CartItemResponse[];
  shippingQuote: ShippingFeeResponse | null;
  subtotal: number;
  isCalculatingShipping: boolean;
  isLoadingAddresses: boolean;
  isLoadingCart: boolean;
  isSubmitting: boolean;
  pendingPaymentOrderId: string | null;
}

export function CheckoutSummary({
  cartItems,
  shippingQuote,
  subtotal,
  isCalculatingShipping,
  isLoadingAddresses,
  isLoadingCart,
  isSubmitting,
  pendingPaymentOrderId,
}: Props) {
  return (
    <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:sticky lg:top-36">
      <h2 className="font-bold">Đơn hàng của bạn</h2>
      <ul className="mt-4 max-h-64 space-y-3 overflow-y-auto">
        {cartItems.map((item) => (
          <li key={item.variantId} className="flex gap-3">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-slate-50 p-1">
              {item.imageUrl ? <img src={item.imageUrl} alt="" className="h-full w-full object-contain" /> : <PackageCheck className="h-7 w-7 text-blue-600" />}
            </div>
            <div className="min-w-0 flex-1 text-xs">
              <strong className="line-clamp-2 text-slate-800">{item.productName || item.variantName}</strong>
              {item.productName && item.variantName && <p className="mt-1 text-slate-500">{item.variantName}</p>}
              <p className="mt-1 text-slate-500">SKU: {item.sku} · SL {item.quantity}</p>
              <p className="mt-1 font-bold text-slate-700">{formatCurrency(item.lineTotal ?? item.price * item.quantity)}</p>
            </div>
          </li>
        ))}
      </ul>
    
      <div className="mt-5 space-y-3 border-t border-slate-100 pt-4 text-sm">
        <div className="flex justify-between text-slate-600">
          <span>Tạm tính</span>
          <span>{formatCurrency(shippingQuote?.subtotal ?? subtotal)}</span>
        </div>
        <div className="flex justify-between text-slate-600">
          <span>Phí vận chuyển</span>
          <span>{isCalculatingShipping ? 'Đang tính…' : shippingQuote ? formatCurrency(shippingQuote.shippingFee) : 'Chọn địa chỉ để tính'}</span>
        </div>
        <div className="flex justify-between border-t border-slate-100 pt-3 font-bold">
          <span>Tổng cộng</span>
          <span className="text-lg text-red-600">{shippingQuote ? formatCurrency(shippingQuote.grandTotal) : '—'}</span>
        </div>
        {shippingQuote?.includesCodFee && <p className="text-xs text-slate-500">Tổng tiền đã bao gồm phí COD.</p>}
      </div>
    
      <button type="submit" disabled={isLoadingAddresses || isLoadingCart || isSubmitting || isCalculatingShipping || (!pendingPaymentOrderId && !shippingQuote)} className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#1b64c7] text-sm font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60">
        <PackageCheck className="h-4 w-4" />
        {isSubmitting ? 'Đang xử lý...' : pendingPaymentOrderId ? 'Thử thanh toán lại' : 'Đặt hàng'}
      </button>
      <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-[11px] text-slate-400">
        <ShieldCheck className="h-3.5 w-3.5" />
        Thông tin được bảo vệ an toàn
      </p>
    </aside>
  );
}
