import { useEffect, useState } from 'react';
import { SheetNavigation } from '../../motion';
import { Text } from 'react-native';
import { useTheme } from '../../theme';
import { useStore } from '../core';
import { CustomerHomeRouter } from '../customer-home/router';
import { ProfilePickerRouter } from '../profile-picker/router';
import type { buildCustomerLoggedIn } from './builder';
import { CustomerLoggedInView } from './view';

export function CustomerLoggedInRouter({ build }: { build: () => ReturnType<typeof buildCustomerLoggedIn> }) {
  const [rib] = useState(build);
  const { flow } = rib;
  const { me, selected, busy, picking, error } = useStore(flow);
  const profile = me?.profiles.find(p => p.person_id === selected);
  const c = useTheme();
  useEffect(() => { void flow.load(); }, [flow]);
  return <SheetNavigation enabled={picking && !!profile}><CustomerLoggedInView busy={busy} error={error} retry={error && (!me || picking) ? flow.load : undefined}
    home={me && profile && <CustomerHomeRouter key={profile.person_id} build={() => rib.home(profile, me)} busy={busy}/>}
    back={picking && profile ? flow.back : undefined} backLabel="Back to profile" logout={picking || !profile ? flow.logout : undefined}>
    {me && (picking ? <ProfilePickerRouter build={() => rib.picker(me)} refresh={flow.load} selected={selected} busy={busy}/> : !profile &&
      <Text style={{ color: c.ink, backgroundColor: c.paper, padding: 24 }}>No profiles are available for this email.</Text>)}
  </CustomerLoggedInView></SheetNavigation>;
}
