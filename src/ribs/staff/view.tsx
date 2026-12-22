import type { ReactNode } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Ellipse } from 'react-native-svg';
import type { StaffMe } from '../../lib/staff';
import { SolidBell } from '../../solid-icons';
import { Text } from '../../text';
import { size, space, useTheme } from '../../theme';
import { Action, BadgeIconButton, Brand, Card, Notice } from '../../ui';

export const roleName = (me: StaffMe) => me.user.custom_role ?? { owner: 'Owner', admin: 'Admin', manager: 'Manager', staff: 'Staff' }[me.user.role];

/** The customer screens' charcoal header with the sheet over it, always in its compact form. */
export function StaffFrame({ me, title, unread, alerts, children }: { me: StaffMe; title: string; unread: boolean; alerts: () => void; children: ReactNode }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const header = c.dark ? '#181818' : '#212121';
  return <View style={{ flex: 1, width: '100%', maxWidth: size.page, alignSelf: 'center', backgroundColor: c.page }}>
    <View style={{ paddingTop: insets.top + space.md, paddingBottom: 40, paddingHorizontal: 20, backgroundColor: header, overflow: 'hidden' }}>
      <Svg pointerEvents="none" accessible={false} style={{ position: 'absolute', right: -30, top: -20 }} width={230} height={130} viewBox="0 0 230 130">
        <Ellipse cx={165} cy={35} rx={95} ry={70} fill={c.dark ? '#222222' : '#2c2c2c'} />
        <Circle cx={205} cy={95} r={42} fill="#ffffff" opacity={c.dark ? 0.08 : 0.12} />
      </Svg>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <Text accessibilityRole="header" numberOfLines={1} style={{ fontSize: 22, lineHeight: 28, fontWeight: '700', letterSpacing: -0.3, color: '#ffffff' }}>{title}</Text>
          <Text numberOfLines={1} style={{ fontSize: 13, lineHeight: 18, color: c.dark ? '#b3b3b3' : '#d4d4d4' }}>{me.tenant.name} · {roleName(me)}</Text>
        </View>
        <BadgeIconButton outlined dark icon={SolidBell} badge={unread} accessibilityLabel={unread ? 'Alerts, unread' : 'Alerts'} onPress={alerts} />
      </View>
    </View>
    <View style={{ flex: 1, marginTop: -28, borderTopLeftRadius: 28, borderTopRightRadius: 28, overflow: 'hidden', backgroundColor: c.page }}>{children}</View>
  </View>;
}

export function StaffStart({ busy, error, retry, logout }: { busy: boolean; error: string; retry: () => void; logout: () => void }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  return <View style={{ flex: 1, padding: space.xl, paddingTop: insets.top + space.xl, gap: space.lg, backgroundColor: c.page }}>
    <StatusBar style={c.dark ? 'light' : 'dark'} />
    <Brand onPaper />
    {error ? <><Notice text={error} tone="danger" />
      <Action primary label="Try again" loading={busy} onPress={retry} />
      <Action muted label="Log out" disabled={busy} onPress={logout} /></>
      : <ActivityIndicator accessibilityLabel="Loading" color={c.muted} />}
  </View>;
}

export function LoadError({ text, retry, loading }: { text: string; retry: () => void; loading: boolean }) {
  return <Card><Notice text={text} tone="danger" /><Action compact label="Try again" loading={loading} onPress={retry} /></Card>;
}

const zoned = (me: StaffMe, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-GB', { timeZone: me.tenant.timezone, ...options });
/** 14:05 today, otherwise 21 Dec, 14:05, in the business's own time zone. */
export function when(me: StaffMe, at: string) {
  const day = zoned(me, { day: 'numeric', month: 'short' });
  const time = zoned(me, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(at));
  return day.format(new Date(at)) === day.format(new Date()) ? time : day.format(new Date(at)) + ', ' + time;
}
export const money = (me: StaffMe, amount: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: me.tenant.currency,
  ...(Math.abs(amount) >= 100000 ? { notation: 'compact' as const, maximumFractionDigits: 1 } : { maximumFractionDigits: Number.isInteger(amount) || amount >= 1000 ? 0 : 2 }) }).format(amount);
