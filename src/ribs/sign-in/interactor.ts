import { openWebPage } from '../../lib/web';
import { ApiError, message } from '../../lib/api';
import type { Dependencies } from '../root/builder';
import { Store } from '../core';
export class SignInInteractor extends Store<{ busy: boolean; error: string }> {
  private attached = true;
  attach = () => { this.attached = true; return () => { this.attached = false; }; };
  constructor(private deps: Dependencies, private sent: (email: string) => void) { super({ busy: false, error: '' }); }
  reset = () => this.update({ error: '' });
  openPage = async (route: 'forgot' | 'signup') => {
    try { await openWebPage(route); } catch { this.update({ error: 'Could not open the web app.' }); }
  };
  submit = async (customer: boolean, address: string, password: string) => {
    if (this.state.busy) return;
    const email = address.trim();
    if (!email || (!customer && !password)) { this.update({ error: customer ? 'Enter your email.' : 'Enter your email and password.' }); return; }
    this.update({ busy: true, error: '' });
    try {
      if (customer) {
        await this.deps.api.request('/api/portal/code', 'POST', { email });
        if (this.attached) this.sent(email);
      } else {
        const { token } = await this.deps.api.request<{ token: string }>('/api/auth/login', 'POST', { email, password });
        if (!token) throw new Error('Missing token');
        if (this.attached) await this.deps.session.save(token);
      }
    } catch (e) { this.update({ error: e instanceof ApiError && e.status === 401 ? 'Check your email and password and try again.' : message(e) }); }
    finally { this.update({ busy: false }); }
  };
}
