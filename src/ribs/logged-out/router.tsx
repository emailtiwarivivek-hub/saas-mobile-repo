import { useState } from 'react';
import { useStore } from '../core';
import type { buildLoggedOut } from './builder';
import { LoginView } from './view';

export function LoggedOutRouter({ build }: { build: () => ReturnType<typeof buildLoggedOut> }) {
  const [interactor] = useState(build);
  return <LoginView {...useStore(interactor)} signIn={interactor.signIn} openPage={interactor.openPage} />;
}
