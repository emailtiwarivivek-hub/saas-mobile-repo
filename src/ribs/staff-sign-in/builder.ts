import type { Dependencies } from '../root/builder';
import { StaffSignInInteractor } from './interactor';
export const buildStaffSignIn = (deps: Dependencies) => new StaffSignInInteractor(deps);
