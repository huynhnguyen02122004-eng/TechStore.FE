import { useCallback } from 'react';
import { createAdminCatalogService } from '../../../../../shared/api/endpoints/catalogApi';
import { getAuthSession } from '../../../../../shared/auth/authSession';
import { useAuthSession } from '../../../../../shared/auth/useAuthSession';
import { useAuthenticatedRequest } from '../../../../../shared/auth/useAuthenticatedRequest';

type CatalogService = ReturnType<typeof createAdminCatalogService>;

export function useProductRequest() {
  const { request, accountId, enabled } = useAuthenticatedRequest();
  const { version } = useAuthSession();
  const catalogRequest = useCallback(<T,>(operation: (service: CatalogService, token: string) => Promise<T>) =>
    request((token) => operation(createAdminCatalogService(token), token)), [request]);
  const isCurrentSession = useCallback(() => getAuthSession().version === version, [version]);
  return { request: catalogRequest, accountId, enabled, isCurrentSession };
}
