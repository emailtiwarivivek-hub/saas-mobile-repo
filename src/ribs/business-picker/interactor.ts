import type { Business } from '../../lib/business';

export class BusinessPickerInteractor {
  constructor(readonly businesses: Business[], private switchBusiness: (id: string) => Promise<void>) {}
  choose = (id: string) => {
    if (this.businesses.some(business => business.id === id)) return this.switchBusiness(id);
  };
}
