import type { FormEvent } from 'react';

import { LoaderCircle, X } from 'lucide-react';

import { getShipmentStatusTransitions } from '../../../../shared/utils/statusMapper';
import type { EditableShipmentStatus, ShipmentRow } from '../shipmentHelpers';

interface Props {
  editingShipment: ShipmentRow;
  setEditingShipment: (value: ShipmentRow | null) => void;
  nextStatus: EditableShipmentStatus;
  setNextStatus: (value: EditableShipmentStatus) => void;
  providerStatus: string;
  setProviderStatus: (value: string) => void;
  description: string;
  setDescription: (value: string) => void;
  occurredAt: string;
  setOccurredAt: (value: string) => void;
  isUpdating: boolean;
  updateStatus: (event: FormEvent<HTMLFormElement>) => void;
}

export function ShipmentStatusDialog({
  editingShipment,
  setEditingShipment,
  nextStatus,
  setNextStatus,
  providerStatus,
  setProviderStatus,
  description,
  setDescription,
  occurredAt,
  setOccurredAt,
  isUpdating,
  updateStatus
}: Props) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4" role="presentation">
      <section role="dialog" aria-modal="true" aria-labelledby="update-shipment-title" className="my-auto w-full max-w-xl rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 id="update-shipment-title" className="text-lg font-bold">Cập nhật trạng thái</h2>
            <p className="mt-1 text-sm text-slate-500">#{editingShipment.trackingCode ?? editingShipment.id}</p>
          </div>
          <button type="button" onClick={() => setEditingShipment(null)} aria-label="Đóng" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100">
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <form onSubmit={updateStatus} className="space-y-4 p-5">
          <label className="block text-sm font-semibold text-slate-700">
            Trạng thái mới
            <select value={nextStatus} onChange={(event) => setNextStatus(event.target.value as EditableShipmentStatus)} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal">
              {getShipmentStatusTransitions(editingShipment.status).map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}
            </select>
          </label>
          <label className="block text-sm font-semibold text-slate-700">
            Trạng thái từ đối tác <span className="font-normal text-slate-500">(tối đa 100 ký tự)</span>
            <input value={providerStatus} onChange={(event) => setProviderStatus(event.target.value)} maxLength={100} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm font-normal" />
          </label>
          <label className="block text-sm font-semibold text-slate-700">
            Mô tả cập nhật <span className="font-normal text-slate-500">(tối đa 2000 ký tự)</span>
            <textarea value={description} onChange={(event) => setDescription(event.target.value)} maxLength={2000} rows={3} className="mt-1.5 w-full resize-y rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal" />
          </label>
          <label className="block text-sm font-semibold text-slate-700">
            Thời điểm phát sinh <span className="font-normal text-slate-500">(tùy chọn)</span>
            <input type="datetime-local" value={occurredAt} onChange={(event) => setOccurredAt(event.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm font-normal" />
          </label>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <button type="button" onClick={() => setEditingShipment(null)} className="h-10 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50">Đóng</button>
            <button type="submit" disabled={isUpdating} className="inline-flex h-10 items-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-50">
              {isUpdating && <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {isUpdating ? 'Đang cập nhật…' : 'Lưu trạng thái'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
