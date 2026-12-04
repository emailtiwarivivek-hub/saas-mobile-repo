import type { Dependencies } from '../root/builder';
import type { PortalMe, PortalProfile } from '../../lib/portal';
import { buildProfilePicker } from '../profile-picker/builder';
import { buildCustomerHome } from '../customer-home/builder';
import { CustomerLoggedInInteractor } from './interactor';
export function buildCustomerLoggedIn(deps: Dependencies) {
  const flow = new CustomerLoggedInInteractor(deps);
  return { flow, picker: (me: PortalMe) => buildProfilePicker(me.profiles, flow.choose),
    home: (profile: PortalProfile, me: PortalMe) => buildCustomerHome(deps, profile, me.email, me.profiles.length > 1 ? flow.switchProfile : undefined, flow.logout) };
}
