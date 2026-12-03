import { message } from '../../lib/api';
import type { Me } from '../../lib/business';
import { Store } from '../core';
import type { Dependencies } from '../root/builder';

type State = { me: Me | null; picker: boolean; busy: boolean; error: string };

export class LoggedInInteractor extends Store<State> {
  constructor(private deps: Dependencies) { super({ me: null, picker: false, busy: false, error: '' }); }

  load = async () => {
    if (this.state.busy) return;
    this.update({ busy: true, error: '' });
    try {
      const me = await this.deps.queries.fetchQuery({
        queryKey: ['me'], queryFn: () => this.deps.api.request<Me>('/api/me'),
      });
      this.update({ me, picker: me.orgs.length > 1 && this.deps.session.snapshot().business !== me.tenant.id });
    } catch (error) { this.update({ error: message(error) }); }
    finally { this.update({ busy: false }); }
  };

  openPicker = () => this.update({ picker: true, error: '' });
  canDismiss = () => this.state.me?.orgs.length === 1 ||
    (!!this.state.me && this.state.me.tenant.id === this.deps.session.snapshot().business);
  back = () => {
    if (!this.state.picker || !this.canDismiss()) return false;
    if (!this.state.busy) this.update({ picker: false, error: '' });
    return true;
  };

  switchBusiness = async (id: string) => {
    if (!this.state.me || this.state.busy) return;
    this.update({ busy: true, error: '' });
    const token = this.deps.session.snapshot().token;
    try {
      await this.deps.api.request('/api/auth/switch', 'POST', { tenant_id: id });
      this.deps.queries.clear();
      if (token && token === this.deps.session.snapshot().token) await this.deps.session.save(token, id);
    } catch (error) {
      this.update({ error: message(error), busy: false, me: null });
      return;
    }
    this.update({ me: null, busy: false });
    await this.load();
  };

  logout = async () => {
    if (this.state.busy) return;
    this.update({ busy: true, error: '' });
    try {
      await this.deps.api.request('/api/auth/logout', 'POST');
      await this.deps.session.clear();
    } catch (error) { this.update({ busy: false, error: message(error) }); }
  };
}
