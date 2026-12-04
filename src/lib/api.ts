import type { SessionStore } from './session';

const origin = (process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000').replace(/\/+$/, '');

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export function message(error: unknown) {
  return error instanceof ApiError ? error.message : 'Blade couldn’t finish that. Please try again.';
}

export class ApiClient {
  constructor(private session: SessionStore) {}

  async request<T>(path: string, method: 'GET' | 'POST' | 'PATCH' = 'GET', body?: unknown): Promise<T> {
    const login = path === '/api/auth/login';
    const session = this.session.snapshot();
    const token = session.token;
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (login) headers['X-Client'] = 'mobile';
    else if (token) headers.Authorization = 'Bearer ' + token;
    if (method !== 'GET') headers['Content-Type'] = 'application/json';
    let response;
    try {
      response = await fetch(origin + path, {
        method, headers, credentials: 'omit',
        body: method === 'GET' ? undefined : JSON.stringify(body ?? {}),
      });
    } catch {
      throw new ApiError(0, 'Can’t reach Blade. Check your connection and try again.');
    }
    if (response.status === 401 && session.generation === this.session.snapshot().generation && token === this.session.snapshot().token) {
      await this.session.clear();
    }
    if (!response.ok) {
      const detail = await response.json().catch(() => null);
      throw new ApiError(response.status, typeof detail?.error === 'string' ? detail.error : 'Request failed (' + response.status + '). Try again.');
    }
    if (response.status === 204) return undefined as T;
    return response.json();
  }
}
