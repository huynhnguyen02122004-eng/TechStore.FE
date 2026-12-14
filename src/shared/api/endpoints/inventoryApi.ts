import { httpClient as axiosInstance } from '../httpClient';
import type { PagedResult } from '../dto/catalog.dto';
import type {
  InventoryAdjustPayload,
  InventoryDetailResponse,
  InventoryItem,
  InventoryQuery,
  InventoryReservation,
  InventoryReservationQuery,
  InventoryTransaction,
  InventoryTransactionQuery,
} from '../dto/inventory.dto';

const withToken = (token: string) => ({ headers: { Authorization: `Bearer ${token}` } });

type ApiPageResponse<T> = Partial<PagedResult<T>> & {
  pageNumber?: number;
  items?: T[];
};

type InventoryListResponse = ApiPageResponse<InventoryItem> | InventoryItem[];

const normalizePage = <T,>(data: ApiPageResponse<T> | T[], pageNumberRequest = 1, pageSizeRequest = 20): PagedResult<T> => {
  const items = Array.isArray(data) ? data : data.items ?? [];
  const reportedPageNumber = Array.isArray(data) ? pageNumberRequest : data.pageNumber ?? data.pageIndex ?? pageNumberRequest;
  const reportedPageSize = Array.isArray(data) ? pageSizeRequest : data.pageSize ?? pageSizeRequest;
  const pageNumber = reportedPageNumber > 0 ? reportedPageNumber : pageNumberRequest;
  const pageSize = reportedPageSize > 0 ? reportedPageSize : pageSizeRequest;
  const totalCount = Array.isArray(data) ? items.length : data.totalCount ?? items.length;
  const reportedTotalPages = Array.isArray(data) ? Math.ceil(totalCount / pageSize) : data.totalPages ?? Math.ceil(totalCount / pageSize);
  const totalPages = Math.max(1, reportedTotalPages);
  return {
    items,
    pageIndex: pageNumber,
    pageNumber,
    pageSize,
    totalCount,
    totalPages,
    hasPreviousPage: Array.isArray(data) ? pageNumber > 1 : data.hasPreviousPage ?? (pageNumber > 1),
    hasNextPage: Array.isArray(data) ? pageNumber < totalPages : data.hasNextPage ?? (pageNumber < totalPages),
  };
};

const inventoryParams = (query: InventoryQuery) => ({
  pageNumber: query.pageNumber ?? 1,
  pageSize: query.pageSize ?? 20,
  searchTerm: query.searchTerm?.trim() || undefined,
  sortBy: query.sortBy || 'updatedat',
  isDescending: query.isDescending ?? true,
});

export const inventoryService = {
  getAll: async (token: string, query: InventoryQuery = {}): Promise<PagedResult<InventoryItem>> => {
    const response = await axiosInstance.get<InventoryListResponse>('/inventory', {
      ...withToken(token),
      params: inventoryParams(query),
    });
    return normalizePage(response.data, query.pageNumber ?? 1, query.pageSize ?? 20);
  },
  getLowStock: async (token: string, query: InventoryQuery = {}): Promise<PagedResult<InventoryItem>> => {
    const response = await axiosInstance.get<InventoryListResponse>('/inventory/low-stock', {
      ...withToken(token),
      params: inventoryParams(query),
    });
    return normalizePage(response.data, query.pageNumber ?? 1, query.pageSize ?? 20);
  },
  getByVariantId: async (token: string, variantId: string): Promise<InventoryDetailResponse> => {
    const response = await axiosInstance.get<InventoryDetailResponse>(
      `/inventory/${encodeURIComponent(variantId)}`,
      withToken(token),
    );
    return response.data;
  },
  adjust: async (token: string, payload: InventoryAdjustPayload): Promise<void> => {
    await axiosInstance.post('/inventory/adjust', payload, withToken(token));
  },
  updateThreshold: async (token: string, variantId: string, lowStockThreshold: number): Promise<void> => {
    await axiosInstance.put(
      `/inventory/${encodeURIComponent(variantId)}/low-stock-threshold`,
      { lowStockThreshold },
      withToken(token),
    );
  },

  getTransactions: async (token: string, query: InventoryTransactionQuery = {}): Promise<PagedResult<InventoryTransaction>> => {
    const response = await axiosInstance.get<ApiPageResponse<InventoryTransaction>>('/inventory/transactions', {
      ...withToken(token),
      params: {
        PageNumber: query.pageNumber ?? 1,
        PageSize: query.pageSize ?? 20,
        sortBy: query.sortBy ?? 'createdat',
        isDescending: query.isDescending ?? true,
        VariantId: query.variantId || undefined,
        Type: query.type,
        FromDate: query.fromDate || undefined,
        ToDate: query.toDate || undefined,
        OrderId: query.orderId || undefined,
      },
    });
    return normalizePage(response.data, query.pageNumber ?? 1, query.pageSize ?? 20);
  },
  getReservations: async (token: string, query: InventoryReservationQuery = {}): Promise<PagedResult<InventoryReservation>> => {
    const response = await axiosInstance.get<ApiPageResponse<InventoryReservation>>('/inventory/reservations', {
      ...withToken(token),
      params: {
        PageNumber: query.pageNumber ?? 1,
        PageSize: query.pageSize ?? 20,
        sortBy: query.sortBy ?? 'createdat',
        isDescending: query.isDescending ?? true,
        OrderId: query.orderId || undefined,
        VariantId: query.variantId || undefined,
        Status: query.status || undefined,
      },
    });
    return normalizePage(response.data, query.pageNumber ?? 1, query.pageSize ?? 20);
  },
};
