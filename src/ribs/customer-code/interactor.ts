import type { Dependencies } from '../root/builder';
import { Store } from '../core';
import { message } from '../../lib/api';

export class CustomerCodeInteractor extends Store<{ code: string; busy: boolean; error: string; resendAt: number }> {
  private attached = true;
  constructor(private deps: Dependencies, readonly email: string) { super({ code: '', busy: false, error: '', resendAt: Date.now() + 30000 }); }
  attach = () => { this.attached = true; return () => { this.attached = false; }; };
  enter = async (text: string) => {
    if (this.state.busy) return;
    const code = text.replace(/\D/g, '').slice(0, 6);
    this.update({ code, error: '' });
    if (code.length !== 6) return;
    this.update({ busy: true });
    try {
      const { token } = await this.deps.api.request<{ token: string }>('/api/portal/verify', 'POST', { email: this.email, code });
      if (!token) throw new Error('Missing token');
      if (this.attached) await this.deps.session.save(token, null, 'customer');
    } catch (e) { this.update({ error: message(e), code: '' }); }
    finally { this.update({ busy: false }); }
  };
  resend = async () => {
    if (this.state.busy || Date.now() < this.state.resendAt) return;
    this.update({ busy: true, error: '' });
    try {
      await this.deps.api.request('/api/portal/code', 'POST', { email: this.email });
      this.update({ code: '', resendAt: Date.now() + 30000 });
    } catch (e) { this.update({ error: message(e) }); }
    finally { this.update({ busy: false }); }
  };
}
