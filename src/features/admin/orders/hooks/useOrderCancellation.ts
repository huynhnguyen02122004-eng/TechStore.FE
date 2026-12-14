import { useState, type FormEvent } from 'react';
import { checkoutService, type OrderDetailsResponse } from '../../../../shared/api/endpoints/checkoutApi';
import { retryWithRefreshedSession } from '../../../../shared/auth/authenticatedRequest';
import { validateOrderCancellation, getApiError } from '../orderHelpers';

export function useOrderCancellation(token: string, onCancelled: (target: OrderDetailsResponse, reason: string) => void,
  onReload: () => void, setNotice: (notice: string | null) => void) {
  const [cancelTarget, setCancelTarget] = useState<OrderDetailsResponse | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);
  const cancelOrder = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!cancelTarget) return;
    const reason = cancelReason.trim();
    const invalid = validateOrderCancellation(cancelTarget.status, reason);
    if (invalid) {
      setCancelError(invalid);
      return;
    }

    setIsCancelling(true);
    setCancelError(null);
    setNotice(null);
    try {
      await retryWithRefreshedSession(token, (validToken) =>
        checkoutService.cancelOrder(validToken, cancelTarget.id, reason),
      );
      onCancelled(cancelTarget, reason);
      setCancelTarget(null);
      setCancelReason('');
      onReload();
      setNotice(`Đã hủy đơn ${cancelTarget.orderCode ?? cancelTarget.id}.`);
    } catch (requestError: unknown) {
      setCancelError(getApiError(requestError));
    } finally {
      setIsCancelling(false);
    }
  };

  return { cancelTarget, setCancelTarget, cancelReason, setCancelReason, cancelError, setCancelError, isCancelling, cancelOrder };
}
