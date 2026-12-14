import { useEffect, useState, type Dispatch, type SetStateAction } from 'react';
import { checkoutService, type OrderDetailsResponse, type PaymentOrderResponse, type ShipmentDetailsResponse } from '../../../../shared/api/endpoints/checkoutApi';
import { retryWithRefreshedSession } from '../../../../shared/auth/authenticatedRequest';
import { getApiError } from '../orderHelpers';

// Keep the existing independent loading/error states and request sequencing.
export function useAdminOrderDetail(token: string, detailOrderId: string | undefined, canManage: boolean,
  setDetailTarget: Dispatch<SetStateAction<OrderDetailsResponse | null>>) {
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [orderPayments, setOrderPayments] = useState<PaymentOrderResponse[]>([]);
  const [isLoadingOrderPayments, setIsLoadingOrderPayments] = useState(false);
  const [orderPaymentsError, setOrderPaymentsError] = useState<string | null>(null);
  const [orderShipments, setOrderShipments] = useState<ShipmentDetailsResponse[]>([]);
  const [isLoadingOrderShipments, setIsLoadingOrderShipments] = useState(false);
  const [orderShipmentsError, setOrderShipmentsError] = useState<string | null>(null);
  useEffect(() => {
    if (!detailOrderId) {
      return;
    }

    let active = true;
    setDetailError(null);
    setIsLoadingDetail(true);
    retryWithRefreshedSession(token, (validToken) => checkoutService.getOrderById(validToken, detailOrderId))
      .then((data) => {
        if (active) {
          setDetailTarget((current) => current && current.id === data.id
            ? { ...current, ...data, paymentMethod: data.paymentMethod ?? current.paymentMethod }
            : data);
        }
      })
      .catch((requestError: unknown) => {
        if (active) setDetailError(getApiError(requestError));
      })
      .finally(() => {
        if (active) setIsLoadingDetail(false);
      });

    return () => {
      active = false;
    };
  }, [token, detailOrderId, setDetailTarget]);

  useEffect(() => {
    if (!detailOrderId || !canManage) return;
    let active = true;
    retryWithRefreshedSession(token, (validToken) => checkoutService.getPaymentByOrderId(validToken, detailOrderId))
      .then((data) => {
        if (active) setOrderPayments(data);
      })
      .catch((requestError: unknown) => {
        if (active) setOrderPaymentsError(getApiError(requestError));
      })
      .finally(() => {
        if (active) setIsLoadingOrderPayments(false);
      });
    return () => {
      active = false;
    };
  }, [token, detailOrderId, canManage]);

  useEffect(() => {
    if (!detailOrderId) return;
    let active = true;
    setIsLoadingOrderShipments(true);
    setOrderShipmentsError(null);
    retryWithRefreshedSession(token, (validToken) => checkoutService.getShipmentsByOrderId(validToken, detailOrderId))
      .then((data) => {
        if (active) setOrderShipments(data);
      })
      .catch((requestError: unknown) => {
        if (active) {
          setOrderShipments([]);
          setOrderShipmentsError(getApiError(requestError));
        }
      })
      .finally(() => {
        if (active) setIsLoadingOrderShipments(false);
      });
    return () => {
      active = false;
    };
  }, [token, detailOrderId]);

  return {
    isLoadingDetail,
    detailError,
    orderPayments,
    setOrderPayments,
    isLoadingOrderPayments,
    setIsLoadingOrderPayments,
    orderPaymentsError,
    setOrderPaymentsError,
    orderShipments,
    setOrderShipments,
    isLoadingOrderShipments,
    setIsLoadingOrderShipments,
    orderShipmentsError,
    setOrderShipmentsError
  };
}
