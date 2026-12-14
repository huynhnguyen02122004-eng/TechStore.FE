import { CreditCard } from "lucide-react";
import type { PaymentMethod } from '../../../../shared/api/endpoints/checkoutApi';

interface Props {
  paymentMethod: PaymentMethod;
  setPaymentMethod: (value: PaymentMethod) => void;
}

export function CheckoutPaymentSection({
  paymentMethod,
  setPaymentMethod,
}: Props) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-4 flex items-center gap-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
          <CreditCard className="h-5 w-5" />
        </span>
        <div>
          <h2 className="font-bold">Phương thức thanh toán</h2>
          <p className="text-xs text-slate-500">Chọn phương thức phù hợp</p>
        </div>
      </div>
      <label className={`mb-3 flex cursor-pointer items-center gap-3 rounded-xl border p-4 ${paymentMethod === 'COD' ? 'border-blue-500 bg-blue-50/60' : 'border-slate-200'}`}>
        <input type="radio" name="paymentMethod" checked={paymentMethod === 'COD'} onChange={() => setPaymentMethod('COD')} className="accent-blue-600" />
        <span className="flex-1">
          <strong className="block text-sm">Thanh toán khi nhận hàng (COD)</strong>
          <span className="mt-1 block text-xs text-slate-500">Thanh toán bằng tiền mặt khi nhận hàng</span>
        </span>
      </label>
      <label className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 ${paymentMethod === 'VNPAY' ? 'border-blue-500 bg-blue-50/60' : 'border-slate-200'}`}>
        <input type="radio" name="paymentMethod" checked={paymentMethod === 'VNPAY'} onChange={() => setPaymentMethod('VNPAY')} className="accent-blue-600" />
        <span className="flex-1">
          <strong className="block text-sm">Thanh toán online (VNPay)</strong>
          <span className="mt-1 block text-xs text-slate-500">Chuyển đến cổng thanh toán bảo mật sau khi đặt hàng</span>
        </span>
      </label>
    </section>
  );
}
