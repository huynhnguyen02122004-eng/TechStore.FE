import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { QueryClient } from '@tanstack/react-query';
import { httpClient } from '../src/shared/api/httpClient.ts';
import type { AuthResponse } from '../src/shared/api/dto/auth.dto.ts';
import { authSessionUpdatedEvent, clearAuthSession, getAuthSession, getCurrentAccessToken, getSavedUserProfile, saveAuthSession, updateSavedProfileDetails } from '../src/shared/auth/authSession.ts';
import { AuthSessionChangedError, retryWithRefreshedSession } from '../src/shared/auth/authenticatedRequest.ts';
import { bindAuthQueryCache } from '../src/shared/auth/authQueryCache.ts';

class MemoryStorage {
  values = new Map<string, string>();
  get length() { return this.values.size; }
  key(index: number) { return [...this.values.keys()][index] ?? null; }
  getItem(key: string) { return this.values.get(key) ?? null; }
  setItem(key: string, value: string) { this.values.set(key, value); }
  removeItem(key: string) { this.values.delete(key); }
  clear() { this.values.clear(); }
}

Object.defineProperty(globalThis, 'localStorage', { value: new MemoryStorage(), configurable: true });
Object.defineProperty(globalThis, 'sessionStorage', { value: new MemoryStorage(), configurable: true });
Object.defineProperty(globalThis, 'window', { value: new EventTarget(), configurable: true });

const response = (id = 'account-a', accessToken = 'old-token'): AuthResponse => ({
  accessToken, user: { id, fullName: id, email: `${id}@example.com`, roles: ['ADMIN'] },
});
const unauthorized = () => Object.assign(new Error('Unauthorized'), { isAxiosError: true, response: { status: 401 } });
const originalAdapter = httpClient.defaults.adapter;
const cleanups: Array<() => void> = [];

beforeEach(() => { clearAuthSession(); localStorage.clear(); sessionStorage.clear(); });
afterEach(() => {
  cleanups.splice(0).forEach((cleanup) => cleanup());
  httpClient.defaults.adapter = originalAdapter;
  clearAuthSession();
});

test('session token takes precedence and saving remember-me removes the other session', () => {
  localStorage.setItem('accessToken', 'persistent');
  sessionStorage.setItem('accessToken', 'temporary');
  assert.equal(getCurrentAccessToken(), 'temporary');
  saveAuthSession(response(), true);
  assert.equal(sessionStorage.getItem('accessToken'), null);
  assert.equal(getSavedUserProfile()?.id, 'account-a');
});

test('snapshot is stable, profile edits and refresh preserve its session version', () => {
  saveAuthSession(response(), false);
  const initial = getAuthSession();
  assert.equal(getAuthSession(), initial);
  saveAuthSession(response('account-a', 'new-token'), false, true);
  assert.equal(getAuthSession().version, initial.version);
  sessionStorage.setItem('user', JSON.stringify({ ...response().user, fullName: 'Updated' }));
  assert.equal(getAuthSession().version, initial.version);
  assert.equal(getSavedUserProfile()?.fullName, 'Updated');
});

test('malformed profile is handled without throwing and logout removes both storages', () => {
  sessionStorage.setItem('accessToken', 'token');
  sessionStorage.setItem('user', '{invalid');
  assert.equal(getSavedUserProfile(), null);
  clearAuthSession();
  assert.equal(getAuthSession().accessToken, null);
  assert.equal(getSavedUserProfile(), null);
});

test('simultaneous unauthorized requests share one refresh and preserve remember-me storage', async () => {
  for (const rememberMe of [false, true]) {
    saveAuthSession(response(), rememberMe);
    let refreshCount = 0;
    const refresh = Promise.withResolvers<void>();
    httpClient.defaults.adapter = async (config) => {
      assert.equal(config.url, '/auth/refresh');
      refreshCount += 1;
      await refresh.promise;
      return { data: response('account-a', 'fresh-token'), status: 200, statusText: 'OK', headers: {}, config };
    };
    const calls: string[] = [];
    const operation = async (token: string) => { calls.push(token); if (token === 'old-token') throw unauthorized(); return token; };
    const requests = [retryWithRefreshedSession('old-token', operation), retryWithRefreshedSession('old-token', operation)];
    await new Promise<void>((resolve) => setImmediate(resolve));
    assert.equal(refreshCount, 1);
    refresh.resolve();
    assert.deepEqual(await Promise.all(requests), ['fresh-token', 'fresh-token']);
    assert.deepEqual(calls, ['old-token', 'old-token', 'fresh-token', 'fresh-token']);
    assert.equal((rememberMe ? localStorage : sessionStorage).getItem('accessToken'), 'fresh-token');
    assert.equal((rememberMe ? sessionStorage : localStorage).getItem('accessToken'), null);
  }
});

test('failed refresh rejects all waiters and permits a later refresh attempt', async () => {
  saveAuthSession(response(), false);
  const gate = Promise.withResolvers<void>();
  let refreshCount = 0;
  httpClient.defaults.adapter = async () => { refreshCount += 1; await gate.promise; throw unauthorized(); };
  const operation = async () => { throw unauthorized(); };
  const pending = Promise.allSettled([retryWithRefreshedSession('old-token', operation), retryWithRefreshedSession('old-token', operation)]);
  await new Promise<void>((resolve) => setImmediate(resolve));
  gate.resolve();
  assert.equal((await pending).every((item) => item.status === 'rejected'), true);
  assert.equal(refreshCount, 1);
  await assert.rejects(retryWithRefreshedSession('old-token', operation));
  assert.equal(refreshCount, 2);
});

test('a non-401 failure never refreshes or retries a mutation', async () => {
  saveAuthSession(response(), false);
  let calls = 0;
  httpClient.defaults.adapter = async () => { assert.fail('refresh should not run'); };
  const failure = new Error('Network failure after save');
  await assert.rejects(retryWithRefreshedSession('old-token', async () => { calls += 1; throw failure; }), (error) => error === failure);
  assert.equal(calls, 1);
});

test('a token already refreshed by another request is reused without a second refresh', async () => {
  saveAuthSession(response(), false);
  saveAuthSession(response('account-a', 'fresh-token'), false, true);
  httpClient.defaults.adapter = async () => { assert.fail('refresh should not run'); };
  const result = await retryWithRefreshedSession('old-token', async (token) => {
    if (token === 'old-token') throw unauthorized();
    return token;
  });
  assert.equal(result, 'fresh-token');
});

test('re-login cannot attach its refresh to the previous session even when a token is reused', async () => {
  saveAuthSession(response(), false);
  const oldRefresh = Promise.withResolvers<void>();
  let count = 0;
  httpClient.defaults.adapter = async (config) => {
    count += 1;
    if (count === 1) await oldRefresh.promise;
    return { data: response('account-a', 'fresh-token'), status: 200, statusText: 'OK', headers: {}, config };
  };
  const operation = async (token: string) => { if (token === 'old-token') throw unauthorized(); return token; };
  const oldRequest = retryWithRefreshedSession('old-token', operation);
  const rejected = assert.rejects(oldRequest, AuthSessionChangedError);
  await new Promise<void>((resolve) => setImmediate(resolve));
  saveAuthSession(response(), false);
  assert.equal(await retryWithRefreshedSession('old-token', operation), 'fresh-token');
  assert.equal(count, 2);
  oldRefresh.resolve();
  await rejected;
  assert.equal(getCurrentAccessToken(), 'fresh-token');
});

test('an in-flight response or 401 cannot be delivered or replayed into a replacement account', async () => {
  for (const fail of [false, true]) {
    saveAuthSession(response(), false);
    const pending = Promise.withResolvers<string>();
    let calls = 0;
    const result = retryWithRefreshedSession('old-token', async () => { calls += 1; return pending.promise; });
    const rejected = assert.rejects(result, AuthSessionChangedError);
    saveAuthSession(response('account-b', 'b-token'), true);
    if (fail) pending.reject(unauthorized());
    else pending.resolve('private data from a');
    await rejected;
    assert.equal(calls, 1);
    assert.equal(getCurrentAccessToken(), 'b-token');
  }
});

test('a callback retaining a previous account token cannot start a request for the new account', async () => {
  saveAuthSession(response(), false);
  saveAuthSession(response('account-b', 'b-token'), true);
  await assert.rejects(retryWithRefreshedSession('old-token', async () => assert.fail('stale callback must not run')), AuthSessionChangedError);
});

test('refresh completing after logout or account replacement cannot restore the previous session', async () => {
  for (const replace of [false, true]) {
    saveAuthSession(response(), false);
    const pending = Promise.withResolvers<void>();
    httpClient.defaults.adapter = async (config) => {
      await pending.promise;
      return { data: response('account-a', 'late-token'), status: 200, statusText: 'OK', headers: {}, config };
    };
    const request = retryWithRefreshedSession('old-token', async () => { throw unauthorized(); });
    const rejected = assert.rejects(request, AuthSessionChangedError);
    await new Promise<void>((resolve) => setImmediate(resolve));
    if (replace) saveAuthSession(response('account-b', 'b-token'), true);
    else clearAuthSession();
    pending.resolve();
    await rejected;
    assert.equal(getCurrentAccessToken(), replace ? 'b-token' : null);
  }
});

test('logout and account replacement clear query/mutation caches; token refresh retains cache', () => {
  const client = new QueryClient();
  cleanups.push(bindAuthQueryCache(client), () => client.clear());
  saveAuthSession(response(), false);
  client.setQueryData(['private', 'account-a'], 'private-data');
  const mutation = client.getMutationCache().build(client, { mutationKey: ['save'] });
  assert.ok(mutation);
  saveAuthSession(response('account-a', 'fresh-token'), false, true);
  assert.equal(client.getQueryData(['private', 'account-a']), 'private-data');
  saveAuthSession(response('account-b', 'b-token'), true);
  assert.equal(client.getQueryCache().getAll().length, 0);
  assert.equal(client.getMutationCache().getAll().length, 0);
  client.setQueryData(['private', 'account-b'], 'other-data');
  clearAuthSession();
  assert.equal(client.getQueryCache().getAll().length, 0);
});

test('re-login to the same account creates a new session and clears old cache', () => {
  saveAuthSession(response(), false);
  const initial = getAuthSession().version;
  const client = new QueryClient();
  cleanups.push(bindAuthQueryCache(client), () => client.clear());
  client.setQueryData(['private'], 'old');
  saveAuthSession(response('account-a', 'login-again'), false);
  assert.notEqual(getAuthSession().version, initial);
  assert.equal(client.getQueryData(['private']), undefined);
});

test('storage events from another tab clear cache and cancel an in-flight query', async () => {
  saveAuthSession(response(), true);
  const client = new QueryClient();
  cleanups.push(bindAuthQueryCache(client), () => client.clear());
  let aborted = false;
  const query = client.fetchQuery({ queryKey: ['private'], queryFn: ({ signal }) => {
    signal.addEventListener('abort', () => { aborted = true; });
    return new Promise(() => {});
  } });
  const settled = query.catch(() => undefined);
  localStorage.setItem('accessToken', 'b-token');
  localStorage.setItem('user', JSON.stringify(response('account-b').user));
  const event = Object.assign(new Event('storage'), { key: 'user' });
  window.dispatchEvent(event);
  await settled;
  assert.equal(aborted, true);
  assert.equal(client.getQueryCache().getAll().length, 0);
});


test('profile details update retains token, identity, roles, session version and account cache', () => {
  for (const rememberMe of [false, true]) {
    saveAuthSession(response(), rememberMe);
    const session = getAuthSession();
    const client = new QueryClient();
    cleanups.push(bindAuthQueryCache(client));
    client.setQueryData(['private', session.accountId], 'existing cache');
    updateSavedProfileDetails({ fullName: 'Updated name', phone: '0912345678' });
    assert.deepEqual(getSavedUserProfile(), { ...response().user, fullName: 'Updated name', phone: '0912345678' });
    assert.equal(getAuthSession().version, session.version);
    assert.equal(getCurrentAccessToken(), session.accessToken);
    assert.equal(client.getQueryData(['private', session.accountId]), 'existing cache');
    const storage = rememberMe ? localStorage : sessionStorage;
    assert.equal(JSON.parse(storage.getItem('user')!).fullName, 'Updated name');
  }
});

test('profile update keeps malformed or absent stored profiles and still publishes the original event', () => {
  let events = 0;
  const listener = () => { events++; };
  window.addEventListener(authSessionUpdatedEvent, listener);
  cleanups.push(() => window.removeEventListener(authSessionUpdatedEvent, listener));
  sessionStorage.setItem('accessToken', 'temporary');
  sessionStorage.setItem('user', '{invalid');
  localStorage.setItem('user', JSON.stringify(response().user));
  assert.doesNotThrow(() => updateSavedProfileDetails({ fullName: 'Updated', phone: '' }));
  assert.equal(sessionStorage.getItem('user'), '{invalid');
  assert.deepEqual(JSON.parse(localStorage.getItem('user')!), response().user);
  sessionStorage.removeItem('user');
  updateSavedProfileDetails({ fullName: 'Updated', phone: '' });
  assert.equal(sessionStorage.getItem('user'), null);
  assert.equal(events, 2);
});
