import type { Business } from '../../lib/business';
import { BusinessPickerInteractor } from './interactor';
export const buildBusinessPicker = (businesses: Business[], switchBusiness: (id: string) => Promise<void>) =>
  new BusinessPickerInteractor(businesses, switchBusiness);
