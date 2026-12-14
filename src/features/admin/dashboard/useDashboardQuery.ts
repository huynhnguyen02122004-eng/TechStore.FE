import { useQuery } from '@tanstack/react-query';
import { useAuthenticatedRequest } from '../../../shared/auth/useAuthenticatedRequest';

export function useDashboardQuery<T>(widget: string, params: object, fetcher: (token: string, signal: AbortSignal) => Promise<T>) {
  const { request, accountId, enabled } = useAuthenticatedRequest();
  return useQuery({
    queryKey: ['dashboard', accountId, widget, params],
    queryFn: ({ signal }) => request((token) => fetcher(token, signal)),
    enabled,
    staleTime: 60_000,
    retry: false,
  });
}
