import type { Dependencies } from '../root/builder';
import { buildWelcome } from '../welcome/builder';
import { buildSignIn } from '../sign-in/builder';
import { buildCustomerCode } from '../customer-code/builder';
import { LoggedOutInteractor } from './interactor';

export function buildLoggedOut(deps: Dependencies) {
  const flow = new LoggedOutInteractor();
  return { flow, welcome: () => buildWelcome(flow.start), signIn: () => buildSignIn(deps, flow.code),
    code: (email: string) => buildCustomerCode(deps, email) };
}
