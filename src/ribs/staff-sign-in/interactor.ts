import { ApiError, message } from '../../lib/api';
import { openWebPage } from '../../lib/web';
import { showToast } from '../../toast';
import { Store } from '../core';
import type { Dependencies } from '../root/builder';

export class StaffSignInInteractor extends Store<{ busy: boolean; error: string; needsCode: boolean }> {
  private attached = true;
  constructor(private deps: Dependencies) { super({ busy: false, error: '', needsCode: false }); }
  attach = () => { this.attached = true; return () => { this.attached = false; }; };
  submit = async (address: string, password: string, code: string) => {
    if (this.state.busy) return;
    const email = address.trim();
    if (!email || !password) { this.update({ error: 'Enter your email and password.' }); return; }
    if (this.state.needsCode && !code.trim()) { this.update({ error: 'Enter the code from your authenticator app.' }); return; }
    this.update({ busy: true, error: '' });
    try {
      const token = await this.deps.api.staffLogin(email, password, code.trim());
      if (this.attached) { await this.deps.session.save(token, 'staff'); showToast('Signed in'); }
    } catch (e) {
      // The first "needs a code" answer is the next step, not a mistake.
      const asked = e instanceof ApiError && e.needsCode;
      this.update({ needsCode: this.state.needsCode || asked, error: asked && !code.trim() ? '' : message(e) });
    } finally { this.update({ busy: false }); }
  };
  forgot = async () => {
    try { await openWebPage('forgot'); } catch { this.update({ error: 'Could not open the Blade web app.' }); }
  };
}
