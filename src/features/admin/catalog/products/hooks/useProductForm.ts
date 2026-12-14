import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { BrandResponse, CategoryResponse, ProductMutation, ProductResponse } from '../../../../../shared/api/dto/catalog.dto';
import { getApiError } from '../../../../../shared/api/apiError';
import { emptyProduct, productPayload, validateProduct } from '../productForm';
import { productQueryKeys } from '../productQueryKeys';
import { useProductRequest } from './useProductRequest';

interface Options {
  product: ProductResponse | null;
  categories: CategoryResponse[];
  brands: BrandResponse[];
  onStart: () => void;
  onSaved: (notice: string) => void;
  onRefreshError: (message: string) => void;
}

export function useProductForm({ product, categories, brands, onStart, onSaved, onRefreshError }: Options) {
  const { request, accountId, isCurrentSession } = useProductRequest();
  const client = useQueryClient();
  const [formData, setFormData] = useState<ProductMutation>(() => product ? {
    name: product.name,
    categoryId: product.categoryId ?? categories.find((item) => item.name === product.categoryName)?.id ?? '',
    brandId: product.brandId ?? brands.find((item) => item.name === product.brandName)?.id ?? '',
    description: product.description ?? '', warrantyMonths: product.warrantyMonths ?? 0,
    status: product.status?.toUpperCase() === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
  } : { ...emptyProduct, categoryId: categories[0]?.id ?? '', brandId: brands[0]?.id ?? '' });
  const [formError, setFormError] = useState<string | null>(null);
  const save = useMutation({
    mutationFn: (payload: ProductMutation) => request((service, token) => product
      ? service.updateProduct(token, product.id, payload) : service.createProduct(token, payload)),
    onSuccess: async () => {
      if (!isCurrentSession()) return;
      onSaved(product ? 'Đã cập nhật sản phẩm.' : 'Đã thêm sản phẩm.');
      try {
        await client.invalidateQueries({ queryKey: productQueryKeys.lists(accountId) });
      } catch (error) {
        if (isCurrentSession()) onRefreshError(`Đã lưu sản phẩm nhưng không thể tải lại danh sách. ${getApiError(error)}`);
      }
    },
    onError: (error) => { if (isCurrentSession()) setFormError(getApiError(error)); },
  });
  const updateFormField = <K extends keyof ProductMutation>(field: K, value: ProductMutation[K]) =>
    setFormData((current) => ({ ...current, [field]: value }));
  const submitProduct = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (save.isPending) return;
    const error = validateProduct(formData);
    setFormError(error);
    if (!error) {
      onStart();
      save.mutate(productPayload(formData));
    }
  };
  return { formData, formError, isSaving: save.isPending, updateFormField, submitProduct };
}
