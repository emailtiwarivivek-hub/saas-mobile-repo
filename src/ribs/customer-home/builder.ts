import { CustomerHomeInteractor } from './interactor';
export const buildCustomerHome = (...args: ConstructorParameters<typeof CustomerHomeInteractor>) =>
  new CustomerHomeInteractor(...args);
