import { QueryClient } from '@tanstack/react-query';
import { ApiClient } from '../../lib/api';
import { SessionStore } from '../../lib/session';
import { buildLoggedOut } from '../logged-out/builder';
import { buildLoggedIn } from '../logged-in/builder';
import { RootInteractor } from './interactor';

import { buildCustomerLoggedIn } from '../customer-logged-in/builder';

export type Dependencies = { session: SessionStore; api: ApiClient; queries: QueryClient };

export function buildRoot() {
  const session = new SessionStore();
  const queries = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const deps = { session, queries, api: new ApiClient(session) };
  let previous = session.snapshot().token;
  session.subscribe(() => {
    const current = session.snapshot().token;
    if (previous !== current) queries.clear();
    previous = current;
  });
  return {
    ...deps, interactor: new RootInteractor(session),
    customerLoggedIn: () => buildCustomerLoggedIn(deps),
    loggedOut: () => buildLoggedOut(deps), staffLoggedIn: () => buildLoggedIn(deps),
  };
}
