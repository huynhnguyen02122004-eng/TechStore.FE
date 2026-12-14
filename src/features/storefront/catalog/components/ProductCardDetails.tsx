import { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { catalogService, type ProductResponse } from '../../../../shared/api/endpoints/catalogApi';

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(value);

export function ProductCardDetails({ product }: { product: ProductResponse }) {
  const [price, setPrice] = useState<number | null>(null);
  const [warrantyLabel, setWarrantyLabel] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasPriceError, setHasPriceError] = useState(false);
  const [hasWarrantyError, setHasWarrantyError] = useState(false);

  useEffect(() => {
    let active = true;

    const loadDetails = async () => {
      try {
        const variants = await catalogService.getVariants(product.id);
        const isProductInactive = product.status?.toUpperCase() === 'INACTIVE';
        const defaultVariant = isProductInactive
          ? variants[0]
          : variants.find((variant) => !variant.status || variant.status.toUpperCase() === 'ACTIVE');
        if (!active) return;
        setPrice(typeof defaultVariant?.price === 'number' && Number.isFinite(defaultVariant.price)
          ? defaultVariant.price
          : null);

        if (!defaultVariant) return;
        try {
          const specifications = await catalogService.getVariantSpecifications(defaultVariant.id);
          if (!active) return;
          const warranty = specifications.find((specification) =>
            /bảo hành|warranty/i.test(specification.specName),
          );
          setWarrantyLabel(
            warranty
              ? [warranty.specName.trim(), warranty.specValue.trim(), warranty.unit?.trim()]
                  .filter(Boolean)
                  .join(' ')
              : null,
          );
        } catch {
          if (active) setHasWarrantyError(true);
        }
      } catch {
        if (active) {
          setHasPriceError(true);
          setHasWarrantyError(true);
        }
      } finally {
        if (active) setIsLoading(false);
      }
    };

    void loadDetails();

    return () => {
      active = false;
    };
  }, [product.id, product.status]);

  return (
    <>
      <p className="text-lg font-extrabold text-red-600">
        {isLoading ? 'Đang tải giá…' : hasPriceError ? 'Không thể tải giá' : price === null ? 'Giá đang cập nhật' : formatCurrency(price)}
      </p>
      <span className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
        <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
        {isLoading ? 'Đang tải bảo hành…' : hasWarrantyError ? 'Không thể tải bảo hành' : warrantyLabel ?? 'Thông tin bảo hành đang cập nhật'}
      </span>
    </>
  );
}
