import { AlertCircle, Check, Clock3, Truck } from "lucide-react";
import type { ShipmentDetailsResponse } from '../../../../shared/api/endpoints/checkoutApi';
import { formatDate, formatStatus, getShipmentDate, getShipmentHistoryDate, getShipmentHistoryStatus } from "../orderDetailHelpers";

interface Props {
  shipmentError: string | null;
  shipment: ShipmentDetailsResponse | null;
  sortedHistory: NonNullable<ShipmentDetailsResponse['statusHistories']>;
}

export function OrderShipmentSection({
  shipmentError,
  shipment,
  sortedHistory,
}: Props) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center gap-2">
        <Truck className="h-5 w-5 text-blue-600" />
        <h2 className="text-base font-bold">Theo dõi vận chuyển</h2>
      </div>
      {shipmentError ? (
        <div role="alert" className="mt-4 flex items-start gap-2 rounded-xl bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{shipmentError}</span>
        </div>
      ) : shipment ? (
        <>
          <div className="mt-4 grid gap-3 rounded-xl bg-blue-50/70 p-4 sm:grid-cols-3">
            <div>
              <p className="text-xs text-slate-500">Đơn vị vận chuyển</p>
              <p className="mt-1 text-sm font-bold">{shipment.provider || 'Chưa cập nhật'}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Mã vận đơn</p>
              <p className="mt-1 break-all text-sm font-bold text-blue-700">{shipment.trackingCode || 'Chưa có mã'}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Dự kiến giao hàng</p>
              <p className="mt-1 text-sm font-bold">{formatDate(getShipmentDate(shipment))}</p>
            </div>
          </div>
          {sortedHistory.length > 0 ? (
            <ol className="mt-5 space-y-0">
              {sortedHistory.map((history, index) => (
                <li key={history.id ?? `${getShipmentHistoryStatus(history)}-${getShipmentHistoryDate(history) ?? index}`} className="relative flex gap-3 pb-5 last:pb-0">
                  {index < sortedHistory.length - 1 && <span aria-hidden="true" className="absolute left-[9px] top-5 h-full w-px bg-slate-200" />}
                  <span className={`relative mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${index === sortedHistory.length - 1 ? 'bg-blue-600 text-white' : 'bg-blue-100 text-blue-700'}`}>
                    {index === sortedHistory.length - 1 ? <Check className="h-3 w-3" /> : <span className="h-1.5 w-1.5 rounded-full bg-current" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">{history.description || formatStatus(getShipmentHistoryStatus(history))}</p>
                    {getShipmentHistoryStatus(history) && <p className="mt-0.5 text-xs text-slate-500">{formatStatus(getShipmentHistoryStatus(history))}</p>}
                    <p className="mt-1 text-xs text-slate-400">{formatDate(getShipmentHistoryDate(history))}</p>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-4 text-sm text-slate-500">Đơn vị vận chuyển chưa cập nhật lịch sử giao hàng.</p>
          )}
        </>
      ) : (
        <div className="mt-4 flex items-start gap-3 rounded-xl bg-slate-50 p-4">
          <Clock3 className="mt-0.5 h-5 w-5 shrink-0 text-slate-400" />
          <div>
            <p className="text-sm font-semibold text-slate-700">Chưa có thông tin vận chuyển</p>
            <p className="mt-1 text-xs leading-5 text-slate-500">Thông tin vận đơn sẽ xuất hiện khi đơn hàng được bàn giao cho đơn vị giao hàng.</p>
          </div>
        </div>
      )}
    </section>
  );
}
