import { Eye, EyeOff, Pencil, Trash2, X } from 'lucide-react';
import type { ProductResponse } from '../../../../../shared/api/dto/catalog.dto';
import { formatCurrency } from '../productForm';
import { useProductVariants } from '../hooks/useProductVariants';
import { useProductImages } from '../hooks/useProductImages';
import { ProductImageManager } from './ProductImageManager';

export function ProductVariantManager({ product: variantTarget, onClose, onNotice }: {
  product: ProductResponse;
  onClose: () => void;
  onNotice: (notice: string) => void;
}) {
  const variantModel = useProductVariants(variantTarget, onNotice);
  const imageModel = useProductImages(variantTarget, onNotice);
  const { variants, updatingVariantStatusId, editingVariantId, variantForm, setVariantForm,
    startEditVariant, submitVariant, deleteVariant, toggleVariantStatus, resetVariantForm } = variantModel;
  const { isUploadingImage } = imageModel;
  const isLoadingManager = variantModel.busy || imageModel.busy;
  const managerError = variantModel.error || imageModel.error;
  const closeVariantManager = () => { if (!isUploadingImage && !updatingVariantStatusId) onClose(); };
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/50 p-4" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !isLoadingManager && !isUploadingImage && !updatingVariantStatusId) closeVariantManager();
    }}>
      <section role="dialog" aria-modal="true" aria-labelledby="variant-manager-title" className="max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <div className="sticky top-0 z-10 flex items-start justify-between border-b border-slate-100 bg-white px-5 py-4 sm:px-6">
          <div>
            <h2 id="variant-manager-title" className="text-lg font-bold">{variantTarget.name}</h2>
          </div>
          <button type="button" onClick={closeVariantManager} disabled={isUploadingImage || Boolean(updatingVariantStatusId)} aria-label="Đóng" className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-50">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid gap-5 p-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(280px,0.6fr)] sm:p-6">
          <div>
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="font-bold">Biến thể sản phẩm</h3>
                <p className="mt-0.5 text-xs text-slate-500">{variants.length} cấu hình</p>
              </div>
            </div>

            {managerError && <p role="alert" className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{managerError}</p>}
            {isLoadingManager ? (
              <div className="h-24 animate-pulse rounded-xl bg-slate-100" />
            ) : variants.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-sm text-slate-500">Chưa có biến thể nào.</div>
            ) : (
              <div className="space-y-2">
                {variants.map((variant) => (
                  <div key={variant.id} className="flex flex-col gap-3 rounded-xl border border-slate-200 p-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-bold">{variant.variantName}</p>
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${variant.status?.toUpperCase() === 'INACTIVE' ? 'bg-slate-100 text-slate-600' : 'bg-emerald-50 text-emerald-700'}`}>
                          {variant.status?.toUpperCase() === 'INACTIVE' ? 'Ngừng' : 'Đang bán'}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">SKU: <span className="font-mono">{variant.sku}</span></p>
                      <p className="mt-1 text-sm font-semibold text-blue-700">{formatCurrency(variant.price)}</p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <button type="button" onClick={() => startEditVariant(variant)} className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-blue-50 hover:text-blue-700" aria-label={`Sửa biến thể ${variant.sku}`}>
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void toggleVariantStatus(variant)}
                        disabled={Boolean(updatingVariantStatusId) || isLoadingManager}
                        aria-label={`${variant.status?.toUpperCase() === 'INACTIVE' ? 'Mở bán' : 'Ngừng bán'} biến thể ${variant.sku}`}
                        className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50 ${variant.status?.toUpperCase() === 'INACTIVE' ? 'border-emerald-200 text-emerald-700 hover:bg-emerald-50' : 'border-amber-200 text-amber-700 hover:bg-amber-50'}`}
                      >
                        {updatingVariantStatusId === variant.id
                          ? <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current/30 border-t-current" role="status" aria-label="Đang cập nhật trạng thái" />
                          : variant.status?.toUpperCase() === 'INACTIVE' ? <Eye className="h-3.5 w-3.5" aria-hidden="true" /> : <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />}
                        {variant.status?.toUpperCase() === 'INACTIVE' ? 'Mở bán' : 'Ngừng bán'}
                      </button>
                      <button type="button" onClick={() => deleteVariant(variant.id)} className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-red-50 hover:text-red-600" aria-label={`Xóa biến thể ${variant.sku}`}>
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={submitVariant} className="mt-4 rounded-xl border border-slate-200 p-4">
              <h4 className="text-sm font-bold">{editingVariantId ? 'Cập nhật biến thể' : 'Thêm biến thể mới'}</h4>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <label className="text-xs font-semibold">Tên cấu hình (ví dụ: 256GB · Đen)
                  <input value={variantForm.variantName} onChange={(event) => setVariantForm((current) => ({ ...current, variantName: event.target.value }))} placeholder="Ví dụ: 256 GB · Đen" className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal outline-none focus:border-blue-500" />
                </label>
                <label className="text-xs font-semibold">SKU
                  <input value={variantForm.sku} onChange={(event) => setVariantForm((current) => ({ ...current, sku: event.target.value }))} placeholder="TP-PRO-256-BLK" className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal outline-none focus:border-blue-500" />
                </label>
                <label className="text-xs font-semibold">Giá (VNĐ)
                  <input type="number" min={0} step={1000} value={variantForm.price} onChange={(event) => setVariantForm((current) => ({ ...current, price: Number(event.target.value) }))} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal outline-none focus:border-blue-500" />
                </label>
                <label className="text-xs font-semibold">Khối lượng (gram)
                  <input type="number" min={0} step={1} value={variantForm.weightGrams ?? 0} onChange={(event) => setVariantForm((current) => ({ ...current, weightGrams: Number(event.target.value) }))} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal outline-none focus:border-blue-500" />
                </label>
                <label className="text-xs font-semibold">Chiều dài (cm)
                  <input type="number" min={0} step="any" value={variantForm.lengthCm ?? 0} onChange={(event) => setVariantForm((current) => ({ ...current, lengthCm: Number(event.target.value) }))} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal outline-none focus:border-blue-500" />
                </label>
                <label className="text-xs font-semibold">Chiều rộng (cm)
                  <input type="number" min={0} step="any" value={variantForm.widthCm ?? 0} onChange={(event) => setVariantForm((current) => ({ ...current, widthCm: Number(event.target.value) }))} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal outline-none focus:border-blue-500" />
                </label>
                <label className="text-xs font-semibold">Chiều cao (cm)
                  <input type="number" min={0} step="any" value={variantForm.heightCm ?? 0} onChange={(event) => setVariantForm((current) => ({ ...current, heightCm: Number(event.target.value) }))} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal outline-none focus:border-blue-500" />
                </label>
              </div>
              <div className="mt-3 flex justify-end gap-2">
                {editingVariantId && <button type="button" onClick={() => {
                  resetVariantForm();
                }} className="h-9 rounded-lg border border-slate-200 px-3 text-xs font-semibold">Hủy sửa</button>}
                <button type="submit" disabled={isLoadingManager} className="h-9 rounded-lg bg-blue-600 px-4 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-50">
                  {editingVariantId ? 'Cập nhật' : 'Thêm biến thể'}
                </button>
              </div>
            </form>
          </div>

          <ProductImageManager model={imageModel} variants={variants} isLoadingManager={isLoadingManager} />
        </div>
      </section>
    </div>
  );
}
