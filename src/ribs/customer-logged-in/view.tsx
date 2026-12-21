import { useEffect, type ReactNode } from 'react';
import { ArrowLeft, LogOut } from 'lucide-react-native';
import { ActivityIndicator, BackHandler, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Ellipse } from 'react-native-svg';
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
  // Profile picking sits on the same illustrated header as Home (deep teal; black in dark mode),
  // with the white sheet overlapping it below; Brand and the icon buttons read white on it.
  return <View style={{ width: '100%', maxWidth: size.page, alignSelf: 'center', flex: 1, backgroundColor: logout ? (c.dark ? '#181818' : '#212121') : c.page }}>
    {logout && <StatusBar style="light" />}
    {logout && <View style={{ flexDirection: 'row', alignItems: 'center', paddingTop: insets.top + space.lg, paddingHorizontal: space.lg, paddingBottom: space.lg, gap: space.md, overflow: 'hidden' }}>
      <Svg pointerEvents="none" accessible={false} style={{ position: 'absolute', right: -30, top: -24 }} width={190} height={130} viewBox="0 0 190 130">
        <Ellipse cx={140} cy={30} rx={85} ry={60} fill={c.dark ? '#282828' : '#2c2c2c'} />
        <Circle cx={168} cy={92} r={30} fill="#ffffff" opacity={c.dark ? 0.08 : 0.12} />
      </Svg>
      {back && <IconButton dark disabled={busy} label={backLabel} onPress={close}><ArrowLeft color="#fff" /></IconButton>}<Brand />
      <View style={{ flex: 1 }} /><IconButton dark disabled={busy} label="Sign out" onPress={logout}><LogOut color="#fff" /></IconButton>
    </View>}
    {busy && <ActivityIndicator accessibilityLabel="Loading" color={logout ? '#fff' : c.muted} />}
    {!!error && <View style={{ padding: space.lg, backgroundColor: c.paper }}><Notice text={error} /></View>}
    {retry && <Action primary label="Try again" onPress={retry} />}
    {logout && children ? <Sheet dismiss={busy ? undefined : back}>{children}</Sheet> : children}
  </View>;
}
