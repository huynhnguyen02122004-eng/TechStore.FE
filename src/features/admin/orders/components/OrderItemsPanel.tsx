import type { OrderDetailsResponse } from '../../../../shared/api/dto/checkout.dto';
import { Package } from 'lucide-react';
import { formatCurrency } from '../orderHelpers';

interface Props {
  detailTarget: OrderDetailsResponse;
}

export function OrderItemsPanel({ detailTarget }: Props) {
  return (
    <section aria-labelledby="order-items-title">
      <div className="mb-3 flex items-end justify-between gap-3">
        <div>
          <h3 id="order-items-title" className="text-base font-bold text-slate-900">Sản phẩm</h3>
          <p className="mt-0.5 text-sm text-slate-500">{detailTarget.items?.length ?? 0} mặt hàng</p>
        </div>
      </div>
      <div className="overflow-hidden rounded-2xl border border-slate-200">
        {(detailTarget.items ?? []).length ? (
          <ul className="divide-y divide-slate-100">
            {(detailTarget.items ?? []).map((item, index) => (
              <li key={item.id ?? item.sku ?? index} className="flex gap-3 p-4 sm:gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-50 text-slate-400 sm:h-16 sm:w-16">
                  {item.imageUrl ? (
                    <img src={item.imageUrl} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <Package className="h-6 w-6" aria-hidden="true" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="break-words text-sm font-semibold text-slate-900">{item.productName ?? item.name ?? 'Sản phẩm'}</p>
                  <p className="mt-1 text-sm text-slate-600">{item.variantNameSnapshot ?? item.variantName ?? '—'}</p>
                  <p className="mt-1 break-all text-xs text-slate-500">SKU: {item.sku ?? '—'} <span aria-hidden="true">·</span> SL: {item.quantity ?? 1}</p>
                  {item.id && <p className="mt-1 break-all text-xs text-slate-400">ID dòng đơn hàng: {item.id}</p>}
                  {item.variantId && <p className="mt-1 break-all text-xs text-slate-400">ID biến thể: {item.variantId}</p>}
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-sm font-bold text-slate-900">{formatCurrency(item.lineTotal)}</p>
                  <p className="mt-1 text-xs text-slate-500">{formatCurrency(item.unitPrice)} / sp</p>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="p-5 text-sm text-slate-500">Đơn hàng chưa có thông tin sản phẩm.</p>
        )}
      </div>
    </section>
  );
}
