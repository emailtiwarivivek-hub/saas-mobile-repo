import type { Me } from '../../lib/business';
import { ProfileInteractor } from './interactor';

export function buildProfile(me: Me, picker: () => void, logout: () => Promise<void>, openWeb: () => void) {
  return new ProfileInteractor(me.user.name, me.tenant.name, picker, logout, openWeb);
}
