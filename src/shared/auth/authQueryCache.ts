import type { QueryClient } from '@tanstack/react-query';
import { getAuthSession, subscribeAuthSession } from './authSession.ts';

/** Clear both query and mutation state before a replacement account renders. */
export function bindAuthQueryCache(client: QueryClient) {
  let version = getAuthSession().version;
  return subscribeAuthSession(() => {
    const nextVersion = getAuthSession().version;
    if (nextVersion === version) return;
    version = nextVersion;
    // Clearing destroys active queries (cancelling them) and mutation cache.
    client.clear();
  });
}
