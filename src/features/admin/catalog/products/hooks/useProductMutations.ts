import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { ProductStatus } from '../../../../../shared/api/dto/catalog.dto';
import { applyProductStatus, productQueryKeys, type AdminProductListData, type ProductFilters } from '../productQueryKeys';
import { useProductRequest } from './useProductRequest';

export function useProductStatusMutation(onSuccess: (status: ProductStatus) => void, onError: (error: unknown) => void) {
  const client = useQueryClient();
  const { request, accountId, isCurrentSession } = useProductRequest();
  const lists = productQueryKeys.lists(accountId);
  return useMutation({
    mutationFn: ({ productId, nextStatus }: { productId: string; nextStatus: ProductStatus }) =>
      request(async (service, token) => { await service.updateProductStatus(token, productId, { status: nextStatus }); return nextStatus; }),
    onMutate: async ({ productId, nextStatus }) => {
      await client.cancelQueries({ queryKey: lists });
      if (!isCurrentSession()) return;
      const previous = client.getQueriesData<AdminProductListData>({ queryKey: lists });
      previous.forEach(([key, data]) => {
        if (data) client.setQueryData(key, applyProductStatus(data, productId, nextStatus, (key[3] as ProductFilters).statusFilter));
      });
      return { previous };
    },
    onSuccess: (status) => { if (isCurrentSession()) onSuccess(status); },
    onError: (error, _variables, context) => {
      if (!isCurrentSession()) return;
      context?.previous.forEach(([key, data]) => client.setQueryData(key, data));
      onError(error);
    },
    onSettled: () => { if (isCurrentSession()) return client.invalidateQueries({ queryKey: lists }); },
  });
}
