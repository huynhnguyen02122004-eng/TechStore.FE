import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { checkoutService, type NewShippingAddress, type ShippingFeeRequest } from '../../../shared/api/endpoints/checkoutApi';
import { retryWithRefreshedSession } from '../../../shared/auth/authenticatedRequest';
import { buildShippingFeeRequest } from './shippingFeeRequest';

interface UseShippingQuoteOptions {
  token: string | null;
  accountId: string | null;
  sessionVersion: number;
  cartReady: boolean;
  itemCount: number;
  useNewAddress: boolean;
  selectedAddressId: string;
  newAddress: NewShippingAddress;
  note: string;
}

export function useShippingQuote(options: UseShippingQuoteOptions) {
  const {
    token,
    accountId,
    sessionVersion,
    cartReady,
    itemCount,
    useNewAddress,
    selectedAddressId,
    newAddress,
    note,
  } = options;
  const request = useMemo(() => buildShippingFeeRequest({
    cartReady,
    itemCount,
    useNewAddress,
    selectedAddressId,
    newAddress,
    note,
  }), [cartReady, itemCount, useNewAddress, selectedAddressId, newAddress, note]);
  const [debouncedRequest, setDebouncedRequest] = useState<ShippingFeeRequest | null>(null);

  useEffect(() => {
    const timeout = window.setTimeout(
      () => setDebouncedRequest(request),
      request ? 350 : 0,
    );
    return () => window.clearTimeout(timeout);
  }, [request]);

  const isCurrentRequest = Boolean(request && request === debouncedRequest);
  const quoteQuery = useQuery({
    queryKey: ['storefront', 'shipping-fee', accountId, sessionVersion, debouncedRequest],
    queryFn: ({ signal }) => {
      if (!token || !debouncedRequest) throw new Error('Không thể tính phí giao hàng khi thiếu địa chỉ.');
      return retryWithRefreshedSession(token, (validToken) =>
        checkoutService.calculateShippingFee(validToken, debouncedRequest, signal),
      );
    },
    enabled: Boolean(token && debouncedRequest && isCurrentRequest),
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  return {
    quote: isCurrentRequest && !quoteQuery.isFetching && !quoteQuery.isError
      ? quoteQuery.data ?? null
      : null,
    isCalculating: Boolean(request && (!isCurrentRequest || quoteQuery.isFetching)),
    error: isCurrentRequest && quoteQuery.isError ? quoteQuery.error : null,
  };
}
