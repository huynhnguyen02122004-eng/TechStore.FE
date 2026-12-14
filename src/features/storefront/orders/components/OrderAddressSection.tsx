import { MapPin } from "lucide-react";
import type { OrderDetailsResponse } from '../../../../shared/api/endpoints/checkoutApi';

interface Props {
  address: OrderDetailsResponse['shippingAddress'];
  addressText: string | null;
}

export function OrderAddressSection({
  address,
  addressText,
}: Props) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center gap-2">
        <MapPin className="h-5 w-5 text-blue-600" />
        <h2 className="text-base font-bold">Địa chỉ nhận hàng</h2>
      </div>
      {typeof address === 'string' ? (
        <p className="mt-3 text-sm leading-6 text-slate-600">{address}</p>
      ) : address ? (
        <div className="mt-3 text-sm leading-6">
          <p className="font-semibold">{address.recipientName}</p>
          <p className="text-slate-600">{address.phone}</p>
          <p className="mt-1 text-slate-600">{addressText}</p>
        </div>
      ) : (
        <p className="mt-3 text-sm text-slate-500">Chưa có thông tin địa chỉ giao hàng.</p>
      )}
    </section>
  );
}
