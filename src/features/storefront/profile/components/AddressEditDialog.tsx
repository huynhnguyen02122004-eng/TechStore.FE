import type { FormEvent } from 'react';
import { AddressDivisionFields } from "../../../../shared/components/AddressDivisionFields";
import { X } from "lucide-react";
import type { NewShippingAddress } from '../../../../shared/api/endpoints/checkoutApi';
import type { Dispatch, SetStateAction } from 'react';

interface Props {
  isSaving: boolean;
  setShowAddressForm: (value: boolean) => void;
  editingAddressId: string | null;
  submitAddress: (event: FormEvent<HTMLFormElement>) => void;
  formData: NewShippingAddress;
  updateFormField: (field: keyof NewShippingAddress, value: string | boolean) => void;
  setFormData: Dispatch<SetStateAction<NewShippingAddress>>;
  formError: string | null;
}

export function AddressEditDialog({
  isSaving,
  setShowAddressForm,
  editingAddressId,
  submitAddress,
  formData,
  updateFormField,
  setFormData,
  formError,
}: Props) {
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/50 p-4" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !isSaving) setShowAddressForm(false);
    }}>
      <section role="dialog" aria-modal="true" aria-labelledby="address-form-title" className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="address-form-title" className="text-lg font-bold">{editingAddressId ? 'Cập nhật địa chỉ' : 'Thêm địa chỉ mới'}</h2>
            <p className="mt-1 text-sm text-slate-500">Nhập đầy đủ thông tin người nhận và địa chỉ giao hàng.</p>
          </div>
          <button type="button" onClick={() => setShowAddressForm(false)} disabled={isSaving} aria-label="Đóng" className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-50">
            <X className="h-5 w-5" />
          </button>
        </div>
    
        <form onSubmit={submitAddress} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-semibold">Tên người nhận
              <input required value={formData.recipientName} onChange={(event) => updateFormField('recipientName', event.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
            </label>
            <label className="text-sm font-semibold">Số điện thoại
              <input required type="tel" pattern="[0-9+(). -]{9,18}" value={formData.phone} onChange={(event) => updateFormField('phone', event.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
            </label>
            <AddressDivisionFields
              address={formData}
              onChange={(divisions) => setFormData((current) => ({ ...current, ...divisions }))}
            />
            <label className="text-sm font-semibold sm:col-span-2">Số nhà, tên đường
              <input required value={formData.streetAddress} onChange={(event) => updateFormField('streetAddress', event.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
            </label>
          </div>
          <label className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-700">
            <input type="checkbox" checked={Boolean(formData.isDefault)} onChange={(event) => updateFormField('isDefault', event.target.checked)} className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500" />
            Đặt làm địa chỉ mặc định
          </label>
          {formError && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>}
          <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => setShowAddressForm(false)} disabled={isSaving} className="h-10 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
              Đóng
            </button>
            <button type="submit" disabled={isSaving} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-bold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60">
              {isSaving && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />}
              {isSaving ? 'Đang lưu...' : 'Lưu địa chỉ'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
