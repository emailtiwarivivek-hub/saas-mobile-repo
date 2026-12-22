import { useEffect } from 'react';
import { ActivityIndicator } from 'react-native';
import { Action } from '../../ui';
import { useStore } from '../core';
import { CustomerLoggedInRouter } from '../customer-logged-in/router';
import { LoggedOutRouter } from '../logged-out/router';
import { StaffRouter } from '../staff/router';
import type { buildRoot } from './builder';
import { RootView } from './view';

export function RootRouter({ root }: { root: ReturnType<typeof buildRoot> }) {
  const { status } = useStore(root.interactor);
  const { token, kind, generation } = useStore(root.session);
  useEffect(() => { void root.interactor.start(); }, [root]);
  return <RootView darkPanel={!token && status === 'ready'} darkTop={!!token && status === 'ready'}>{status === 'ready'
    ? (token ? kind === 'staff' ? <StaffRouter build={root.staff}/> : <CustomerLoggedInRouter build={root.customerLoggedIn}/> : <LoggedOutRouter key={generation} build={root.loggedOut} />)
    : status === 'error' ? <Action label="Retry opening session" onPress={root.interactor.start} /> : <ActivityIndicator accessibilityLabel="Opening Blade" />}
  </RootView>;
}
