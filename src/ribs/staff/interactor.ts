import { message } from '../../lib/api';
import { isPharmacy, medicineLines, stockLines, type Approval, type Inbox, type Medicine, type Site, type StaffMe, type StaffNotifications, type StaffOrder, type StockItem } from '../../lib/staff';
import { Store } from '../core';
import type { Dependencies } from '../root/builder';

export class StaffInteractor extends Store<{ me: StaffMe | null; busy: boolean; error: string }> {
  constructor(private deps: Dependencies) { super({ me: null, busy: false, error: '' }); }
  private run = async (work: () => Promise<void>) => {
    if (this.state.busy) return;
    this.update({ busy: true, error: '' });
    try { await work(); } catch (e) { this.update({ error: message(e) }); }
    finally { this.update({ busy: false }); }
  };
  load = () => this.run(async () => { this.update({ me: await this.deps.api.request<StaffMe>('/api/me') }); });
  /** The server moves this session to the other business, so everything on screen has to be read again. */
  switchBusiness = (tenant_id: string) => this.run(async () => {
    await this.deps.api.request('/api/auth/switch', 'POST', { tenant_id });
    this.update({ me: null });
    this.deps.queries.clear();
    this.update({ me: await this.deps.api.request<StaffMe>('/api/me') });
  });
  logout = () => this.run(async () => {
    await this.deps.api.request('/api/auth/logout', 'POST');
    await this.deps.session.clear();
  });

  inbox = () => this.deps.api.request<Inbox>('/api/inbox?view=today');
  approvals = () => this.deps.api.request<Approval[]>('/api/approvals?status=pending');
  decide = (id: string, approve: boolean) => this.deps.api.request('/api/approvals/' + encodeURIComponent(id) + (approve ? '/approve' : '/reject'), 'POST');
  orders = () => this.deps.api.request<StaffOrder[]>('/api/orders?view=active');
  stock = async (me: StaffMe) => {
    if (isPharmacy(me)) return medicineLines(await this.deps.api.request<Medicine[]>('/api/pharmacy/stock'));
    const [items, sites] = await Promise.all([this.deps.api.request<StockItem[]>('/api/stock_items'), this.deps.api.request<Site[]>('/api/sites')]);
    return stockLines(items, sites);
  };
  notifications = () => this.deps.api.request<StaffNotifications>('/api/me/notifications');
  read = (id: string) => this.deps.api.request('/api/me/notifications/' + encodeURIComponent(id) + '/read', 'POST');
  readAll = () => this.deps.api.request('/api/me/notifications/read', 'POST');
}
