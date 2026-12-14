import type { ProductResponse, ProductStatusFilter, ProductStatus } from '../../../../shared/api/dto/catalog.dto.ts';

export interface ProductFilters {
  pageIndex: number;
  searchTerm: string;
  statusFilter: ProductStatusFilter;
}

export interface AdminProductListData {
  items: ProductResponse[];
  totalCount: number;
  totalPages: number;
}

export const productQueryKeys = {
  lists: (accountId: string | null) => ['admin-products', accountId, 'list'] as const,
  list: (accountId: string | null, filters: ProductFilters) => [...productQueryKeys.lists(accountId), filters] as const,
  resources: (accountId: string | null) => ['admin-product-resources', accountId] as const,
  variants: (accountId: string | null, productId: string) => ['admin-product-variants', accountId, productId] as const,
  images: (accountId: string | null, productId: string) => ['admin-product-images', accountId, productId] as const,
};

export function applyProductStatus(data: AdminProductListData, productId: string, status: ProductStatus, filter: ProductStatusFilter): AdminProductListData {
  if (!data.items.some((product) => product.id === productId)) return data;
  const included = filter === 'ALL' || filter === status;
  return {
    ...data,
    items: included ? data.items.map((product) => product.id === productId ? { ...product, status } : product) : data.items.filter((product) => product.id !== productId),
    totalCount: included ? data.totalCount : Math.max(0, data.totalCount - 1),
  };
}
