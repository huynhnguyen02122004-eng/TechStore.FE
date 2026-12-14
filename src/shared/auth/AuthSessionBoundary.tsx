import { Fragment, type ReactNode } from 'react';
import { useAuthSession } from './useAuthSession';

/** Discard account-owned component state as well as server cache on replacement. */
export function AuthSessionBoundary({ children }: { children: ReactNode }) {
  const { version } = useAuthSession();
  return <Fragment key={version}>{children}</Fragment>;
}
