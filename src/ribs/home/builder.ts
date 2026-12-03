import type { Business } from '../../lib/business';
import { HomeInteractor } from './interactor';
export function buildHome(business: Business, openPicker: () => void) {
  return { business, openPicker, interactor: new HomeInteractor() };
}
