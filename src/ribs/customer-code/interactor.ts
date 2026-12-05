import type { Dependencies } from '../root/builder';
import { Store } from '../core';
import { message } from '../../lib/api';
import { showToast } from '../../toast';

export type PendingCodeOperation = 'verify' | 'resend' | null;
export class CustomerCodeInteractor extends Store<{ code: string; pending: PendingCodeOperation; error: string; resendAt: number }> {
  private attached = true;
  constructor(private deps: Dependencies, readonly email: string) { super({ code: '', pending: null, error: '', resendAt: Date.now() + 30000 }); }
  attach = () => { this.attached = true; return () => { this.attached = false; }; };
  enter = async (text: string) => {
    if (this.state.pending) return;
    const code = text.replace(/\D/g, '').slice(0, 6);
    this.update({ code, error: '' });
    if (code.length !== 6) return;
    this.update({ pending: 'verify' });
    try {
      const { token } = await this.deps.api.request<{ token: string }>('/api/portal/verify', 'POST', { email: this.email, code });
      if (!token) throw new Error('Missing token');
      if (this.attached) { await this.deps.session.save(token); showToast('Signed in'); }
    } catch (e) { this.update({ error: message(e), code: '' }); }
    finally { this.update({ pending: null }); }
  };
  resend = async () => {
    if (this.state.pending || Date.now() < this.state.resendAt) return;
    this.update({ pending: 'resend', error: '' });
    try {
      await this.deps.api.request('/api/portal/code', 'POST', { email: this.email });
      this.update({ code: '', resendAt: Date.now() + 30000 });
    } catch (e) { this.update({ error: message(e) }); }
    finally { this.update({ pending: null }); }
  };
}
