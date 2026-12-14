import type { SupplierResponse } from './suppliers.dto';

export type GoodsReceiptStatus = 'Draft' | 'Completed' | 'Cancelled';

export interface GoodsReceiptItemRequest {
  variantId: string;
  quantity: number;
  unitCost: number;
}

export interface CreateGoodsReceiptRequest {
  supplierId: string;
  note?: string | null;
  items: GoodsReceiptItemRequest[];
}

export type UpdateGoodsReceiptRequest = CreateGoodsReceiptRequest;

export interface GoodsReceiptResponse {
  id: string;
  receiptCode: string;
  supplierId: string;
  supplierName: string;
  createdByUserId: string;
  status: GoodsReceiptStatus;
  note?: string | null;
  receivedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface GoodsReceiptItemResponse extends GoodsReceiptItemRequest {
  id: string;
  sku: string;
  variantName: string;
  productName: string;
  lineTotal: number;
}

export interface GoodsReceiptDetailResponse extends Omit<GoodsReceiptResponse, 'supplierId' | 'supplierName'> {
  supplier: SupplierResponse;
  createdByUserName: string;
  items: GoodsReceiptItemResponse[];
}

export interface GoodsReceiptsQuery {
  pageNumber?: number;
  pageSize?: number;
  searchTerm?: string;
  sortBy?: string;
  isDescending?: boolean;
  supplierId?: string;
  status?: GoodsReceiptStatus;
  fromDate?: string;
  toDate?: string;
}
