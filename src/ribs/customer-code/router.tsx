import { useEffect, useState } from 'react';
import { useStore } from '../core';
import type { buildCustomerCode } from './builder';
import { CustomerCodeView } from './view';
export function CustomerCodeRouter({ build, back }: { build: () => ReturnType<typeof buildCustomerCode>; back: () => void }) {
  const [rib] = useState(build);
  useEffect(() => rib.attach(), [rib]);
  return <CustomerCodeView {...useStore(rib)} email={rib.email} enter={rib.enter} resend={rib.resend} back={back}/>;
}
