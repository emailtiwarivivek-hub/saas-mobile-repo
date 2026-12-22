import { useEffect, useState } from 'react';
import { useStore } from '../core';
import type { buildStaffSignIn } from './builder';
import { StaffSignInView } from './view';
export function StaffSignInRouter({ build, back }: { build: () => ReturnType<typeof buildStaffSignIn>; back: () => void }) {
  const [rib] = useState(build);
  useEffect(() => rib.attach(), [rib]);
  return <StaffSignInView {...useStore(rib)} submit={rib.submit} forgot={rib.forgot} back={back}/>;
}
