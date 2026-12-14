export interface ShippingAddress extends NewShippingAddress {
  id: string;
}

export interface NewShippingAddress {
  recipientName: string;
  phone: string;
  email?: string;
  province: string;
  district: string;
  ward: string;
  streetAddress: string;
  provinceCode?: string;
  districtCode?: string;
  wardCode?: string;
  isDefault?: boolean;
}

export interface LocationOption {
  code: string;
  name: string;
}

export type PaymentMethod = 'COD' | 'VNPAY';

export interface CheckoutShippingAddressRequest {
  receiverName: string;
  receiverPhone: string;
  province: string;
  provinceCode: string;
  district: string;
  districtCode: string;
  ward: string;
  wardCode: string;
  addressLine: string;
}

export interface CheckoutRequest {
  addressId: string | null;
  shippingAddress: CheckoutShippingAddressRequest | null;
  note: string | null;
}

export interface ShippingFeeAddressRequest {
  receiverName: string;
  receiverPhone: string;
  province: string;
  provinceCode: string;
  district: string;
  districtCode: string;
  ward: string;
  wardCode: string;
  addressLine: string;
}

export interface ShippingFeeRequest {
  addressId?: string | null;
  shippingAddress?: ShippingFeeAddressRequest | null;
  note?: string;
}

export interface ShippingFeeResponse {
  subtotal: number;
  shippingFee: number;
  grandTotal: number;
  includesCodFee: boolean;
}

export interface CheckoutResponse {
  id: string;
  orderId?: string;
  userId?: string;
  subtotal?: number;
  subTotal?: number;
  shippingFee: number;
  grandTotal: number;
  shippingAddressId?: string;
  createdAt: string;
  status?: string;
  items?: OrderItemResponse[];
}

export interface PaymentInitiationResponse {
  payment?: PaymentOrderResponse;
  paymentUrl?: string | null;
  paymentReference?: string;
  message?: string;
}

export interface OrderItemResponse {
  id?: string;
  variantId?: string;
  skuSnapshot?: string;
  productNameSnapshot?: string;
  variantNameSnapshot?: string;
  productName?: string;
  name?: string;
  sku?: string;
  variantName?: string;
  imageUrl?: string;
  unitPrice?: number;
  quantity?: number;
  lineTotal?: number;
  totalPrice?: number;
  weightGrams?: number;
  lengthCm?: number;
  widthCm?: number;
  heightCm?: number;
}

export interface OrderDetailsResponse {
  id: string;
  orderId?: string;
  customerId?: string;
  userId?: string;
  orderCode?: string;
  status?: string;
  createdAt?: string;
  updatedAt?: string;
  confirmedAt?: string;
  completedAt?: string;
  cancelledAt?: string;
  cancelReason?: string;
  note?: string;
  customerName?: string;
  customerPhone?: string;
  paymentMethod?: string | number;
  paymentStatus?: string | number;
  subtotal?: number;
  subTotal?: number;
  discountTotal?: number;
  shippingFee?: number;
  discount?: number;
  grandTotal?: number;
  paymentExpiresAt?: string;
  shippingAddress?: ShippingAddress | string;
  shippingAddressId?: string;
  items?: OrderItemResponse[];
  statusHistory?: OrderStatusHistoryResponse[];
}

export interface OrderStatusHistoryResponse {
  fromStatus?: string;
  toStatus: string;
  changedByUserId?: string;
  source?: string;
  note?: string;
  createdAt?: string;
}

export interface ShipmentStatusHistoryResponse {
  id?: string;
  status?: string;
  internalStatus?: string;
  providerStatus?: string;
  description?: string;
  occurredAt?: string;
  createdAt?: string;
  timestamp?: string;
  createdByName?: string;
}

export type ShipmentStatus =
  | 'Created'
  | 'ReadyForPickup'
  | 'PickedUp'
  | 'InTransit'
  | 'Delivering'
  | 'Delivered'
  | 'DeliveryFailed'
  | 'Returning'
  | 'Returned'
  | 'Cancelled';

export type ShipmentProvider = 'GHN' | 'MANUAL';

export type ShipmentRequiredNote =
  | 'KHONGCHOXEMHANG'
  | 'CHOXEMHANGKHONGTHU'
  | 'CHOTHUHANG';

export interface CreateShipmentRequest {
  orderId: string;
  provider: ShipmentProvider;
  serviceCode?: string | null;
  parcelLengthCm?: number | null;
  parcelWidthCm?: number | null;
  parcelHeightCm?: number | null;
  requiredNote: ShipmentRequiredNote;
}

export interface UpdateShipmentStatusRequest {
  status: Exclude<ShipmentStatus, 'Cancelled'>;
  providerStatus?: string;
  description?: string;
  occurredAt?: string;
}

export interface ShipmentDetailsResponse {
  id?: string;
  provider?: string;
  serviceCode?: string;
  providerOrderCode?: string;
  trackingCode?: string;
  shippingFee?: number;
  status?: string;
  orderId?: string;
  orderCode?: string;
  customerName?: string;
  shippingAddress?: ShippingAddress | string;
  createdAt?: string;
  updatedAt?: string;
  handedOverAt?: string;
  deliveredAt?: string;
  estimatedDeliveryAt?: string;
  expectedDeliveryDate?: string;
  estimatedDeliveryDate?: string;
  expectedDeliveryAt?: string;
  statusHistories?: ShipmentStatusHistoryResponse[];
}

export interface PagedShipmentResponse {
  items: ShipmentDetailsResponse[];
  pageNumber: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasPreviousPage?: boolean;
  hasNextPage?: boolean;
}

export interface ShipmentQuery {
  pageNumber: number;
  pageSize: number;
  searchTerm?: string;
  sortBy?: string;
  isDescending?: boolean;
  status?: string;
}

export interface OrderListQuery {
  sortBy?: string;
  isDescending?: boolean;
}

export interface PaymentOrderResponse {
  status?: string | number;
  paymentReference?: string;
  id?: string;
  orderId?: string;
  method?: string | number;
  provider?: string;
  orderCode?: string;
  orderStatus?: string | number;
  customerName?: string;
  amount?: number;
  grandTotal?: number;
  paymentMethod?: string | number;
  providerTransactionId?: string | null;
  paidAt?: string;
  createdAt?: string;
  updatedAt?: string;
  expiresAt?: string | null;
  payment?: {
    status?: string | number;
    paymentReference?: string;
  };
}

export interface PaymentEventResponse {
  id?: string;
  eventType?: string;
  providerStatus?: string;
  payload?: string | null;
  createdAt?: string;
}

export interface PaymentDetailResponse {
  payment: PaymentOrderResponse;
  events: PaymentEventResponse[];
}
