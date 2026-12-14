import type { FormEvent } from 'react';

import { LoaderCircle, X } from 'lucide-react';

import type {
  OrderDetailsResponse,
  ShipmentProvider,
  ShipmentRequiredNote,
} from '../../../../shared/api/endpoints/checkoutApi';

import { normalizeStatusKey } from '../../../../shared/utils/statusMapper';
import { requiredNotes } from '../shipmentHelpers';

interface Props {
  orders: OrderDetailsResponse[];
  ordersLoading: boolean;
  setOrdersLoading: (value: boolean) => void;
  ordersError: string | null;
  setOrdersError: (value: string | null) => void;
  setOrdersReload: (update: (value: number) => number) => void;
  setIsCreateOpen: (value: boolean) => void;
  isCreating: boolean;
  selectedOrderId: string;
  setSelectedOrderId: (value: string) => void;
  provider: ShipmentProvider;
  setProvider: (value: ShipmentProvider) => void;
  serviceCode: string;
  setServiceCode: (value: string) => void;
  requiredNote: ShipmentRequiredNote;
  setRequiredNote: (value: ShipmentRequiredNote) => void;
  parcelLengthCm: string;
  setParcelLengthCm: (value: string) => void;
  parcelWidthCm: string;
  setParcelWidthCm: (value: string) => void;
  parcelHeightCm: string;
  setParcelHeightCm: (value: string) => void;
  formError: string | null;
  submitCreate: (event: FormEvent<HTMLFormElement>) => void;
}

export function ShipmentCreateDialog({
  orders,
  ordersLoading,
  setOrdersLoading,
  ordersError,
  setOrdersError,
  setOrdersReload,
  setIsCreateOpen,
  isCreating,
  selectedOrderId,
  setSelectedOrderId,
  provider,
  setProvider,
  serviceCode,
  setServiceCode,
  requiredNote,
  setRequiredNote,
  parcelLengthCm,
  setParcelLengthCm,
  parcelWidthCm,
  setParcelWidthCm,
  parcelHeightCm,
  setParcelHeightCm,
  formError,
  submitCreate
}: Props) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4" role="presentation">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-shipment-title"
        className="my-auto w-full max-w-2xl rounded-2xl bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 id="create-shipment-title" className="text-lg font-bold">Tạo vận đơn</h2>
            <p className="mt-1 text-sm text-slate-500">Thông tin kích thước kiện hàng có thể để trống để backend tự tính.</p>
          </div>
          <button type="button" onClick={() => setIsCreateOpen(false)} aria-label="Đóng" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100">
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <form onSubmit={submitCreate} className="space-y-4 p-5">
          {ordersError && (
            <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
              Không tải được danh sách đơn hàng: {ordersError}
              <button
                type="button"
                onClick={() => {
                  setOrdersError(null);
                  setOrdersLoading(true);
                  setOrdersReload((value) => value + 1);
                }}
                className="ml-2 font-semibold underline"
              >
                Thử lại
              </button>
            </div>
          )}
          <label className="block text-sm font-semibold text-slate-700">
            Đơn hàng
            <select
              required
              value={selectedOrderId}
              onChange={(event) => setSelectedOrderId(event.target.value)}
              disabled={ordersLoading || orders.length === 0}
              className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50"
            >
              <option value="" disabled>{ordersLoading ? 'Đang tải đơn hàng…' : 'Chọn đơn hàng'}</option>
              {orders.filter((order) => normalizeStatusKey(String(order.status)) !== 'CANCELLED').map((order) => (
                <option key={order.id} value={order.id}>#{order.orderCode ?? order.id}</option>
              ))}
            </select>
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-semibold text-slate-700">
              Đối tác vận chuyển
              <select value={provider} onChange={(event) => setProvider(event.target.value as ShipmentProvider)} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal">
                <option value="GHN">GHN</option>
                <option value="MANUAL">Vận chuyển nội bộ (MANUAL)</option>
              </select>
            </label>
            <label className="block text-sm font-semibold text-slate-700">
              Mã dịch vụ <span className="font-normal text-slate-500">(tùy chọn)</span>
              <input value={serviceCode} onChange={(event) => setServiceCode(event.target.value)} maxLength={100} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
            </label>
          </div>
          <label className="block text-sm font-semibold text-slate-700">
            Yêu cầu giao hàng
            <select value={requiredNote} onChange={(event) => setRequiredNote(event.target.value as ShipmentRequiredNote)} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal">
              {requiredNotes.map((note) => <option key={note.value} value={note.value}>{note.label}</option>)}
            </select>
          </label>
          <fieldset>
            <legend className="text-sm font-semibold text-slate-700">Kích thước kiện hàng (cm, tùy chọn)</legend>
            <div className="mt-1.5 grid grid-cols-3 gap-3">
              {[
                { label: 'Dài', value: parcelLengthCm, onChange: setParcelLengthCm },
                { label: 'Rộng', value: parcelWidthCm, onChange: setParcelWidthCm },
                { label: 'Cao', value: parcelHeightCm, onChange: setParcelHeightCm },
              ].map((dimension) => (
                <label key={dimension.label} className="text-xs font-medium text-slate-600">
                  {dimension.label}
                  <input
                    type="number"
                    min={1}
                    max={200}
                    step={1}
                    value={dimension.value}
                    onChange={(event) => dimension.onChange(event.target.value)}
                    className="mt-1 block h-10 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                </label>
              ))}
            </div>
          </fieldset>
          {formError && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>}
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <button type="button" onClick={() => setIsCreateOpen(false)} className="h-10 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50">Đóng</button>
            <button type="submit" disabled={isCreating || ordersLoading || orders.length === 0} className="inline-flex h-10 items-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-50">
              {isCreating && <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {isCreating ? 'Đang tạo…' : 'Tạo vận đơn'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
