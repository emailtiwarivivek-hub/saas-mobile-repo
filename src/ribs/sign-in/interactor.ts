import { message } from '../../lib/api';
import type { Dependencies } from '../root/builder';
import { Store } from '../core';
export class SignInInteractor extends Store<{ busy: boolean; error: string }> {
  private attached = true;
  attach = () => { this.attached = true; return () => { this.attached = false; }; };
  constructor(private deps: Dependencies, private sent: (email: string) => void) { super({ busy: false, error: '' }); }
  submit = async (address: string) => {
    if (this.state.busy) return;
    const email = address.trim();
    if (!email) { this.update({ error: 'Enter your email.' }); return; }
    // The server never says whether an address is known, so a typing slip has to be caught here.
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { this.update({ error: 'Enter a full email address, like name@example.com.' }); return; }
    this.update({ busy: true, error: '' });
    try {
        await this.deps.api.request('/api/portal/code', 'POST', { email });
        if (this.attached) this.sent(email);
    } catch (e) { this.update({ error: message(e) }); }
    finally { this.update({ busy: false }); }
  };
}
