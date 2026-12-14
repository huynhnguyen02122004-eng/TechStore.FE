import { PackageCheck } from "lucide-react";
import type { OrderDetailsResponse } from '../../../../shared/api/endpoints/checkoutApi';
import { formatCurrency } from "../orderDetailHelpers";

interface Props {
  items: NonNullable<OrderDetailsResponse['items']>;
}

export function OrderItemsSection({
  items,
}: Props) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-base font-bold">Sản phẩm trong đơn hàng</h2>
      {items.length > 0 ? (
        <div className="mt-3 divide-y divide-slate-100">
          {items.map((item, index) => {
            const lineTotal = item.lineTotal ??
              (item.unitPrice !== undefined && item.quantity !== undefined ? item.unitPrice * item.quantity : undefined);
            return (
              <div key={item.id ?? item.sku ?? index} className="flex items-center gap-3 py-4">
                {item.imageUrl ? (
                  <img src={item.imageUrl} alt="" className="h-16 w-16 rounded-xl border border-slate-100 object-contain p-1" />
                ) : (
                  <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <PackageCheck className="h-6 w-6" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">{item.productName || item.name || 'Sản phẩm'}</p>
                  {item.sku && <p className="mt-1 text-xs text-slate-500">SKU: {item.sku}</p>}
                  <p className="mt-1 text-xs text-slate-500">Số lượng: {item.quantity ?? '—'}</p>
                </div>
                <strong className="shrink-0 text-sm">{formatCurrency(lineTotal)}</strong>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="mt-4 text-sm text-slate-500">Đơn hàng chưa có thông tin sản phẩm.</p>
      )}
    </section>
  );
}
