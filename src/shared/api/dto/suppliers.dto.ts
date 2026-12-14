export type SupplierStatus = 'ACTIVE' | 'INACTIVE';

export interface CreateSupplierRequest {
  name: string;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
}

export interface UpdateSupplierRequest extends CreateSupplierRequest {
  status: SupplierStatus;
}

export interface SupplierResponse extends UpdateSupplierRequest {
  id: string;
  createdAt: string;
  updatedAt: string;
}

export interface SuppliersQuery {
  pageNumber?: number;
  pageSize?: number;
  searchTerm?: string;
  sortBy?: string;
  isDescending?: boolean;
  status?: SupplierStatus;
}
