interface AuthErrorResponse {
  status?: number;
  data?: { detail?: string };
}

/** Both forms accept Axios errors and retain the existing Problem Details messages. */
export function getAuthErrorResponse(error: unknown): AuthErrorResponse | null {
  if (!error || typeof error !== 'object' || !('response' in error)) return null;
  if (!error.response || typeof error.response !== 'object') return null;
  return error.response as AuthErrorResponse;
}
