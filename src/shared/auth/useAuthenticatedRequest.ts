import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { clearAuthSession, getAuthSession } from './authSession';
import { AuthSessionChangedError, isUnauthorized, retryWithRefreshedSession } from './authenticatedRequest';
import { useAuthSession } from './useAuthSession';

export function useAuthenticatedRequest() {
  const navigate = useNavigate();
  const { accessToken, accountId, version } = useAuthSession();
  const isCurrentSession = useCallback(() => getAuthSession().version === version, [version]);
  const request = useCallback(async <T,>(operation: (token: string) => Promise<T>): Promise<T> => {
    const session = getAuthSession();
    if (session.version !== version) throw new AuthSessionChangedError();
    if (!session.accessToken) {
      navigate('/login', { replace: true });
      throw new Error('Vui lòng đăng nhập để tiếp tục.');
    }
    try {
      return await retryWithRefreshedSession(session.accessToken, operation);
    } catch (error) {
      if (isUnauthorized(error) && getAuthSession().version === version) {
        clearAuthSession();
        navigate('/login', { replace: true });
      }
      throw error;
    }
  }, [navigate, version]);
  return { request, accountId, enabled: Boolean(accessToken && accountId), isCurrentSession };
}
