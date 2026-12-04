import type { Dependencies } from '../root/builder';
import { SignInInteractor } from './interactor';
export const buildSignIn = (deps: Dependencies, sent: (email: string) => void) => new SignInInteractor(deps, sent);
