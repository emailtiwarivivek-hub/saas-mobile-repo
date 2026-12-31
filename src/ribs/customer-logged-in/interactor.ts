import { Store } from '../core';
import type { Dependencies } from '../root/builder';
import type { PortalMe } from '../../lib/portal';
import { message } from '../../lib/api';

export class CustomerLoggedInInteractor extends Store<{ me: PortalMe | null; selected: string | null; picking: boolean; busy: boolean; error: string }> {
  constructor(private deps: Dependencies) { super({ me: null, selected: null, picking: false, busy: false, error: '' }); }
  load = async () => {
    if (this.state.busy) return;
    this.update({ busy: true, error: '' });
    try {
      const me = await this.deps.api.request<PortalMe>('/api/portal/me');
      const selected = me.profiles.length === 1 ? me.profiles[0].person_id : me.profiles.some(p => p.person_id === this.state.selected) ? this.state.selected : null;
      this.update({ me, selected, picking: me.profiles.length > 1 });
    } catch (e) { this.update({ error: message(e) }); }
    finally { this.update({ busy: false }); }
  };
  choose = (selected: string) => this.update({ selected, picking: false });
  switchProfile = () => this.update({ picking: true });
  back = () => {
    if (!this.state.picking || !this.state.selected) return false;
    this.update({ picking: false }); return true;
  };
  logout = async () => {
    if (this.state.busy) return;
    this.update({ busy: true, error: '' });
    try {
      // Offline, the server can't be told, but this phone must still forget the session.
      await this.deps.api.request('/api/portal/logout', 'POST', {}).catch(() => undefined);
      await this.deps.session.clear();
    }
    catch (e) { this.update({ error: message(e) }); }
    finally { this.update({ busy: false }); }
  };
}
