import type { ApiClient } from '../../lib/api';
import type { Me } from '../../lib/business';
import { CheckinsInteractor } from './interactor';

export function buildCheckins(api: ApiClient, tenant: Me['tenant']) {
  return new CheckinsInteractor(api, tenant.id, tenant.timezone);
}
