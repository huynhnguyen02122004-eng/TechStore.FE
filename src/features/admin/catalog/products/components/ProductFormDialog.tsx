import { X } from 'lucide-react';
import type { BrandResponse, CategoryResponse, ProductResponse } from '../../../../../shared/api/dto/catalog.dto';
import { useProductForm } from '../hooks/useProductForm';

interface Props {
  product: ProductResponse | null;
  categories: CategoryResponse[];
  brands: BrandResponse[];
  onClose: () => void;
  onStart: () => void;
  onSaved: (notice: string) => void;
  onRefreshError: (message: string) => void;
}

export function ProductFormDialog({ product, categories, brands, onClose, onStart, onSaved, onRefreshError }: Props) {
  const { formData, formError, isSaving, updateFormField, submitProduct } = useProductForm({ product, categories, brands, onStart, onSaved, onRefreshError });
  const editingProductId = product?.id;
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/50 p-4" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !isSaving) onClose();
    }}>
      <section role="dialog" aria-modal="true" aria-labelledby="product-form-title" className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="product-form-title" className="text-lg font-bold">{editingProductId ? 'Cập nhật sản phẩm' : 'Thêm sản phẩm'}</h2>
            <p className="mt-1 text-sm text-slate-500">Thông tin cấu hình, giá và ảnh được quản lý ở màn hình biến thể sản phẩm.</p>
          </div>
          <button type="button" onClick={() => onClose()} disabled={isSaving} aria-label="Đóng" className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-50">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={submitProduct} className="mt-5 space-y-4">
          <label className="block text-sm font-semibold">Tên sản phẩm <span className="text-red-500">*</span>
            <input required minLength={1} maxLength={250} value={formData.name} onChange={(event) => updateFormField('name', event.target.value)} placeholder="Ví dụ: Điện thoại Pro 256GB" className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-semibold">Danh mục <span className="text-red-500">*</span>
              <select required value={formData.categoryId} onChange={(event) => updateFormField('categoryId', event.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100">
                <option value="" disabled>Chọn danh mục</option>
                {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
              </select>
            </label>
            <label className="block text-sm font-semibold">Thương hiệu <span className="text-red-500">*</span>
              <select required value={formData.brandId} onChange={(event) => updateFormField('brandId', event.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100">
                <option value="" disabled>Chọn thương hiệu</option>
                {brands.map((brand) => <option key={brand.id} value={brand.id}>{brand.name}</option>)}
              </select>
            </label>
          </div>
          <label className="block text-sm font-semibold">Bảo hành (tháng) <span className="text-red-500">*</span>
              <input required type="number" min={0} step={1} value={formData.warrantyMonths} onChange={(event) => updateFormField('warrantyMonths', Number(event.target.value))} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
          </label>
          <label className="block text-sm font-semibold">Mô tả
            <textarea rows={4} value={formData.description ?? ''} onChange={(event) => updateFormField('description', event.target.value)} placeholder="Nhập mô tả sản phẩm..." className="mt-1.5 w-full resize-y rounded-xl border border-slate-200 px-3 py-2.5 font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
          </label>
          {formError && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>}
          <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => onClose()} disabled={isSaving} className="h-10 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
              Hủy
            </button>
            <button type="submit" disabled={isSaving || categories.length === 0 || brands.length === 0} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-bold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60">
              {isSaving && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />}
              {isSaving ? 'Đang lưu...' : 'Lưu sản phẩm'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
