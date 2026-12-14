import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ProductResponse, ProductVariantMutation, ProductVariantResponse, ProductStatus } from '../../../../../shared/api/dto/catalog.dto';
import { getApiError } from '../../../../../shared/api/apiError';
import { createEmptyVariant, validateVariant } from '../productForm';
import { productQueryKeys } from '../productQueryKeys';
import { useProductRequest } from './useProductRequest';

export function useProductVariants(product: ProductResponse, onNotice: (notice: string) => void) {
  const { request, accountId, enabled, isCurrentSession } = useProductRequest();
  const client = useQueryClient();
  const key = productQueryKeys.variants(accountId, product.id);
  const [editingVariantId, setEditingVariantId] = useState<string | null>(null);
  const [variantForm, setVariantForm] = useState(() => createEmptyVariant(product.id));
  const [error, setError] = useState<string | null>(null);
  const query = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => request((service, token) => service.getVariants(product.id, {}, token, signal)),
    enabled, retry: false,
  });
  const resetVariantForm = () => { setEditingVariantId(null); setVariantForm(createEmptyVariant(product.id)); };
  const save = useMutation({
    mutationFn: async (payload: ProductVariantMutation) => {
      await request(async (service, token) => {
        if (editingVariantId) await service.updateVariant(token, editingVariantId, payload);
        else await service.createVariant(token, payload);
      });
      return request((service, token) => service.getVariants(product.id, {}, token));
    },
    onSuccess: (variants) => { if (isCurrentSession()) { client.setQueryData(key, variants); resetVariantForm(); } },
    onError: (failure) => { if (isCurrentSession()) setError(getApiError(failure)); },
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      await request((service, token) => service.deleteVariant(token, id));
      return request((service, token) => service.getVariants(product.id, {}, token));
    },
    onSuccess: (variants) => { if (isCurrentSession()) client.setQueryData(key, variants); },
    onError: (failure) => { if (isCurrentSession()) setError(getApiError(failure)); },
  });
  const status = useMutation({
    mutationFn: ({ variant, nextStatus }: { variant: ProductVariantResponse; nextStatus: ProductStatus }) =>
      request((service, token) => service.updateVariantStatus(token, variant.id, nextStatus)),
    onSuccess: (_data, { variant, nextStatus }) => {
      if (!isCurrentSession()) return;
      client.setQueryData<ProductVariantResponse[]>(key, (current) => current?.map((item) => item.id === variant.id ? { ...item, status: nextStatus } : item));
      if (editingVariantId === variant.id) setVariantForm((current) => ({ ...current, status: nextStatus }));
      onNotice(nextStatus === 'INACTIVE' ? 'Đã ngừng bán biến thể.' : 'Đã bật bán biến thể.');
    },
    onError: (failure) => { if (isCurrentSession()) setError(getApiError(failure)); },
  });
  const startEditVariant = (variant: ProductVariantResponse) => {
    setEditingVariantId(variant.id);
    setVariantForm({
      productId: product.id, sku: variant.sku, price: variant.price, variantName: variant.variantName,
      weightGrams: variant.weightGrams ?? 0, lengthCm: variant.lengthCm ?? 0,
      widthCm: variant.widthCm ?? 0, heightCm: variant.heightCm ?? 0,
      status: variant.status?.toUpperCase() === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
    });
  };
  const submitVariant = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (save.isPending) return;
    const invalid = validateVariant(variantForm);
    setError(invalid);
    if (!invalid) save.mutate({ ...variantForm, productId: product.id, sku: variantForm.sku.trim(), variantName: variantForm.variantName.trim(),
      weightGrams: variantForm.weightGrams ?? 0, lengthCm: variantForm.lengthCm ?? 0, widthCm: variantForm.widthCm ?? 0, heightCm: variantForm.heightCm ?? 0 });
  };
  const deleteVariant = (id: string) => { if (!remove.isPending) { setError(null); remove.mutate(id); } };
  const toggleVariantStatus = (variant: ProductVariantResponse) => {
    if (status.isPending) return;
    setError(null);
    status.mutate({ variant, nextStatus: variant.status?.toUpperCase() === 'INACTIVE' ? 'ACTIVE' : 'INACTIVE' });
  };
  return {
    variants: query.data ?? [], editingVariantId, variantForm, setVariantForm,
    updatingVariantStatusId: status.isPending ? status.variables.variant.id : null,
    busy: query.isPending || save.isPending || remove.isPending,
    error: error ?? (query.error ? getApiError(query.error) : null),
    startEditVariant, resetVariantForm, submitVariant, deleteVariant, toggleVariantStatus,
  };
}
