import type { ProductVariantResponse, VariantSpecificationResponse } from '../../../../shared/api/endpoints/catalogApi';

interface Props {
  selectedVariant: ProductVariantResponse | undefined;
  isLoadingSpecifications: boolean;
  specificationError: string | null;
  specifications: VariantSpecificationResponse[];
}

export function ProductSpecifications({
  selectedVariant,
  isLoadingSpecifications,
  specificationError,
  specifications,
}: Props) {
  return (
    <section id="specifications" className="mt-6 scroll-mt-32 overflow-hidden rounded-2xl bg-white shadow-sm">
      <div className="border-b border-slate-100 px-5 py-4">
        <h2 className="text-lg font-bold text-slate-800">Thông số kỹ thuật</h2>
        {selectedVariant && <p className="mt-1 text-xs text-slate-500">{selectedVariant.variantName}</p>}
      </div>
      {isLoadingSpecifications ? (
        <div className="space-y-3 p-5" aria-live="polite">
          <div className="h-10 animate-pulse rounded-lg bg-slate-100" />
          <div className="h-10 animate-pulse rounded-lg bg-slate-100" />
          <div className="h-10 animate-pulse rounded-lg bg-slate-100" />
        </div>
      ) : specificationError ? (
        <p role="alert" className="px-5 py-4 text-sm text-red-700">{specificationError}</p>
      ) : specifications.length > 0 ? (
        <dl className="divide-y divide-slate-100">
          {specifications.map((spec, index) => (
            <div key={spec.id || `${spec.specName}-${index}`} className="grid grid-cols-[40%_60%] px-5 py-3 text-sm even:bg-slate-50">
              <dt className="font-medium text-slate-500">{spec.specName}</dt>
              <dd className="text-slate-800">{spec.specValue}{spec.unit ? ` ${spec.unit}` : ''}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="px-5 py-4 text-sm text-slate-500">
          {selectedVariant ? 'Chưa có thông số cho cấu hình này.' : 'Chưa có thông số sản phẩm.'}
        </p>
      )}
    </section>
  );
}
