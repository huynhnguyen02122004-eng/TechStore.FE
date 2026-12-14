import type { ShipmentDetailsResponse } from '../../../../shared/api/dto/checkout.dto';
import { ChevronRight, Truck } from 'lucide-react';
import { formatCurrency, formatDate } from '../orderHelpers';
import { Link } from 'react-router-dom';
import { getShipmentStatusStyle, getShipmentStatusLabel } from '../../../../shared/utils/statusMapper';

interface Props {
  orderShipments: ShipmentDetailsResponse[];
  isLoadingOrderShipments: boolean;
  orderShipmentsError: string | null;
}

export function OrderShipmentsPanel({ orderShipments, isLoadingOrderShipments, orderShipmentsError }: Props) {
  return (
    <section aria-labelledby="order-linked-shipments-title" className="rounded-2xl border border-slate-200 p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 id="order-linked-shipments-title" className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Truck className="h-4 w-4 text-slate-400" aria-hidden="true" />
            Thông tin Vận đơn liên kết
          </h3>
          <p className="mt-1 text-xs text-slate-500">Tiến độ giao nhận được cập nhật từ quản lý vận đơn.</p>
        </div>
      </div>
      {orderShipmentsError ? (
        <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-xs text-red-700">{orderShipmentsError}</p>
      ) : isLoadingOrderShipments ? (
        <p role="status" className="mt-3 text-xs text-slate-500">Đang tải vận đơn...</p>
      ) : orderShipments.length ? (
        <div className="mt-3 space-y-3">
          {orderShipments.map((shipment, index) => (
            <div key={shipment.id ?? `${shipment.trackingCode ?? 'shipment'}-${index}`} className="rounded-xl border border-slate-100 bg-slate-50 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="break-all text-sm font-semibold text-slate-800">
                  {shipment.trackingCode ?? shipment.providerOrderCode ?? 'Chưa có mã vận đơn'}
                </p>
                <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${getShipmentStatusStyle(shipment.status)}`}>
                  {getShipmentStatusLabel(shipment.status)}
                </span>
              </div>
              <p className="mt-2 text-xs text-slate-600">
                {shipment.provider ?? '—'} · Phí ship {formatCurrency(shipment.shippingFee)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Dự kiến giao: {formatDate(shipment.estimatedDeliveryAt ?? shipment.expectedDeliveryAt ?? shipment.estimatedDeliveryDate ?? shipment.expectedDeliveryDate)}
              </p>
            </div>
          ))}
        </div>
      ) : (
        <p className="mt-3 text-xs text-slate-500">Chưa có vận đơn liên kết.</p>
      )}
      <Link
        to="/admin/shipments"
        className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-lg border border-blue-200 px-3 text-xs font-semibold text-blue-700 hover:bg-blue-50"
      >
        Đi tới quản lý vận đơn
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </Link>
    </section>
  );
}
