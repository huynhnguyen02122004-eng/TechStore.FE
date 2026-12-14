export interface CategoryResponse {
  id: string;
  name: string;
  slug?: string;
  description?: string;
  parentId?: string | null;
  status?: 'ACTIVE' | 'INACTIVE' | string;
  children?: CategoryResponse[];
  sortOrder?: number;
  isVisible?: boolean;
}

export interface CategoryTreeNode {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  status: 'ACTIVE' | 'INACTIVE';
  sortOrder: number;
  isVisible: boolean;
  children: CategoryTreeNode[];
}

export interface CategoryDetailResponse {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  status: 'ACTIVE' | 'INACTIVE';
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryBreadcrumbItem {
  id: string;
  name: string;
  slug: string;
}

export type CategoryStatus = 'ACTIVE' | 'INACTIVE';

export interface CategoryMutation {
  name: string;
  parentId: string | null;
  sortOrder: number;
  status: CategoryStatus;
}

export type CreateCategoryMutation = Omit<CategoryMutation, 'status'>;

export interface CategoryQuery {
  pageSize?: number;
  sortBy?: string;
  isDescending?: boolean;
}

export interface BrandResponse {
  id: string;
  name: string;
  slug?: string;
  logoUrl?: string | null;
  status?: 'ACTIVE' | 'INACTIVE' | string;
  createdAt?: string;
  updatedAt?: string;
}

export type BrandStatus = 'ACTIVE' | 'INACTIVE';

export interface BrandMutation {
  name: string;
  logoUrl?: string | null;
  status?: BrandStatus;
}

export interface BrandQuery {
  pageNumber?: number;
  pageSize?: number;
  searchTerm?: string;
  sortBy?: string;
  isDescending?: boolean;
}

export type ProductStatus = 'ACTIVE' | 'INACTIVE';
export type ProductStatusFilter = 'ALL' | ProductStatus;

export interface ProductResponse {
  id: string;
  name: string;
  slug: string;
  categoryId: string;
  brandId: string;
  description?: string | null;
  categoryName?: string;
  brandName?: string;
  warrantyMonths: number;
  status: ProductStatus;
  createdAt: string;
  updatedAt: string;
  imageUrl?: string;
  primaryImageUrl?: string;
}

export interface ProductMutation {
  categoryId: string;
  brandId: string;
  name: string;
  description?: string;
  warrantyMonths: number;
  status?: ProductStatus;
}

export interface UpdateProductStatusRequest {
  status: ProductStatus;
}

export interface PagedResult<T> {
  items: T[];
  pageIndex: number;
  pageNumber?: number;
  pageSize?: number;
  totalPages: number;
  totalCount: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

export interface ProductQuery {
  pageNumber?: number;
  pageIndex?: number;
  pageSize?: number;
  categoryId?: string;
  includeDescendants?: boolean;
  brandId?: string;
  searchTerm?: string;
  sortBy?: string;
  isDescending?: boolean;
  status?: ProductStatusFilter;
}

export interface ProductVariantResponse {
  id: string;
  productId?: string;
  sku: string;
  /** Backend field: human-readable variant name (e.g. "256GB · Đen") */
  variantName: string;
  price: number;
  weightGrams?: number;
  lengthCm?: number;
  widthCm?: number;
  heightCm?: number;
  status?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProductVariantQuery {
  sortBy?: string;
  isDescending?: boolean;
}

export interface ProductVariantMutation {
  productId: string;
  sku: string;
  variantName: string;
  price: number;
  weightGrams?: number;
  lengthCm?: number;
  widthCm?: number;
  heightCm?: number;
  status?: 'ACTIVE' | 'INACTIVE';
}

export interface ProductImageMutation {
  productId: string;
  imageUrl: string;
  isPrimary?: boolean;
  displayOrder?: number;
}

export interface ProductImageResponse {
  id?: string;
  productId?: string;
  imageUrl: string;
  isPrimary?: boolean;
  displayOrder?: number;
  sortOrder?: number;
}

export interface VariantSpecificationResponse {
  id: string;
  variantId: string;
  /** Backend field name */
  specName: string;
  specValue: string;
  unit: string | null;
}

export interface VariantSpecificationQuery {
  variantId?: string;
  pageNumber?: number;
  pageSize?: number;
  searchTerm?: string;
  sortBy?: 'specname' | 'specvalue';
  isDescending?: boolean;
}

export interface CreateVariantSpecificationRequest {
  variantId: string;
  specName: string;
  specValue: string;
  unit?: string | null;
}

export interface UpdateVariantSpecificationRequest {
  specName: string;
  specValue: string;
  unit?: string | null;
}
