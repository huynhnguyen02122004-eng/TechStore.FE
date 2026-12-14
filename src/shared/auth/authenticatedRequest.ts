import axios from 'axios';
import { httpClient } from '../api/httpClient.ts';
import type { AuthResponse } from '../api/dto/auth.dto.ts';
import { getAuthSession, isCurrentSessionToken, saveAuthSession } from './authSession.ts';

const refreshRequests = new Map<string, Promise<string>>();

export class AuthSessionChangedError extends Error {
  constructor() {
    super('Phiên đăng nhập đã thay đổi. Vui lòng thử lại.');
    this.name = 'AuthSessionChangedError';
  }
}

export function isUnauthorized(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 401;
}

export async function retryWithRefreshedSession<T>(token: string, request: (token: string) => Promise<T>): Promise<T> {
  const session = getAuthSession();
  if (!isCurrentSessionToken(token)) throw new AuthSessionChangedError();
  const assertCurrentSession = () => {
    if (!session.accessToken || getAuthSession().version !== session.version) throw new AuthSessionChangedError();
  };
  const perform = async (accessToken: string) => {
    assertCurrentSession();
    try {
      const result = await request(accessToken);
      assertCurrentSession();
      return result;
    } catch (error) {
      assertCurrentSession();
      throw error;
    }
  };

  try {
    return await perform(token);
  } catch (error) {
    if (!isUnauthorized(error)) throw error;
  }

  assertCurrentSession();
  const currentToken = getAuthSession().accessToken;
  if (currentToken && currentToken !== token) return perform(currentToken);

  const refreshKey = `${session.version}:${token}`;
  let refreshRequest = refreshRequests.get(refreshKey);
  if (!refreshRequest) {
    const rememberMe = !sessionStorage.getItem('accessToken');
    refreshRequest = (async () => {
      const { data } = await httpClient.post<AuthResponse>('/auth/refresh');
      assertCurrentSession();
      const latestToken = getAuthSession().accessToken;
      if (latestToken && latestToken !== token) return latestToken;
      if (!data.accessToken) throw new Error('API refresh không trả về accessToken.');
      if (data.user.id !== session.accountId) throw new AuthSessionChangedError();
      saveAuthSession(data, rememberMe, true);
      return data.accessToken;
    })();
    refreshRequests.set(refreshKey, refreshRequest);
  }

  try {
    return await perform(await refreshRequest);
  } catch (error) {
    assertCurrentSession();
    throw error;
  } finally {
    if (refreshRequests.get(refreshKey) === refreshRequest) refreshRequests.delete(refreshKey);
  }
}
