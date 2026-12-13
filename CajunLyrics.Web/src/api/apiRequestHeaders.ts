const API_KEY_HEADER = 'X-Api-Key';

/**
 * Headers for calls to /api/*: the API key middleware requires X-Api-Key on
 * every API path. The value is baked in at build time from VITE_API_KEY —
 * it is friction, not secrecy, since anything in the bundle is readable.
 */
export function apiRequestHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const headers: Record<string, string> = { ...extra };
  const apiKey = import.meta.env.VITE_API_KEY as string | undefined;
  if (apiKey) {
    headers[API_KEY_HEADER] = apiKey;
  }
  return headers;
}
