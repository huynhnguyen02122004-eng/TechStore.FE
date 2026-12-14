import type { CategoryFormData, CategoryRow } from '../categoryHelpers';
import type { FormEvent } from 'react';
import { ChevronDown, X } from 'lucide-react';

interface Props {
  isSaving: boolean;
  setIsFormOpen: (value: boolean) => void;
  editingCategoryId: string | null;
  submitCategory: (event: FormEvent<HTMLFormElement>) => void;
  formData: CategoryFormData;
  updateFormField: (field: keyof CategoryFormData, value: string) => void;
  parentOptions: CategoryRow[];
  formError: string | null;
}

export function CategoryFormDialog({
  isSaving,
  setIsFormOpen,
  editingCategoryId,
  submitCategory,
  formData,
  updateFormField,
  parentOptions,
  formError,
}: Props) {
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/50 p-4" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !isSaving) setIsFormOpen(false);
    }}>
      <section role="dialog" aria-modal="true" aria-labelledby="category-form-title" className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="category-form-title" className="text-lg font-bold">{editingCategoryId ? 'Cập nhật danh mục' : 'Thêm danh mục'}</h2>
            <p className="mt-1 text-sm text-slate-500">Thiết lập tên, cấp danh mục và trạng thái hoạt động.</p>
          </div>
          <button type="button" onClick={() => setIsFormOpen(false)} disabled={isSaving} aria-label="Đóng" className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-50">
            <X className="h-5 w-5" />
          </button>
        </div>
    
        <form onSubmit={submitCategory} className="mt-5 space-y-4">
          <label className="block text-sm font-semibold">Tên danh mục <span className="text-red-500">*</span>
            <input
              required
              minLength={1}
              maxLength={150}
              value={formData.name}
              onChange={(event) => updateFormField('name', event.target.value)}
              placeholder="Ví dụ: Điện thoại"
              className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </label>
          <label className="block text-sm font-semibold">Danh mục cha
            <span className="relative mt-1.5 block">
              <select
                value={formData.parentId ?? ''}
                onChange={(event) => updateFormField('parentId', event.target.value)}
                className="h-11 w-full appearance-none rounded-xl border border-slate-200 bg-white px-3 pr-10 font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              >
                <option value="">Không có (danh mục gốc)</option>
                {parentOptions.map(({ category, depth }) => (
                  <option key={category.id} value={category.id}>{`${'— '.repeat(depth)}${category.name}`}</option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            </span>
          </label>
          {editingCategoryId ? <label className="block text-sm font-semibold">Trạng thái hoạt động
            <select
              value={formData.status}
              onChange={(event) => updateFormField('status', event.target.value === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE')}
              disabled={isSaving}
              className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            >
              <option value="ACTIVE">Đang hoạt động</option>
              <option value="INACTIVE">Tạm dừng hoạt động</option>
            </select>
            <span className="mt-1 block text-xs font-normal text-slate-500">Chọn Đang hoạt động để bật lại. Danh mục chỉ hiển thị trên cửa hàng khi các danh mục cha cũng đang hoạt động.</span>
          </label> : <p className="text-xs text-slate-500">Danh mục mới mặc định đang hoạt động.</p>}
          {formError && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>}
          <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => setIsFormOpen(false)} disabled={isSaving} className="h-10 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
              Hủy
            </button>
            <button type="submit" disabled={isSaving} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-bold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60">
              {isSaving && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />}
              {isSaving ? 'Đang lưu...' : 'Lưu danh mục'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
