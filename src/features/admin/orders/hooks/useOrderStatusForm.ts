import { useState, type FormEvent } from 'react';
import { checkoutService, type OrderDetailsResponse, type PaymentOrderResponse } from '../../../../shared/api/endpoints/checkoutApi';
import { retryWithRefreshedSession } from '../../../../shared/auth/authenticatedRequest';
import { getApiError, allowedOrderTransitions, validateOrderStatusChange } from '../orderHelpers';

export function useOrderStatusForm(token: string, canManage: boolean, orderPayments: PaymentOrderResponse[],
  onUpdated: (target: OrderDetailsResponse, updatedOrder: OrderDetailsResponse, nextStatus: string) => void,
  onReload: () => void, setNotice: (notice: string | null) => void) {
  const [statusTarget, setStatusTarget] = useState<OrderDetailsResponse | null>(null);
  const [nextStatus, setNextStatus] = useState('Confirmed');
  const [statusNote, setStatusNote] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);
  const getAllowedTransitions = (status?: string | number) =>
    allowedOrderTransitions(status, canManage);
  const openStatusForm = (order: OrderDetailsResponse) => {
    const allowedTransitions = getAllowedTransitions(order.status);
    if (allowedTransitions.length === 0) return;
    setStatusTarget(order);
    setNextStatus(allowedTransitions[0].value);
    setStatusNote('');
    setStatusError(null);
  };

  const updateStatus = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!statusTarget) return;
    const invalid = validateOrderStatusChange(statusTarget.status, nextStatus, statusNote, canManage, orderPayments);
    if (invalid) {
      setStatusError(invalid);
      return;
    }
    setIsUpdating(true);
    setStatusError(null);
    setNotice(null);
    try {
      const updatedOrder = await retryWithRefreshedSession(token, (validToken) =>
        checkoutService.updateOrderStatus(validToken, statusTarget.id, nextStatus, statusNote),
      );
      onUpdated(statusTarget, updatedOrder, nextStatus);
      setStatusTarget(null);
      onReload();
      setNotice(`Đã cập nhật trạng thái đơn ${statusTarget.orderCode ?? statusTarget.id}.`);
    } catch (updateError: unknown) {
      setStatusError(getApiError(updateError));
    } finally {
      setIsUpdating(false);
    }
  };

  return { statusTarget, setStatusTarget, nextStatus, setNextStatus, statusNote, setStatusNote, isUpdating, statusError, getAllowedTransitions, openStatusForm, updateStatus };
}
