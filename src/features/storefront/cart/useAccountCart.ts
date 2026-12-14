import { useEffect, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { cartUpdatedEvent, getAccountCart } from './cartService';
import { useAuthSession } from '../../../shared/auth/useAuthSession';

export const accountCartQueryKey = (accountId: string | null, version: number) =>
  ['storefront', 'cart', accountId, version] as const;

export function useAccountCart() {
  const { accessToken, accountId, version } = useAuthSession();
  const queryClient = useQueryClient();
  const queryKey = useMemo(() => accountCartQueryKey(accountId, version), [accountId, version]);
  const cartQuery = useQuery({
    queryKey,
    queryFn: ({ signal }) => {
      if (!accessToken) throw new Error('Vui lòng đăng nhập để xem giỏ hàng.');
      return getAccountCart(accessToken, signal);
    },
    enabled: Boolean(accessToken),
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  useEffect(() => {
    const refreshCart = () => {
      void queryClient.invalidateQueries({ queryKey });
    };
    window.addEventListener(cartUpdatedEvent, refreshCart);
    return () => window.removeEventListener(cartUpdatedEvent, refreshCart);
  }, [queryClient, queryKey]);

  return { accessToken, accountId, version, cartQuery };
}
