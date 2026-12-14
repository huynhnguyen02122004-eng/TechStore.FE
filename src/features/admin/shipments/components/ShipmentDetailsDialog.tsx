import { CalendarClock, History, LoaderCircle, X } from 'lucide-react';

import type { ShipmentDetailsResponse } from '../../../../shared/api/endpoints/checkoutApi';

import { getShipmentStatusLabel } from '../../../../shared/utils/statusMapper';
import { formatDate, formatMoney, addressText } from '../shipmentHelpers';

interface Props {
  selectedShipment: ShipmentDetailsResponse;
  setSelectedShipment: (value: ShipmentDetailsResponse | null) => void;
  detailLoading: boolean;
  detailError: string | null;
}

export function ShipmentDetailsDialog({
  selectedShipment,
  setSelectedShipment,
  detailLoading,
  detailError
}: Props) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4" role="presentation">
      <section role="dialog" aria-modal="true" aria-labelledby="shipment-details-title" className="my-auto max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <div className="sticky top-0 flex items-center justify-between border-b border-slate-100 bg-white px-5 py-4">
          <div>
            <h2 id="shipment-details-title" className="text-lg font-bold">Hành trình vận đơn</h2>
            <p className="mt-1 text-sm text-slate-500">#{selectedShipment.trackingCode ?? selectedShipment.providerOrderCode ?? selectedShipment.id}</p>
          </div>
          <button type="button" onClick={() => setSelectedShipment(null)} aria-label="Đóng chi tiết vận đơn" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100">
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <div className="space-y-5 p-5">
          {detailError && <p role="alert" className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">Không tải được chi tiết đầy đủ: {detailError}</p>}
          <div className="grid gap-3 sm:grid-cols-2">
            <Info label="Trạng thái" value={getShipmentStatusLabel(selectedShipment.status)} />
            <Info label="Đơn vị vận chuyển" value={selectedShipment.provider ?? '—'} />
            <Info label="Mã đơn hàng" value={selectedShipment.orderCode ?? selectedShipment.orderId ?? '—'} />
            <Info label="Phí vận chuyển" value={formatMoney(selectedShipment.shippingFee)} />
            <Info label="Dự kiến giao" value={formatDate(selectedShipment.estimatedDeliveryAt ?? selectedShipment.expectedDeliveryAt ?? selectedShipment.estimatedDeliveryDate ?? selectedShipment.expectedDeliveryDate)} />
            <Info label="Ngày tạo" value={formatDate(selectedShipment.createdAt)} />
            <Info label="Bàn giao vận chuyển" value={formatDate(selectedShipment.handedOverAt)} />
            <Info label="Giao thành công" value={formatDate(selectedShipment.deliveredAt)} />
            {selectedShipment.shippingAddress && (
              <div className="sm:col-span-2"><Info label="Địa chỉ nhận" value={addressText(selectedShipment.shippingAddress)} /></div>
            )}
          </div>
    
          <div className="border-t border-slate-100 pt-4">
            <h3 className="flex items-center gap-2 font-bold text-slate-900">
              <History className="h-4 w-4 text-blue-600" aria-hidden="true" />
              Lịch sử trạng thái
            </h3>
            {detailLoading ? (
              <p className="mt-3 flex items-center gap-2 text-sm text-slate-500"><LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />Đang tải lịch sử…</p>
            ) : selectedShipment.statusHistories?.length ? (
              <ol className="mt-4 space-y-4">
                {[...selectedShipment.statusHistories]
                  .sort((a, b) => new Date(a.occurredAt ?? a.createdAt ?? 0).getTime() - new Date(b.occurredAt ?? b.createdAt ?? 0).getTime())
                  .map((history, index) => (
                    <li key={history.id ?? `${history.occurredAt ?? history.createdAt}-${index}`} className="relative flex gap-3">
                      <span className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-700">
                        <CalendarClock className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1 border-b border-slate-100 pb-3 last:border-0">
                        <p className="text-sm font-semibold text-slate-900">{getShipmentStatusLabel(history.internalStatus ?? history.status)}</p>
                        {history.description && <p className="mt-1 whitespace-pre-wrap text-sm text-slate-600">{history.description}</p>}
                        {history.providerStatus && <p className="mt-1 text-xs text-slate-500">Trạng thái đối tác: {history.providerStatus}</p>}
                        <p className="mt-1 text-xs text-slate-400">{formatDate(history.occurredAt ?? history.createdAt ?? history.timestamp)}</p>
                      </div>
                    </li>
                  ))}
              </ol>
            ) : (
              <p className="mt-3 text-sm text-slate-500">{detailLoading ? 'Đang tải lịch sử…' : 'Chưa có lịch sử trạng thái.'}</p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-slate-50 px-3 py-2.5">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className="mt-1 break-words text-sm font-semibold text-slate-800">{value}</p>
    </div>
  );
}
