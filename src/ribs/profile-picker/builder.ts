import type { PortalProfile } from '../../lib/portal';
import { ProfilePickerInteractor } from './interactor';
export const buildProfilePicker = (profiles: PortalProfile[], choose: (id: string) => void) => new ProfilePickerInteractor(profiles, choose);
