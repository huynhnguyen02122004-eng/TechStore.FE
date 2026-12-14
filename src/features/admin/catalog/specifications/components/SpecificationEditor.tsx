import type { FormEvent, Dispatch, SetStateAction } from 'react';
import { Check, X } from 'lucide-react';
import type { SpecificationForm } from '../specificationHelpers';

interface Props {
  submitForm: (event: FormEvent<HTMLFormElement>) => void;
  editingId: string | null;
  cancelEdit: () => void;
  form: SpecificationForm;
  setForm: Dispatch<SetStateAction<SpecificationForm>>;
  inactiveVariant: boolean;
  formError: string | null;
  isSaving: boolean;
}

export function SpecificationEditor({
  submitForm,
  editingId,
  cancelEdit,
  form,
  setForm,
  inactiveVariant,
  formError,
  isSaving,
}: Props) {
  return (
    <form onSubmit={submitForm} className="mb-5 rounded-xl border border-blue-100 bg-blue-50/40 p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-bold text-slate-800">{editingId ? 'Sửa thông số' : 'Thêm thông số mới'}</h3>
        {editingId && <button type="button" onClick={cancelEdit} className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-slate-600 hover:bg-white"><X className="h-3.5 w-3.5" /> Hủy sửa</button>}
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="text-xs font-semibold text-slate-700">Tên thông số <span className="text-red-500">*</span>
          <input required maxLength={150} value={form.specName} onChange={(event) => setForm((current) => ({ ...current, specName: event.target.value }))} placeholder="Ví dụ: Dung lượng pin" disabled={!editingId && inactiveVariant} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-normal outline-none focus:border-blue-500 disabled:bg-slate-100" />
        </label>
        <label className="text-xs font-semibold text-slate-700">Giá trị <span className="text-red-500">*</span>
          <input required maxLength={500} value={form.specValue} onChange={(event) => setForm((current) => ({ ...current, specValue: event.target.value }))} placeholder="Ví dụ: 4422" disabled={!editingId && inactiveVariant} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-normal outline-none focus:border-blue-500 disabled:bg-slate-100" />
        </label>
        <label className="text-xs font-semibold text-slate-700">Đơn vị <span className="font-normal text-slate-500">(tùy chọn)</span>
          <input maxLength={50} value={form.unit} onChange={(event) => setForm((current) => ({ ...current, unit: event.target.value }))} placeholder="GB, inch, mAh…" disabled={!editingId && inactiveVariant} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-normal outline-none focus:border-blue-500 disabled:bg-slate-100" />
        </label>
      </div>
      {formError && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>}
      <div className="mt-3 flex justify-end">
        <button type="submit" disabled={isSaving || (!editingId && inactiveVariant)} className="inline-flex h-9 items-center gap-2 rounded-lg bg-slate-900 px-4 text-xs font-bold text-white hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50">
          {isSaving ? <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" /> : <Check className="h-3.5 w-3.5" aria-hidden="true" />}
          {isSaving ? 'Đang lưu…' : editingId ? 'Lưu thay đổi' : 'Thêm thông số'}
        </button>
      </div>
    </form>
  );
}
