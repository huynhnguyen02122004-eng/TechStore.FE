import type { AxiosRequestConfig } from 'axios';
import { httpClient as axiosInstance } from '../httpClient';
import type {
  BrandMutation,
  BrandResponse,
  BrandQuery,
  CategoryMutation,
  CreateCategoryMutation,
  CategoryQuery,
  CategoryResponse,
  CategoryDetailResponse,
  CategoryTreeNode,
  CategoryBreadcrumbItem,
  PagedResult,
  ProductImageMutation,
  ProductImageResponse,
  ProductMutation,
  ProductQuery,
  ProductResponse,
  ProductStatus,
  UpdateProductStatusRequest,
  ProductVariantMutation,
  ProductVariantQuery,
  ProductVariantResponse,
  CreateVariantSpecificationRequest,
  UpdateVariantSpecificationRequest,
  VariantSpecificationQuery,
  VariantSpecificationResponse,
} from '../dto/catalog.dto';

export type {
  BrandMutation,
  BrandResponse,
  BrandQuery,
  CategoryMutation,
  CreateCategoryMutation,
  CategoryQuery,
  CategoryResponse,
  CategoryDetailResponse,
  CategoryTreeNode,
  CategoryBreadcrumbItem,
  PagedResult,
  ProductImageMutation,
  ProductImageResponse,
  ProductMutation,
  ProductQuery,
  ProductResponse,
  ProductStatus,
  ProductStatusFilter,
  UpdateProductStatusRequest,
  ProductVariantMutation,
  ProductVariantQuery,
  ProductVariantResponse,
  CreateVariantSpecificationRequest,
  UpdateVariantSpecificationRequest,
  VariantSpecificationQuery,
  VariantSpecificationResponse,
} from '../dto/catalog.dto';

interface ProductPagePayload {
  items?: ProductResponse[];
  pageNumber?: number;
  pageIndex?: number;
  pageSize?: number;
  totalPages?: number;
  totalCount?: number;
  hasPreviousPage?: boolean;
  hasNextPage?: boolean;
}

const unwrapArray = <T,>(data: T[] | { items?: T[] }): T[] =>
  Array.isArray(data) ? data : data.items ?? [];

const withToken = (token: string) => ({
  headers: { Authorization: `Bearer ${token}` },
});

// Admin callers bind their token explicitly; storefront keeps the public client.
const createCatalogService = (adminToken?: string) => {
  const get = <T,>(url: string, config: AxiosRequestConfig = {}) => {
    const isAdmin = adminToken !== undefined;
    const catalogList = /^\/(categories|products|product-variants|product-images|variant-specifications)$/.test(url);
    const categoryTree = url === '/categories/tree';
    return axiosInstance.get<T>(isAdmin && categoryTree ? `/admin${url}` : url, {
      ...config,
      ...(isAdmin ? { headers: { ...config.headers, ...withToken(adminToken).headers } } : {}),
      ...(isAdmin && catalogList ? { params: { ...config.params, includeHidden: true } } : {}),
    });
  };

  const service = {
  getPublicCategoryTree: async (signal?: AbortSignal): Promise<CategoryTreeNode[]> => {
    const response = await axiosInstance.get<CategoryTreeNode[]>('/categories/tree', { signal });
    return response.data;
  },

  getPublicCategoryById: async (id: string, signal?: AbortSignal): Promise<CategoryDetailResponse> => {
    const response = await axiosInstance.get<CategoryDetailResponse>(
      `/categories/${encodeURIComponent(id)}`,
      { signal },
    );
    return response.data;
  },

  getPublicCategoryBreadcrumb: async (
    id: string,
    signal?: AbortSignal,
  ): Promise<CategoryBreadcrumbItem[]> => {
    const response = await axiosInstance.get<CategoryBreadcrumbItem[]>(
      `/categories/${encodeURIComponent(id)}/breadcrumb`,
      { signal },
    );
    return response.data;
  },

  getCategoryTree: async (signal?: AbortSignal): Promise<CategoryTreeNode[]> =>
    (await get<CategoryTreeNode[]>('/categories/tree', { signal })).data,

  getCategories: async (token?: string, query: CategoryQuery = {}, signal?: AbortSignal): Promise<CategoryResponse[]> => {
    const response = await get<CategoryResponse[] | { items: CategoryResponse[] }>(
      '/categories',
      {
        signal,
        params: {
          pageSize: query.pageSize ?? 100,
          sortBy: query.sortBy ?? 'updatedat',
          isDescending: query.isDescending ?? true,
        },
        ...(token ? withToken(token) : {}),
      },
    );
    return unwrapArray(response.data);
  },

  createCategory: async (token: string, category: CreateCategoryMutation): Promise<CategoryResponse> => {
    const response = await axiosInstance.post<CategoryResponse>('/categories', category, withToken(token));
    return response.data;
  },

  updateCategory: async (token: string, categoryId: string, category: CategoryMutation): Promise<void> => {
    await axiosInstance.put(`/categories/${encodeURIComponent(categoryId)}`, category, withToken(token));
  },

  deleteCategory: async (token: string, categoryId: string): Promise<void> => {
    await axiosInstance.delete(`/categories/${encodeURIComponent(categoryId)}`, withToken(token));
  },

  listBrands: async (token?: string, query: BrandQuery = {}, signal?: AbortSignal): Promise<PagedResult<BrandResponse>> => {
    const response = await get<PagedResult<BrandResponse> | BrandResponse[]>(
      '/brands',
      {
        signal,
        params: {
          pageNumber: query.pageNumber ?? 1,
          pageSize: query.pageSize ?? 100,
          searchTerm: query.searchTerm?.trim() || undefined,
          sortBy: query.sortBy ?? 'createdat',
          isDescending: query.isDescending ?? true,
        },
        ...(token ? withToken(token) : {}),
      },
    );
    if (Array.isArray(response.data)) {
      const items = response.data;
      return { items, pageIndex: 1, pageNumber: 1, pageSize: items.length, totalPages: 1, totalCount: items.length, hasPreviousPage: false, hasNextPage: false };
    }
    return response.data;
  },

  getBrands: async (token?: string, signal?: AbortSignal): Promise<BrandResponse[]> =>
    (await service.listBrands(token, { pageNumber: 1, pageSize: 100 }, signal)).items,

  uploadBrandLogo: async (token: string, file: File): Promise<{ logoUrl: string }> => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await axiosInstance.post<{ logoUrl: string }>('/brands/logo', formData, {
      ...withToken(token),
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': undefined },
    });
    return response.data;
  },

  createBrand: async (token: string, brand: BrandMutation): Promise<BrandResponse> => {
    const response = await axiosInstance.post<BrandResponse>('/brands', brand, withToken(token));
    return response.data;
  },

  updateBrand: async (token: string, brandId: string, brand: BrandMutation): Promise<BrandResponse> => {
    const response = await axiosInstance.put<BrandResponse>(`/brands/${encodeURIComponent(brandId)}`, brand, withToken(token));
    return response.data;
  },

  deleteBrand: async (token: string, brandId: string): Promise<void> => {
    await axiosInstance.delete(`/brands/${encodeURIComponent(brandId)}`, withToken(token));
  },

  getProducts: async (
    query: ProductQuery,
    token?: string,
    signal?: AbortSignal,
  ): Promise<PagedResult<ProductResponse>> => {
    const response = await get<ProductPagePayload>('/products', {
      ...(token ? withToken(token) : {}),
      signal,
      params: {
        pageNumber: query.pageNumber ?? query.pageIndex ?? 1,
        pageSize: query.pageSize ?? 12,
        categoryId: query.categoryId || undefined,
        includeDescendants: query.categoryId ? query.includeDescendants : undefined,
        brandId: query.brandId || undefined,
        searchTerm: query.searchTerm?.trim() || undefined,
        sortBy: query.sortBy || 'updatedat',
        isDescending: query.isDescending ?? true,
        status: adminToken !== undefined || token ? query.status || undefined : undefined,
      },
    });
    const data = response.data;
    const items = data.items ?? [];
    const totalCount = data.totalCount ?? items.length;
    const pageSize = query.pageSize ?? 12;
    const pageIndex = data.pageNumber ?? data.pageIndex ?? query.pageNumber ?? query.pageIndex ?? 1;
    const totalPages = data.totalPages ?? Math.max(1, Math.ceil(totalCount / pageSize));
    return {
      pageIndex,
      pageNumber: pageIndex,
      pageSize: data.pageSize ?? pageSize,
      totalPages,
      totalCount,
      hasPreviousPage: data.hasPreviousPage ?? pageIndex > 1,
      hasNextPage: data.hasNextPage ?? pageIndex < totalPages,
      items,
    };
  },

  createProduct: async (token: string, product: ProductMutation): Promise<ProductResponse> => {
    const response = await axiosInstance.post<ProductResponse>('/products', product, withToken(token));
    return response.data;
  },

  updateProduct: async (token: string, productId: string, product: ProductMutation): Promise<ProductResponse> => {
    const response = await axiosInstance.put<ProductResponse>(`/products/${encodeURIComponent(productId)}`, product, withToken(token));
    return response.data;
  },

  updateProductStatus: async (
    token: string,
    productId: string,
    request: UpdateProductStatusRequest,
  ): Promise<ProductResponse> => {
    const response = await axiosInstance.patch<ProductResponse>(
      `/products/${encodeURIComponent(productId)}/status`,
      request,
      withToken(token),
    );
    return response.data;
  },

  getProductById: async (id: string, token?: string, signal?: AbortSignal): Promise<ProductResponse> => {
    const response = await get<ProductResponse>(`/products/${encodeURIComponent(id)}`, { ...(token ? withToken(token) : {}), signal });
    return response.data;
  },

  getVariants: async (productId: string, query: ProductVariantQuery = {}, token?: string, signal?: AbortSignal): Promise<ProductVariantResponse[]> => {
    const response = await get<ProductVariantResponse[] | { items: ProductVariantResponse[] }>(
      '/product-variants',
      {
        ...(token ? withToken(token) : {}),
        signal,
        params: {
          productId,
          sortBy: query.sortBy ?? 'createdat',
          isDescending: query.isDescending ?? true,
        },
      },
    );
    return unwrapArray(response.data);
  },

  getProductImages: async (productId: string, signal?: AbortSignal): Promise<ProductImageResponse[]> => {
    const response = await get<ProductImageResponse[] | { items: ProductImageResponse[] }>(
      '/product-images',
      { params: { productId }, signal },
    );
    return unwrapArray(response.data);
  },

  getProductsWithPrimaryImages: async (
    products: ProductResponse[],
    signal?: AbortSignal,
  ): Promise<ProductResponse[]> =>
    Promise.all(products.map(async (product) => {
      if (product.primaryImageUrl || product.imageUrl) return product;

      try {
        const images = await service.getProductImages(product.id, signal);
        const primaryImage = [...images].sort((a, b) =>
          Number(Boolean(b.isPrimary)) - Number(Boolean(a.isPrimary)) ||
          (a.sortOrder ?? a.displayOrder ?? 0) - (b.sortOrder ?? b.displayOrder ?? 0),
        )[0];

        return primaryImage?.imageUrl
          ? { ...product, primaryImageUrl: primaryImage.imageUrl, imageUrl: primaryImage.imageUrl }
          : product;
      } catch {
        return product;
      }
    })),

  getVariantSpecifications: async (variantId: string): Promise<VariantSpecificationResponse[]> => {
    const response = await get<VariantSpecificationResponse[] | { items: VariantSpecificationResponse[] }>(
      '/variant-specifications',
      { params: { variantId, pageSize: 100 } },
    );
    return unwrapArray(response.data);
  },

  listVariantSpecifications: async (
    query: VariantSpecificationQuery,
  ): Promise<PagedResult<VariantSpecificationResponse>> => {
    const response = await get<PagedResult<VariantSpecificationResponse>>(
      '/variant-specifications',
      {
        params: {
          variantId: query.variantId,
          pageNumber: query.pageNumber ?? 1,
          pageSize: query.pageSize ?? 20,
          searchTerm: query.searchTerm?.trim() || undefined,
          sortBy: query.sortBy ?? 'specname',
          isDescending: query.isDescending ?? false,
        },
      },
    );
    return response.data;
  },

  createVariantSpecification: async (
    token: string,
    data: CreateVariantSpecificationRequest,
  ): Promise<VariantSpecificationResponse> => {
    const response = await axiosInstance.post<VariantSpecificationResponse>(
      '/variant-specifications',
      data,
      withToken(token),
    );
    return response.data;
  },

  updateVariantSpecification: async (
    token: string,
    id: string,
    data: UpdateVariantSpecificationRequest,
  ): Promise<VariantSpecificationResponse> => {
    const response = await axiosInstance.put<VariantSpecificationResponse>(
      `/variant-specifications/${encodeURIComponent(id)}`,
      data,
      withToken(token),
    );
    return response.data;
  },

  deleteVariantSpecification: async (token: string, id: string): Promise<void> => {
    await axiosInstance.delete(`/variant-specifications/${encodeURIComponent(id)}`, withToken(token));
  },

  createVariant: async (token: string, variant: ProductVariantMutation): Promise<ProductVariantResponse> => {
    const response = await axiosInstance.post<ProductVariantResponse>('/product-variants', variant, withToken(token));
    return response.data;
  },

  updateVariant: async (token: string, variantId: string, variant: ProductVariantMutation): Promise<void> => {
    await axiosInstance.put(`/product-variants/${encodeURIComponent(variantId)}`, variant, withToken(token));
  },

  updateVariantStatus: async (token: string, variantId: string, status: ProductStatus): Promise<void> => {
    await axiosInstance.patch(
      `/product-variants/${encodeURIComponent(variantId)}/status`,
      { status },
      withToken(token),
    );
  },

  deleteVariant: async (token: string, variantId: string): Promise<void> => {
    await axiosInstance.delete(`/product-variants/${encodeURIComponent(variantId)}`, withToken(token));
  },

  createProductImage: async (token: string, image: ProductImageMutation): Promise<ProductImageResponse> => {
    const response = await axiosInstance.post<ProductImageResponse>('/product-images', image, withToken(token));
    return response.data;
  },

  uploadProductImage: async (
    token: string,
    file: File,
    image: { productId: string; variantId?: string; isPrimary: boolean; sortOrder: number },
    onUploadProgress?: (progress: number | null) => void,
  ): Promise<ProductImageResponse> => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('productId', image.productId);
    if (image.variantId) formData.append('variantId', image.variantId);
    formData.append('isPrimary', String(image.isPrimary));
    formData.append('sortOrder', String(image.sortOrder));

    const response = await axiosInstance.post<ProductImageResponse>(
      '/product-images/upload',
      formData,
      {
        ...withToken(token),
        headers: {
          ...withToken(token).headers,
          'Content-Type': 'multipart/form-data',
        },
        onUploadProgress: (event) => {
          onUploadProgress?.(event.total ? Math.round((event.loaded / event.total) * 100) : null);
        },
      },
    );
    return response.data;
  },

  updateProductImage: async (token: string, imageId: string, image: ProductImageMutation): Promise<void> => {
    await axiosInstance.put(`/product-images/${encodeURIComponent(imageId)}`, image, withToken(token));
  },

  deleteProductImage: async (token: string, imageId: string): Promise<void> => {
    await axiosInstance.delete(`/product-images/${encodeURIComponent(imageId)}`, withToken(token));
  },
  };
  return service;
};

export const catalogService = createCatalogService();
export const createAdminCatalogService = (token: string) => createCatalogService(token);
