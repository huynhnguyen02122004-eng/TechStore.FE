import { useRef, useState } from 'react';
import { checkoutService, type PaymentDetailResponse, type PaymentOrderResponse } from '../../../../shared/api/endpoints/checkoutApi';
import { retryWithRefreshedSession } from '../../../../shared/auth/authenticatedRequest';
import { getApiError } from '../orderHelpers';

export function useOrderPaymentLog(token: string) {
  const [paymentLogTarget, setPaymentLogTarget] = useState<PaymentDetailResponse | null>(null);
  const [paymentLogError, setPaymentLogError] = useState<string | null>(null);
  const [isLoadingPaymentLog, setIsLoadingPaymentLog] = useState(false);
  const paymentLogRequestId = useRef(0);
  const openPaymentLog = async (payment: PaymentOrderResponse) => {
    const requestId = ++paymentLogRequestId.current;
    setPaymentLogTarget({ payment, events: [] });
    setPaymentLogError(null);
    if (!payment.id) {
      setPaymentLogError('Giao dịch không có ID hợp lệ để tải log.');
      return;
    }
    const paymentId = payment.id;
    setIsLoadingPaymentLog(true);
    try {
      const detail = await retryWithRefreshedSession(token, (validToken) =>
        checkoutService.getPaymentById(validToken, paymentId),
      );
      if (requestId === paymentLogRequestId.current) setPaymentLogTarget(detail);
    } catch (requestError: unknown) {
      if (requestId === paymentLogRequestId.current) setPaymentLogError(getApiError(requestError));
    } finally {
      if (requestId === paymentLogRequestId.current) setIsLoadingPaymentLog(false);
    }
  };

  const closePaymentLog = () => {
    paymentLogRequestId.current += 1;
    setPaymentLogTarget(null);
  };

  return { paymentLogTarget, setPaymentLogTarget, paymentLogError, isLoadingPaymentLog, openPaymentLog, closePaymentLog };
}
