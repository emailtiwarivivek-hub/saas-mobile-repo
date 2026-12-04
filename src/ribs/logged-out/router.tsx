import { useState } from 'react';
import { SheetNavigation } from '../../motion';
import { useStore } from '../core';
import { WelcomeRouter } from '../welcome/router';
import { SignInRouter } from '../sign-in/router';
import { CustomerCodeRouter } from '../customer-code/router';
import type { buildLoggedOut } from './builder';

export function LoggedOutRouter({ build }: { build: () => ReturnType<typeof buildLoggedOut> }) {
  const [rib] = useState(build);
  const { screen, email, customer } = useStore(rib.flow);
  if (screen === 'welcome') return <WelcomeRouter build={rib.welcome}/>;
  return <SheetNavigation enabled>{screen === 'code' ? <CustomerCodeRouter build={() => rib.code(email)} back={rib.flow.back}/> :
    <SignInRouter build={rib.signIn} back={rib.flow.back} email={email} customer={customer}/>}</SheetNavigation>;
}
