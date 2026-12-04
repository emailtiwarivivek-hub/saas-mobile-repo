import type { Dependencies } from '../root/builder';
import type { PortalMe, PortalProfile } from '../../lib/portal';
import { buildProfilePicker } from '../profile-picker/builder';
import { buildCustomerHome } from '../customer-home/builder';
import { MenuInteractor } from '../customer-menu/interactor';
import { CustomerLoggedInInteractor } from './interactor';
export function buildCustomerLoggedIn(deps: Dependencies) {
  const flow = new CustomerLoggedInInteractor(deps);
  const menus = new Map<string, MenuInteractor>();
  return {
    flow,
    picker: (me: PortalMe) => buildProfilePicker(me.profiles, flow.choose),
    home: (profile: PortalProfile, me: PortalMe) => {
      const rib = buildCustomerHome(deps, profile, me.email, me.profiles.length > 1 ? flow.switchProfile : undefined, flow.logout);
      let menu = menus.get(profile.person_id);
      if (!menu) {
        menu = new MenuInteractor(deps.api, rib.base);
        menus.set(profile.person_id, menu);
      }
      return { rib, flow: menu };
    },
  };
}
