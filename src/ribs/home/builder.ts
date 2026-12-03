import type { Me } from '../../lib/business';
import { verticalConfig } from '../../verticals';
import type { Dependencies } from '../root/builder';
import { buildDashboard } from '../dashboard/builder';
import { buildProfile } from '../profile/builder';
import { buildOrderDetail } from '../order-detail/builder';
import { buildOrders } from '../orders/builder';
import { buildCheckins } from '../checkins/builder';
import { HomeInteractor } from './interactor';

export function buildHome(deps: Dependencies, me: Me, openPicker: () => void, logout: () => Promise<void>) {
  const config = verticalConfig(me.tenant.vertical);
  const interactor = new HomeInteractor(config);
  const orders = config.live === 'Orders' ? buildOrders(deps, me) : null;
  return {
    me, config, openPicker, interactor,
    profile: buildProfile(me, openPicker, logout, () => interactor.openWeb()),
    dashboard: config.banner.figure === 'Sales today' ? buildDashboard(deps.api, me.tenant) : null,
    orders, orderDetail: orders ? (id: string) => buildOrderDetail(orders, id) : null,
    checkins: config.live === 'Check-ins' ? buildCheckins(deps.api, me.tenant) : null,
  };
}
