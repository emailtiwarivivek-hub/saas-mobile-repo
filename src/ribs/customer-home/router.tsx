import { useEffect, useState } from 'react';
import { BackHandler } from 'react-native';
import { type Tab } from '../../ui';
import type { buildCustomerHome } from './builder';
import { CustomerHomeView } from './view';
export function CustomerHomeRouter({ build, busy }: { build: () => ReturnType<typeof buildCustomerHome>; busy: boolean }) {
  const [rib] = useState(build);
  const [tab, select] = useState<Tab>('Home');
  useEffect(() => {
    if (tab === 'Home') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { select('Home'); return true; }); return () => sub.remove();
  }, [tab]);
  return <CustomerHomeView profile={rib.profile} email={rib.email} config={rib.config} picker={rib.picker} logout={rib.logout} busy={busy} active={tab} select={select}/>;
}
