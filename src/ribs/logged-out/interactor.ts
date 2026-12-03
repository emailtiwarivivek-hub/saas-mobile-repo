import { openWebPage } from '../../lib/web';
import { ApiError, message } from '../../lib/api';
import type { Dependencies } from '../root/builder';
import { Store } from '../core';

export class LoginInteractor extends Store<{ busy: boolean; error: string }> {
  constructor(private deps: Dependencies) { super({ busy: false, error: '' }); }
  openPage = async (route: 'forgot' | 'signup') => {
    try { await openWebPage(route); }
    catch { this.update({ error: 'Could not open the web app. Check the web address and try again.' }); }
  };
  signIn = async (email: string, password: string) => {
    if (this.state.busy) return;
    if (!email.trim() || !password) {
      this.update({ error: 'Enter your email and password.' });
      return;
    }
    this.update({ busy: true, error: '' });
    try {
      const result = await this.deps.api.request<{ token: string }>('/api/auth/login', 'POST', { email: email.trim(), password });
      if (!result.token) throw new Error('Missing session');
      await this.deps.session.save(result.token);
    } catch (error) {
      this.update({ busy: false, error: error instanceof ApiError && error.status === 401 ? 'Check your email and password and try again.' : message(error) });
    }
  };
}
