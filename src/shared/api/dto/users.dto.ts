export type UserStatus = 1 | 2 | 3;
export type UserRole = 'CUSTOMER' | 'WAREHOUSE_STAFF' | 'SHIPPER' | 'ADMIN' | 'OWNER';

export interface AdminUser {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  status: UserStatus;
  roles: UserRole[];
  createdAt: string;
  updatedAt: string;
  lastLoginAt: string;
}

export interface AdminUserAddress {
  id: string;
  receiverName: string;
  receiverPhone: string;
  province: string;
  provinceCode: string;
  district: string;
  districtCode: string;
  ward: string;
  wardCode: string;
  addressLine: string;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AdminUserDetails extends AdminUser {
  addresses: AdminUserAddress[];
}

export interface PagedUsersResponse {
  items: AdminUser[];
  pageNumber: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

export interface UsersQuery {
  pageNumber: number;
  pageSize: number;
  search?: string;
  role?: UserRole;
  status?: UserStatus;
  sortBy?: string;
  isDescending?: boolean;
}

export interface UpdateUserStatusRequest {
  status: UserStatus;
  reason: string;
}

export interface UpdateUserRolesRequest {
  roles: UserRole[];
}
