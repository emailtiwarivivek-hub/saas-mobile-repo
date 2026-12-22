import { resolveOrigin } from './origin';
import type { SessionStore } from './session';

const origin = resolveOrigin(process.env.EXPO_PUBLIC_API_URL);

export class ApiError extends Error {
  constructor(public status: number, message: string, public needsCode = false) { super(message); }
}

export function message(error: unknown) {
  return error instanceof ApiError ? error.message : 'Blade couldn’t finish that. Please try again.';
}

export class ApiClient {
  constructor(private session: SessionStore) {}

  async request<T>(path: string, method: 'GET' | 'POST' | 'DELETE' = 'GET', body?: unknown): Promise<T> {
    const response = await this.send(path, method, body);
    if (response.status === 204) return undefined as T;
    return response.json();
  }

  /** Staff sign-in answers with the session in a cookie, which phones can read and browsers hide. */
  async staffLogin(email: string, password: string, code: string) {
    const response = await this.send('/api/auth/login', 'POST', { email, password, code });
    const token = /(?:^|[\s,;])sid=([^;,\s]+)/.exec(response.headers.get('set-cookie') ?? '')?.[1];
    if (!token) throw new ApiError(0, 'Staff sign-in works in the phone app. In a browser, use the Blade web app.');
    return token;
  }

  private async send(path: string, method: 'GET' | 'POST' | 'DELETE', body?: unknown): Promise<Response> {
    const session = this.session.snapshot();
    const token = session.token;
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (token) headers.Authorization = 'Bearer ' + token;
    if (method === 'POST') headers['Content-Type'] = 'application/json';
    let response;
    try {
      response = await fetch(origin + path, {
        method, headers, credentials: 'omit',
        body: method === 'POST' ? JSON.stringify(body ?? {}) : undefined,
      });
    } catch {
      throw new ApiError(0, 'Can’t reach Blade. Check your connection and try again.');
    }
    if (response.status === 401 && token && session.generation === this.session.snapshot().generation && token === this.session.snapshot().token) {
      await this.session.clear();
    }
    if (!response.ok) {
      const detail = await response.json().catch(() => null);
      throw new ApiError(response.status, typeof detail?.error === 'string' ? detail.error : 'Request failed (' + response.status + '). Try again.', detail?.needs_code === true);
    }
    return response;
  }
}
