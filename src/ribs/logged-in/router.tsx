import { useEffect, useState } from 'react';
import { BackHandler, Platform } from 'react-native';
import { useStore } from '../core';
import { BusinessPickerRouter } from '../business-picker/router';
import { HomeRouter } from '../home/router';
import type { buildLoggedIn } from './builder';
import { LoggedInView } from './view';

export function LoggedInRouter({ build }: { build: () => ReturnType<typeof buildLoggedIn> }) {
  const [rib] = useState(build);
  const { interactor } = rib;
  const { me, picker, busy, error } = useStore(interactor);
  useEffect(() => { void interactor.load(); }, [interactor]);
  useEffect(() => {
    if (Platform.OS !== 'android' || !picker) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', interactor.back);
    return () => subscription.remove();
  }, [interactor, picker]);
  const canDismiss = picker && interactor.canDismiss();
  return <LoggedInView busy={busy} error={error} logout={picker || !me ? interactor.logout : undefined}
    retry={!me && error ? interactor.load : undefined} back={me && canDismiss ? interactor.back : undefined}>
    {me && (picker ? <BusinessPickerRouter build={() => rib.picker(me)} busy={busy} selected={canDismiss ? me.tenant.id : null} />
      : <HomeRouter key={me.tenant.id} build={() => rib.home(me)} />)}
  </LoggedInView>;
}
