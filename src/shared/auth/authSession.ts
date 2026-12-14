import type { AuthResponse, UserProfile } from '../api/dto/auth.dto.ts';

export const authSessionUpdatedEvent = 'techstore-auth-session-updated';

const sessionKeys = ['accessToken', 'user', 'tokenType', 'accessTokenExpiresAtUtc'];

export interface AuthSession {
  accessToken: string | null;
  user: UserProfile | null;
  accountId: string | null;
  /** Changes on logout/account replacement, but stays stable during token refresh. */
  version: number;
}

let snapshot: AuthSession = { accessToken: null, user: null, accountId: null, version: 0 };

let savedUserJson: string | null = null;

const sessionTokens = new Set<string>();

function activeStorage() {
  return sessionStorage.getItem('accessToken') ? sessionStorage : localStorage;
}

export function getCurrentAccessToken(): string | null {
  return activeStorage().getItem('accessToken');
}

export function getAuthSession(): AuthSession {
  const storage = activeStorage();
  const accessToken = storage.getItem('accessToken');
  const userJson = accessToken ? storage.getItem('user') : null;
  if (accessToken === snapshot.accessToken && userJson === savedUserJson) return snapshot;

  let user: UserProfile | null = null;
  try {
    const value: unknown = userJson ? JSON.parse(userJson) : null;
    if (value && typeof value === 'object' && 'id' in value && typeof value.id === 'string') {
      user = value as UserProfile;
    }
  } catch { /* Invalid browser data represents an unknown profile. */ }

  const accountId = user?.id ?? null;
  const changedAccount = accountId !== snapshot.accountId ||
    Boolean(accessToken) !== Boolean(snapshot.accessToken) ||
    (!accountId && accessToken !== snapshot.accessToken);
  if (changedAccount) sessionTokens.clear();
  snapshot = { accessToken, user, accountId, version: snapshot.version + Number(changedAccount) };
  if (accessToken) sessionTokens.add(accessToken);
  savedUserJson = userJson;
  return snapshot;
}

export function isCurrentSessionToken(token: string): boolean {
  getAuthSession();
  return sessionTokens.has(token);
}

export function getSavedUserProfile(): UserProfile | null {
  return getAuthSession().user;
}

export function getSignedInUserName(): string | null {
  const fullName = getSavedUserProfile()?.fullName;
  return typeof fullName === 'string' ? fullName.trim() || null : null;
}

export function updateSavedProfileDetails(details: Pick<UserProfile, 'fullName' | 'phone'>) {
  const storage = sessionStorage.getItem('accessToken') ? sessionStorage : localStorage;
  const savedUser = storage.getItem('user');
  if (savedUser) {
    try {
      storage.setItem('user', JSON.stringify({ ...JSON.parse(savedUser), fullName: details.fullName, phone: details.phone }));
    } catch { /* Keep the API result as the source of truth. */ }
  }
  window.dispatchEvent(new Event(authSessionUpdatedEvent));
}

export function subscribeAuthSession(listener: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || sessionKeys.includes(event.key)) listener();
  };
  window.addEventListener(authSessionUpdatedEvent, listener);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(authSessionUpdatedEvent, listener);
    window.removeEventListener('storage', onStorage);
  };
}

export function saveAuthSession(response: AuthResponse, rememberMe: boolean, preserveSession = false) {
  const previous = getAuthSession();
  const storage = rememberMe ? localStorage : sessionStorage;
  const previousStorage = rememberMe ? sessionStorage : localStorage;
  storage.setItem('accessToken', response.accessToken);
  storage.setItem('user', JSON.stringify(response.user));
  if (response.tokenType) storage.setItem('tokenType', response.tokenType);
  else storage.removeItem('tokenType');
  if (response.expiresAtUtc) storage.setItem('accessTokenExpiresAtUtc', response.expiresAtUtc);
  else storage.removeItem('accessTokenExpiresAtUtc');
  for (const key of sessionKeys) previousStorage.removeItem(key);
  clearLegacyBrowserData();
  getAuthSession();
  if (!preserveSession && snapshot.version === previous.version) {
    snapshot = { ...snapshot, version: snapshot.version + 1 };
    sessionTokens.clear();
    sessionTokens.add(response.accessToken);
  }
  window.dispatchEvent(new Event(authSessionUpdatedEvent));
}

export function clearAuthSession() {
  getAuthSession();
  for (const storage of [localStorage, sessionStorage]) {
    for (const key of sessionKeys) storage.removeItem(key);
  }
  clearLegacyBrowserData();
  getAuthSession();
  window.dispatchEvent(new Event(authSessionUpdatedEvent));
}

export function clearLegacyBrowserData() {
  for (const storage of [localStorage, sessionStorage]) {
    for (let index = storage.length - 1; index >= 0; index -= 1) {
      const key = storage.key(index);
      if (key && (key === 'techstore-guest-cart' || key.startsWith('techstore-demo-'))) storage.removeItem(key);
    }
  }
}
