import { httpClient } from '../httpClient';
import type {
  BrandRevenueResponse, CategoryRevenueResponse, DashboardDateQuery,
  DashboardOverviewResponse, OrderStatusSummaryResponse, RevenueGroupBy,
  RevenuePointResponse, VariantSalesPerformanceResponse,
} from '../dto/dashboard.dto';

type RevenueQuery = DashboardDateQuery & { groupBy?: RevenueGroupBy };
type ProductsQuery = DashboardDateQuery & { limit?: number };

const authorization = (token: string) => ({ headers: { Authorization: `Bearer ${token}` } });

export const dashboardApi = {
  overview: async (token: string, params: DashboardDateQuery, signal?: AbortSignal) =>
    (await httpClient.get<DashboardOverviewResponse>('/dashboard/overview', { ...authorization(token), params, signal })).data,
  revenue: async (token: string, params: RevenueQuery, signal?: AbortSignal) =>
    (await httpClient.get<RevenuePointResponse[]>('/dashboard/revenue', { ...authorization(token), params, signal })).data,
  topSelling: async (token: string, params: ProductsQuery, signal?: AbortSignal) =>
    (await httpClient.get<VariantSalesPerformanceResponse[]>('/dashboard/products/top-selling', { ...authorization(token), params, signal })).data,
  leastSelling: async (token: string, params: ProductsQuery, signal?: AbortSignal) =>
    (await httpClient.get<VariantSalesPerformanceResponse[]>('/dashboard/products/least-selling', { ...authorization(token), params, signal })).data,
  orderStatus: async (token: string, params: DashboardDateQuery, signal?: AbortSignal) =>
    (await httpClient.get<OrderStatusSummaryResponse[]>('/dashboard/orders/status-summary', { ...authorization(token), params, signal })).data,
  categoryRevenue: async (token: string, params: DashboardDateQuery, signal?: AbortSignal) =>
    (await httpClient.get<CategoryRevenueResponse[]>('/dashboard/categories/revenue', { ...authorization(token), params, signal })).data,
  brandRevenue: async (token: string, params: DashboardDateQuery, signal?: AbortSignal) =>
    (await httpClient.get<BrandRevenueResponse[]>('/dashboard/brands/revenue', { ...authorization(token), params, signal })).data,
};
