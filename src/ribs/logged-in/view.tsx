import type { ReactNode } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Action, Notice } from '../../ui';
import { size, space, useTheme } from '../../theme';

export function LoggedInView({ children, busy, error, back, logout, retry }: {
  children?: ReactNode; busy: boolean; error: string; back?: () => void; logout?: () => void; retry?: () => void;
}) {
  const c = useTheme();
  return <View style={{ width: '100%', maxWidth: size.page, alignSelf: 'center', flex: 1 }}>
    {logout && <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.sm }}>
      {back && <Action label="Back" onPress={back} disabled={busy} />}
      <View style={{ flex: 1 }} /><Action label="Sign out" onPress={logout} disabled={busy} />
    </View>}
    {busy && <ActivityIndicator accessibilityLabel="Loading" color={c.muted} />}
    {!!error && <View style={{ padding: space.lg }}><Notice text={error} /></View>}
    {retry && <Action label="Try again" onPress={retry} />}
    {children}
  </View>;
}
