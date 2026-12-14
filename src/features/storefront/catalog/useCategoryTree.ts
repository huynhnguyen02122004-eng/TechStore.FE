import { useQuery } from '@tanstack/react-query';
import { catalogService } from '../../../shared/api/endpoints/catalogApi';

export const publicCategoryTreeQueryKey = ['storefront', 'public', 'category-tree'] as const;

export function useCategoryTree() {
  const query = useQuery({
    queryKey: publicCategoryTreeQueryKey,
    queryFn: ({ signal }) => catalogService.getPublicCategoryTree(signal),
    staleTime: 2 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    refetchOnWindowFocus: true,
    retry: 1,
  });

  return {
    categories: query.data ?? [],
    isLoading: query.isFetching,
    error: query.isError ? 'Không thể tải danh mục sản phẩm.' : null,
    retry: () => void query.refetch(),
  };
}
