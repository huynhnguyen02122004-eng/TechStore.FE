import { useQuery } from '@tanstack/react-query';
import { flattenCategories } from '../productForm';
import { productQueryKeys, type ProductFilters } from '../productQueryKeys';
import { useProductRequest } from './useProductRequest';

export function useAdminProducts(filters: ProductFilters) {
  const { request, accountId, enabled } = useProductRequest();
  const productsQuery = useQuery({
    queryKey: productQueryKeys.list(accountId, filters),
    queryFn: ({ signal }) => request(async (service, token) => {
      const result = await service.getProducts({
        pageIndex: filters.pageIndex, pageSize: 10,
        searchTerm: filters.searchTerm || undefined, status: filters.statusFilter,
      }, token, signal);
      return {
        items: await service.getProductsWithPrimaryImages(result.items, signal),
        totalCount: result.totalCount, totalPages: Math.max(1, result.totalPages || 1),
      };
    }),
    enabled,
    retry: false,
  });
  const resourcesQuery = useQuery({
    queryKey: productQueryKeys.resources(accountId),
    queryFn: ({ signal }) => request(async (service, token) => {
      const [categories, brands] = await Promise.all([service.getCategories(token, {}, signal), service.getBrands(token, signal)]);
      return { categories: flattenCategories(categories), brands };
    }),
    enabled,
    retry: false,
  });
  return { productsQuery, resourcesQuery };
}
