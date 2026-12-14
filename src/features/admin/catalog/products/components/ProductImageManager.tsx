import { Trash2, Upload } from 'lucide-react';
import type { ProductVariantResponse } from '../../../../../shared/api/dto/catalog.dto';
import type { useProductImages } from '../hooks/useProductImages';

export function ProductImageManager({ model, variants, isLoadingManager }: {
  model: ReturnType<typeof useProductImages>;
  variants: ProductVariantResponse[];
  isLoadingManager: boolean;
}) {
  const { images, imageFile, imagePreviewUrl, imageVariantId, setImageVariantId, imageIsPrimary, setImageIsPrimary,
    imageSortOrder, setImageSortOrder, imageUploadError, isUploadingImage, imageUploadProgress,
    imageFileInputRef, handleImageFileChange, uploadImage, setPrimaryImage, deleteImage } = model;
  return (
    <aside>
      <div className="mb-3">
        <h3 className="font-bold">Hình ảnh sản phẩm</h3>
        <p className="mt-0.5 text-xs text-slate-500">{images.length} hình ảnh</p>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {images.map((image) => (
          <div key={image.id ?? image.imageUrl} className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-2">
            <img src={image.imageUrl} alt="" className="h-24 w-full object-contain" />
            {image.isPrimary && <span className="absolute left-2 top-2 rounded-full bg-blue-600 px-2 py-1 text-[9px] font-bold text-white">Ảnh chính</span>}
            <div className="mt-2 flex gap-1">
              {!image.isPrimary && image.id && <button type="button" onClick={() => setPrimaryImage(image)} className="h-8 flex-1 rounded-md border border-slate-200 text-[10px] font-semibold hover:bg-blue-50">Đặt chính</button>}
              {image.id && <button type="button" onClick={() => deleteImage(image)} className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-500 hover:bg-red-50 hover:text-red-600" aria-label="Xóa hình ảnh"><Trash2 className="h-3.5 w-3.5" /></button>}
            </div>
          </div>
        ))}
      </div>
      <form onSubmit={uploadImage} className="mt-4 space-y-3 rounded-xl border border-slate-200 p-3">
        <div>
          <label htmlFor="product-image-file" className="text-xs font-semibold">Tải ảnh từ thiết bị</label>
          <input
            ref={imageFileInputRef}
            id="product-image-file"
            type="file"
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            onChange={handleImageFileChange}
            disabled={isUploadingImage}
            className="mt-1.5 block w-full cursor-pointer rounded-lg border border-slate-200 bg-white text-xs text-slate-600 file:mr-3 file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-slate-700 hover:file:bg-slate-200 disabled:cursor-not-allowed"
          />
          <p className="mt-1 text-[11px] text-slate-500">JPG, PNG hoặc WEBP · tối đa 5 MB</p>
        </div>

        {imageFile && imagePreviewUrl && (
          <div className="flex items-center gap-3 rounded-lg bg-slate-50 p-2.5">
            <img src={imagePreviewUrl} alt={`Xem trước ${imageFile.name}`} className="h-16 w-16 rounded-md border border-slate-200 bg-white object-contain" />
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-slate-700">{imageFile.name}</p>
              <p className="mt-1 text-[11px] text-slate-500">{(imageFile.size / (1024 * 1024)).toFixed(2)} MB</p>
            </div>
          </div>
        )}

        <label className="block text-xs font-semibold">Gắn với biến thể <span className="font-normal text-slate-500">(không bắt buộc)</span>
          <select value={imageVariantId} onChange={(event) => setImageVariantId(event.target.value)} disabled={isUploadingImage} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-normal outline-none focus:border-blue-500 disabled:bg-slate-50">
            <option value="">Ảnh chung của sản phẩm</option>
            {variants.map((variant) => <option key={variant.id} value={variant.id}>{variant.variantName} · {variant.sku}</option>)}
          </select>
        </label>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-xs font-semibold">Thứ tự hiển thị
            <input type="number" min={0} step={1} value={imageSortOrder} onChange={(event) => setImageSortOrder(Number(event.target.value))} disabled={isUploadingImage} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal outline-none focus:border-blue-500 disabled:bg-slate-50" />
          </label>
          <label className="flex cursor-pointer items-center gap-2 self-end rounded-lg border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-700">
            <input type="checkbox" checked={imageIsPrimary} onChange={(event) => setImageIsPrimary(event.target.checked)} disabled={isUploadingImage} className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500" />
            Đặt làm ảnh đại diện
          </label>
        </div>

        {imageUploadError && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{imageUploadError}</p>}
        {isUploadingImage && (
          <div aria-live="polite" className="space-y-1.5">
            <div className="h-2 overflow-hidden rounded-full bg-slate-100" role={imageUploadProgress === null ? 'status' : 'progressbar'} aria-label="Tiến trình tải ảnh" aria-valuemin={imageUploadProgress === null ? undefined : 0} aria-valuemax={imageUploadProgress === null ? undefined : 100} aria-valuenow={imageUploadProgress ?? undefined}>
              <div className={`h-full rounded-full bg-blue-600 transition-[width] duration-200 ${imageUploadProgress === null ? 'w-1/3 animate-pulse' : ''}`} style={imageUploadProgress === null ? undefined : { width: `${imageUploadProgress}%` }} />
            </div>
            <p className="text-right text-[11px] text-slate-500">{imageUploadProgress === null ? 'Đang tải ảnh...' : `${imageUploadProgress}%`}</p>
          </div>
        )}
        <button type="submit" disabled={isLoadingManager || isUploadingImage || !imageFile} className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-blue-600 text-xs font-bold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50">
          {isUploadingImage ? <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" /> : <Upload className="h-3.5 w-3.5" />}
          {isUploadingImage ? 'Đang tải ảnh...' : 'Tải ảnh lên'}
        </button>
      </form>
    </aside>
  );
}
