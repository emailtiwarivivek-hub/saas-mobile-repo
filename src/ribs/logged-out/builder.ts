import type { Dependencies } from '../root/builder';
import { LoginInteractor } from './interactor';
export const buildLoggedOut = (deps: Dependencies) => new LoginInteractor(deps);
