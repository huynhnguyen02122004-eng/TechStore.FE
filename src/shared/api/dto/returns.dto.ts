export type ReturnStatus = 'Requested' | 'Approved' | 'Rejected' | 'Returning' | 'Received' | 'Completed';

export interface CreateReturnRequest {
  orderId: string;
  reason: string;
  items: { orderItemId: string; quantity: number; condition: string; note?: string | null }[];
}

export interface RejectReturnRequest {
  rejectionReason?: string | null;
}

export interface ReceiveReturnRequest {
  items: { returnItemId: string; condition: string; restockQuantity: number; note?: string | null }[];
}

export interface ReturnResponse {
  id: string;
  orderId: string;
  orderCode: string;
  requestedByUserId: string;
  customerName: string;
  customerEmail: string;
  status: ReturnStatus;
  reason: string;
  rejectionReason?: string | null;
  requestedAt: string;
  approvedAt?: string | null;
  receivedAt?: string | null;
  completedAt?: string | null;
  itemCount: number;
}

export interface ReturnItemResponse {
  id: string;
  orderItemId: string;
  sku: string;
  productName: string;
  variantName: string;
  unitPrice: number;
  quantity: number;
  condition: string;
  restockQuantity: number;
  note?: string | null;
}

export interface ReturnDetailResponse extends ReturnResponse {
  approvedByUserId?: string | null;
  items: ReturnItemResponse[];
}

export interface MyReturnsQuery {
  pageNumber?: number;
  pageSize?: number;
  searchTerm?: string;
  sortBy?: string;
  isDescending?: boolean;
  status?: ReturnStatus;
}

export interface ReturnsQuery extends MyReturnsQuery {
  orderId?: string;
  fromDate?: string;
  toDate?: string;
}
