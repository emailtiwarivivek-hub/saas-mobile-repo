import type { Dependencies } from '../root/builder';
import { StaffInteractor } from './interactor';
export const buildStaff = (deps: Dependencies) => new StaffInteractor(deps);
