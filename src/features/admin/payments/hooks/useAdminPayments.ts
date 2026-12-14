import { useQuery } from '@tanstack/react-query';
import { checkoutService } from '../../../../shared/api/endpoints/checkoutApi';
import { useAuthenticatedRequest } from '../../../../shared/auth/useAuthenticatedRequest';

export function useAdminPayments() {
  const { request, accountId, enabled } = useAuthenticatedRequest();

  return useQuery({
    queryKey: ['admin', 'payments', accountId],
    queryFn: async ({ signal }) => {
      const orders = await request((token) => checkoutService.getAllOrders(token, undefined, {}, signal));
      const paymentsByOrder = await Promise.all(orders.map(async (order) => {
        const payments = await request((token) => checkoutService.getPaymentByOrderId(token, order.id, signal));
        return payments.map((payment) => ({
          ...payment,
          orderId: order.id,
          orderCode: order.orderCode,
          orderStatus: order.status,
          customerName: order.customerName ??
            (typeof order.shippingAddress === 'object' ? order.shippingAddress.recipientName : undefined),
          grandTotal: order.grandTotal,
          paymentMethod: payment.method ?? order.paymentMethod,
          createdAt: payment.createdAt ?? order.createdAt,
        }));
      }));
      return paymentsByOrder.flat();
    },
    enabled,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}
