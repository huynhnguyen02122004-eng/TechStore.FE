import { ArrowLeft, ArrowRight, PackageCheck } from "lucide-react";
import type { ProductImageResponse, ProductResponse, ProductVariantResponse } from '../../../../shared/api/endpoints/catalogApi';
import { formatCurrency } from '../productDetailHelpers';

interface Props {
  product: ProductResponse;
  selectedImage: string | undefined;
  setIsImageLightboxOpen: (value: boolean) => void;
  images: ProductImageResponse[];
  moveImage: (direction: -1 | 1) => void;
  variants: ProductVariantResponse[];
  selectedVariantId: string;
  setSelectedVariantId: (value: string) => void;
  setSelectedImageIndex: (value: number) => void;
  selectedImageIndex: number;
}

export function ProductGallery({
  product,
  selectedImage,
  setIsImageLightboxOpen,
  images,
  moveImage,
  variants,
  selectedVariantId,
  setSelectedVariantId,
  setSelectedImageIndex,
  selectedImageIndex,
}: Props) {
  return (
    <section aria-label="Thư viện ảnh sản phẩm" className="min-w-0 overflow-hidden rounded-2xl bg-white p-4 shadow-sm sm:p-6">
      <div className="relative flex h-[360px] items-center justify-center sm:h-[500px]">
        {selectedImage ? (
          <button
            type="button"
            onClick={() => setIsImageLightboxOpen(true)}
            aria-label="Phóng to ảnh sản phẩm"
            className="h-full w-full cursor-zoom-in rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <img
              src={selectedImage}
              alt={product.name}
              className="h-full w-full object-contain"
            />
          </button>
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-slate-50 text-slate-400">
            <PackageCheck className="h-16 w-16" />
            <p className="mt-3 text-sm">Chưa có hình ảnh sản phẩm</p>
          </div>
        )}
        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => moveImage(-1)}
              className="absolute left-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-slate-200 bg-white/95 text-slate-600 shadow-sm transition hover:bg-blue-50 hover:text-blue-600"
              aria-label="Ảnh trước"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => moveImage(1)}
              className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-slate-200 bg-white/95 text-slate-600 shadow-sm transition hover:bg-blue-50 hover:text-blue-600"
              aria-label="Ảnh tiếp theo"
            >
              <ArrowRight className="h-5 w-5" />
            </button>
          </>
        )}
      </div>
    
      {variants.length > 0 && <fieldset className="mt-5 border-t border-slate-100 pt-5">
        <legend className="mb-3 text-sm font-bold text-slate-800">Chọn cấu hình</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {variants.map((variant) => <label key={variant.id} className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition ${selectedVariantId === variant.id ? 'border-blue-500 bg-blue-50 ring-1 ring-blue-500' : 'border-slate-200 hover:border-blue-300'}`}>
            <input type="radio" name="variant" checked={selectedVariantId === variant.id} onChange={() => { setSelectedVariantId(variant.id); setSelectedImageIndex(0); }} className="h-4 w-4 accent-blue-600" />
            <img src={images.find((image) => image.isPrimary)?.imageUrl ?? images[0]?.imageUrl ?? product.imageUrl ?? ''} alt="" className="h-12 w-12 rounded-lg bg-white object-contain" />
            <span className="min-w-0"><span className="block truncate text-sm font-semibold">{variant.variantName}</span><span className="mt-1 block text-sm font-bold text-red-600">{formatCurrency(variant.price)}</span></span>
          </label>)}
        </div>
      </fieldset>}
    
      {images.length > 1 && (
        <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
          {images.map((image, index) => (
            <button
              key={image.id || image.imageUrl}
              type="button"
              onClick={() => setSelectedImageIndex(index)}
              aria-label={`Xem ảnh ${index + 1}`}
              aria-pressed={index === selectedImageIndex}
              className={`h-[68px] w-[68px] shrink-0 overflow-hidden rounded-lg border-2 bg-white p-1 transition ${
                index === selectedImageIndex ? 'border-blue-500' : 'border-slate-200 hover:border-slate-400'
              }`}
            >
              <img src={image.imageUrl} alt="" className="h-full w-full object-contain" />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
