import { ApiError } from './apiError';
import { report } from './monitor';
import { resolveOrigin } from './origin';
import type { SessionStore } from './session';

export { ApiError };

const origin = resolveOrigin(process.env.EXPO_PUBLIC_API_URL);
const reported = new WeakSet<object>();

export function message(error: unknown) {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Object && !reported.has(error)) {
    reported.add(error);
    report(error);
  }
  return 'Blade couldn’t finish that. Please try again.';
}

const timeoutMs = 30000;
const unreachable = () => new ApiError(0, 'Can’t reach Blade. Check your connection and try again.');

export class ApiClient {
  constructor(private session: SessionStore) {}

  async request<T>(path: string, method: 'GET' | 'POST' | 'DELETE' = 'GET', body?: unknown): Promise<T> {
    const session = this.session.snapshot();
    const token = session.token;
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (token) headers.Authorization = 'Bearer ' + token;
    if (method === 'POST') headers['Content-Type'] = 'application/json';
    const timeout = new AbortController();
    const timer = setTimeout(() => timeout.abort(), timeoutMs);
    try {
      const response = await fetch(origin + path, {
        method, headers, credentials: 'omit', signal: timeout.signal,
        body: method === 'POST' ? JSON.stringify(body ?? {}) : undefined,
      }).catch(() => { throw unreachable(); });
      if (response.status === 401 && token && session.generation === this.session.snapshot().generation && token === this.session.snapshot().token) {
        await this.session.clear();
      }
      if (!response.ok) {
        const detail = await response.json().catch(() => null);
        throw new ApiError(response.status, typeof detail?.error === 'string' ? detail.error : 'Request failed (' + response.status + '). Try again.');
      }
      if (response.status === 204) return undefined as T;
      return await response.json();
    } catch (e) {
      throw timeout.signal.aborted ? unreachable() : e;
    } finally {
      clearTimeout(timer);
    }
  }
}
