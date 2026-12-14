import type { OrderDetailsResponse, PaymentOrderResponse } from '../../../shared/api/endpoints/checkoutApi';

export type CheckoutResult = {
  order: OrderDetailsResponse;
  payment: {
    status: string;
    paymentReference?: string;
    method?: string;
    provider?: string;
  };
};

export const formatCurrency = (value: number | undefined) =>
  value === undefined
    ? '—'
    : new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(value);

export const formatDate = (value?: string) => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? null
    : new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
};

export const paymentStatusNames: Record<string, string> = {
  '1': 'PENDING',
  '2': 'PAID',
  '3': 'FAILED',
  '4': 'EXPIRED',
  '5': 'REFUNDED',
};

export const normalizePayment = (payment: PaymentOrderResponse): CheckoutResult['payment'] => {
  const rawStatus = String(payment.payment?.status ?? payment.status ?? 'UNKNOWN').toUpperCase();
  return {
    status: paymentStatusNames[rawStatus] ?? rawStatus,
    paymentReference: payment.payment?.paymentReference ?? payment.paymentReference,
    method: String(payment.method ?? payment.paymentMethod ?? '').trim().toUpperCase() || undefined,
    provider: payment.provider?.trim().toUpperCase(),
  };
};

export const isCodPayment = (result: CheckoutResult) => {
  const methods = [
    result.payment.method,
    result.payment.provider,
    result.order.paymentMethod,
  ].map((method) => String(method ?? '').trim().toUpperCase());
  return methods.some((method) => ['1', 'COD', 'CASHONDELIVERY'].includes(method));
};
