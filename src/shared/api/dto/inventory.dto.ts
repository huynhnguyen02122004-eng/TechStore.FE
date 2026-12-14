export interface InventoryItem {
  variantId: string;
  sku: string;
  productName: string;
  onHand: number;
  reserved: number;
  available: number;
  lowStockThreshold: number;
  isLowStock: boolean;
  version?: string | number;
  updatedAt?: string;
}

export interface InventoryDetailResponse extends InventoryItem {
  variantName: string;
}

export interface InventoryQuery {
  pageNumber?: number;
  pageSize?: number;
  searchTerm?: string;
  sortBy?: 'sku' | 'productname' | 'onhand' | 'available' | 'updatedat';
  isDescending?: boolean;
}

export interface InventoryTransaction {
  id: string;
  variantId: string;
  sku: string;
  productName: string;
  type: string | number;
  onHandDelta: number;
  reservedDelta: number;
  orderId?: string;
  goodsReceiptId?: string;
  createdByUserId?: string;
  note?: string;
  createdAt?: string;
}

export interface InventoryTransactionQuery {
  pageNumber?: number;
  pageSize?: number;
  sortBy?: string;
  isDescending?: boolean;
  variantId?: string;
  type?: number;
  fromDate?: string;
  toDate?: string;
  orderId?: string;
}

export interface InventoryReservation {
  id: string;
  orderId: string;
  orderItemId: string;
  variantId: string;
  sku: string;
  productName: string;
  quantity: number;
  status: string;
  expiresAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface InventoryReservationQuery {
  pageNumber?: number;
  pageSize?: number;
  sortBy?: string;
  isDescending?: boolean;
  orderId?: string;
  variantId?: string;
  status?: string;
}

export interface InventoryAdjustPayload {
  variantId: string;
  newOnHand: number;
  reason: string;
}
