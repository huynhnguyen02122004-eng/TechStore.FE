export interface DashboardDateQuery {
  fromDate?: string;
  toDate?: string;
}

export type RevenueGroupBy = 'day' | 'month' | 'year';

export interface DashboardOverviewResponse {
  totalRevenue: number;
  totalPaidOrders: number;
  averageOrderValue: number;
  pendingProcessingOrders: number;
  shippingOrders: number;
  newCustomersCount: number;
  lowStockVariantsCount: number;
  pendingReturnsCount: number;
  draftGoodsReceiptsCount: number;
}

export interface RevenuePointResponse {
  period: string;
  revenue: number;
  orderCount: number;
  itemsSold: number;
}

export interface VariantSalesPerformanceResponse {
  variantId: string;
  productId: string;
  sku: string;
  productName: string;
  variantName: string;
  sellingPrice: number;
  quantitySold: number;
  revenue: number;
  availableStock: number;
}

export interface OrderStatusSummaryResponse {
  status: string;
  orderCount: number;
  totalAmount: number;
  percentage: number;
}

export interface CategoryRevenueResponse {
  id: string;
  name: string;
  quantitySold: number;
  revenue: number;
  percentage: number;
}

export type BrandRevenueResponse = CategoryRevenueResponse;
