import { useState, useEffect } from 'react';
import { useStore } from '../core';
import { SignInView } from './view';
import type { buildSignIn } from './builder';
export function SignInRouter({ build, ...props }: { build: () => ReturnType<typeof buildSignIn>; back: () => void; email: string; customer: boolean }) {
  const [rib] = useState(build);
  useEffect(rib.attach, [rib]);
  return <SignInView {...props} {...useStore(rib)} submit={rib.submit} openPage={rib.openPage} reset={rib.reset}/>;
}
