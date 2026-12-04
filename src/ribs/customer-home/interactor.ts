import type { PortalProfile } from '../../lib/portal';
import { verticalConfig } from '../../verticals';
export class CustomerHomeInteractor {
  constructor(readonly profile: PortalProfile, readonly email: string, readonly picker: (() => void) | undefined, readonly logout: () => void) {}
  get config() { return verticalConfig(this.profile.vertical); }
}
