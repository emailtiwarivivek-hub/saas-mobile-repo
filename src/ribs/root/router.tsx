import { useEffect } from 'react';
import { ActivityIndicator } from 'react-native';
import { Action } from '../../ui';
import { useStore } from '../core';
import { LoggedInRouter } from '../logged-in/router';
import { LoggedOutRouter } from '../logged-out/router';
import type { buildRoot } from './builder';
import { RootView } from './view';

export function RootRouter({ root }: { root: ReturnType<typeof buildRoot> }) {
  const { status } = useStore(root.interactor);
  const { token } = useStore(root.session);
  useEffect(() => { void root.interactor.start(); }, [root]);
  return <RootView>{status === 'ready'
    ? (token ? <LoggedInRouter build={root.loggedIn} /> : <LoggedOutRouter build={root.loggedOut} />)
    : status === 'error' ? <Action label="Retry opening session" onPress={root.interactor.start} /> : <ActivityIndicator accessibilityLabel="Opening Blade" />}
  </RootView>;
}
