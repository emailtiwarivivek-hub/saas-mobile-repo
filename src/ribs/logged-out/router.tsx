import { useState } from 'react';
import { SheetNavigation } from '../../motion';
import { useStore } from '../core';
import { WelcomeRouter } from '../welcome/router';
import { SignInRouter } from '../sign-in/router';
import { CustomerCodeRouter } from '../customer-code/router';
import { StaffSignInRouter } from '../staff-sign-in/router';
import type { buildLoggedOut } from './builder';

export function LoggedOutRouter({ build }: { build: () => ReturnType<typeof buildLoggedOut> }) {
  const [rib] = useState(build);
  const { screen, email } = useStore(rib.flow);
  if (screen === 'welcome') return <WelcomeRouter build={rib.welcome}/>;
  return <SheetNavigation enabled>{screen === 'code' ? <CustomerCodeRouter build={() => rib.code(email)} back={rib.flow.back}/> :
    screen === 'staff' ? <StaffSignInRouter build={rib.staff} back={rib.flow.back}/> :
    <SignInRouter build={rib.signIn} back={rib.flow.back} staff={rib.flow.staff} email={email}/>}</SheetNavigation>;
}
