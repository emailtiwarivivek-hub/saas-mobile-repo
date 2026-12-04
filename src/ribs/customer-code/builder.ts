import type { Dependencies } from '../root/builder';
import { CustomerCodeInteractor } from './interactor';
export const buildCustomerCode = (deps: Dependencies, email: string) => new CustomerCodeInteractor(deps, email);
