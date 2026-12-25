import { useEffect, type ReactNode } from 'react';
import { ArrowLeft, LogOut } from 'lucide-react-native';
import { ActivityIndicator, BackHandler, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCloseSheet, useSheetClose } from '../../motion';
import { Action, Brand, IconButton, Notice } from '../../ui';
import { size, space, useTheme } from '../../theme';

export function CustomerLoggedInView({ children, busy, error, back, logout, retry, backLabel = 'Back to profile' }: {
  backLabel?: string; children?: ReactNode; busy: boolean; error: string; back?: () => void; logout?: () => void; retry?: () => void;
}) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const close = useCloseSheet(back);
  // The phone's back button leaves the profile list; not while a profile is opening.
  useSheetClose(busy ? undefined : back);
  useEffect(() => {
    if (!busy || !logout) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => sub.remove();
  }, [busy, logout]);
  return <View style={{ width: '100%', maxWidth: size.page, alignSelf: 'center', flex: 1, backgroundColor: c.page }}>
    {logout && <View style={{ flexDirection: 'row', alignItems: 'center', paddingTop: insets.top + space.lg, paddingHorizontal: space.xl, paddingBottom: space.sm, gap: space.md }}>
      {back && <IconButton disabled={busy} label={backLabel} onPress={close}><ArrowLeft color={c.ink} strokeWidth={1.5} /></IconButton>}<Brand />
      <View style={{ flex: 1 }} /><IconButton disabled={busy} label="Sign out" onPress={logout}><LogOut size={20} color={c.ink} strokeWidth={1.5} /></IconButton>
    </View>}
    {busy && <ActivityIndicator accessibilityLabel="Loading" color={c.muted} />}
    {!!error && <View style={{ padding: space.lg, backgroundColor: c.paper }}><Notice text={error} /></View>}
    {retry && <Action primary label="Try again" onPress={retry} />}
    {children}
  </View>;
}
