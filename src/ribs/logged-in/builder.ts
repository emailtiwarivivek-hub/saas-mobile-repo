import type { Dependencies } from '../root/builder';
import type { Me } from '../../lib/business';
import { buildHome } from '../home/builder';
import { buildBusinessPicker } from '../business-picker/builder';
import { LoggedInInteractor } from './interactor';

export function buildLoggedIn(deps: Dependencies) {
  const interactor = new LoggedInInteractor(deps);
  return {
    interactor,
    home: (me: Me) => buildHome(me.tenant, interactor.openPicker),
    picker: (me: Me) => buildBusinessPicker(me.orgs, interactor.switchBusiness),
  };
}
