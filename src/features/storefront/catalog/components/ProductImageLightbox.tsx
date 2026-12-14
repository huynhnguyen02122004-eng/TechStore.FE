import { ArrowLeft, ArrowRight, X } from "lucide-react";
import type { ProductImageResponse, ProductResponse } from '../../../../shared/api/endpoints/catalogApi';

interface Props {
  product: ProductResponse;
  selectedImage: string;
  setIsImageLightboxOpen: (value: boolean) => void;
  images: ProductImageResponse[];
  moveImage: (direction: -1 | 1) => void;
}

export function ProductImageLightbox({
  product,
  selectedImage,
  setIsImageLightboxOpen,
  images,
  moveImage,
}: Props) {
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/90 p-3 sm:p-8"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) setIsImageLightboxOpen(false);
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label={`Ảnh sản phẩm ${product.name}`}
        className="relative flex h-full w-full items-center justify-center"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) setIsImageLightboxOpen(false);
        }}
      >
        <button
          type="button"
          onClick={() => setIsImageLightboxOpen(false)}
          aria-label="Đóng ảnh phóng to"
          className="absolute right-0 top-0 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <X className="h-6 w-6" aria-hidden="true" />
        </button>
        {images.length > 1 && (
          <button
            type="button"
            onClick={() => moveImage(-1)}
            aria-label="Ảnh trước"
            className="absolute left-0 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:left-2"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </button>
        )}
        <img
          src={selectedImage}
          alt={product.name}
          className="max-h-[90vh] max-w-[95vw] select-none object-contain"
        />
        {images.length > 1 && (
          <button
            type="button"
            onClick={() => moveImage(1)}
            aria-label="Ảnh tiếp theo"
            className="absolute right-0 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:right-2"
          >
            <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </button>
        )}
      </section>
    </div>
  );
}
