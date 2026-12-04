import type { PortalProfile } from '../../lib/portal';
export class ProfilePickerInteractor {
  constructor(private profiles: PortalProfile[], readonly choose: (id: string) => void) {}
  choices = () => this.profiles.map(p => ({ id: p.person_id, name: p.business, vertical: p.vertical, detail: p.relation === 'guardian' ? 'for ' + p.name : p.name }));
}
