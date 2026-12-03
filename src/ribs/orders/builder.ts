import type { Me } from '../../lib/business';
import type { Dependencies } from '../root/builder';
import { OrdersInteractor } from './interactor';

export function buildOrders(deps: Dependencies, me: Me) {
  const permissions = me.user.permissions;
  return new OrdersInteractor(deps, me.tenant.id, me.tenant.currency, !permissions || permissions.includes('orders.edit'));
}
