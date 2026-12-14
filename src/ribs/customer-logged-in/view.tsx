import { useEffect, type ReactNode } from 'react';
import { ArrowLeft, LogOut } from 'lucide-react-native';
import { ActivityIndicator, BackHandler, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Sheet, useCloseSheet } from '../../motion';
import { Action, Brand, IconButton, Notice } from '../../ui';
import { size, space, useTheme } from '../../theme';

export function CustomerLoggedInView({ children, busy, error, back, logout, retry, backLabel = 'Back to profile' }: {
  backLabel?: string; children?: ReactNode; busy: boolean; error: string; back?: () => void; logout?: () => void; retry?: () => void;
}) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const close = useCloseSheet(back);
  useEffect(() => {
    if (!busy || !logout) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => sub.remove();
  }, [busy, logout]);
  return <View style={{ width: '100%', maxWidth: size.page, alignSelf: 'center', flex: 1, backgroundColor: logout ? '#0b0b0c' : c.page }}>
    {logout && <StatusBar style="light" />}
    {logout && <View style={{ flexDirection: 'row', alignItems: 'center', paddingTop: insets.top + space.lg, paddingHorizontal: space.lg, paddingBottom: space.lg, gap: space.md }}>
      {back && <IconButton dark disabled={busy} label={backLabel} onPress={close}><ArrowLeft color="#fff" /></IconButton>}<Brand />
      <View style={{ flex: 1 }} /><IconButton dark disabled={busy} label="Sign out" onPress={logout}><LogOut color="#fff" /></IconButton>
    </View>}
    {busy && <ActivityIndicator accessibilityLabel="Loading" color={c.muted} />}
    {!!error && <View style={{ padding: space.lg, backgroundColor: c.paper }}><Notice text={error} /></View>}
    {retry && <Action primary label="Try again" onPress={retry} />}
    {logout && children ? <Sheet dismiss={busy ? undefined : back}>{children}</Sheet> : children}
  </View>;
}
