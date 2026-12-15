import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useMutation } from '@tanstack/react-query';
import { Bed, Bell, Building2, EyeOff, Hash, LogOut, Mail, MessageSquare, Moon, Phone, ReceiptText, Repeat, Smartphone, Sun, UserRound, Utensils } from 'lucide-react-native';
import { message } from '../../lib/api';
import type { Home } from '../../lib/portal';
import { Entrance } from '../../motion';
import { Text } from '../../text';
import { setBalanceHidden, setThemeMode, space, type, useBalanceHidden, useTheme, useThemeMode, type ThemeMode } from '../../theme';
import { showToast } from '../../toast';
import { Card, Copy, InfoRow, Notice, Segmented, SettingRow } from '../../ui';
import type { Portal } from '../customer-home/interactor';
import { reminderDescription, useRemindersEnabled } from '../customer-reminders/preferences';
import { changeReminders } from '../customer-reminders/sync';

const modes: { value: ThemeMode; label: string }[] = [
  { value: 'system', label: 'Phone' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

function ReminderPreference({ rib }: { rib: Portal }) {
  const c = useTheme();
  const enabled = useRemindersEnabled(rib);
  const description = reminderDescription(rib);
  const change = useMutation({
    mutationFn: (next: boolean) => changeReminders(rib, next),
    onSuccess: (saved, requested) => {
      if (saved === requested) showToast(saved ? 'Reminders on' : 'Reminders off');
    },
  });
  if (!description) return null;
  return <View>
    <SettingRow icon={Bell} title="Reminders" value={enabled ?? false}
      accent={c.dark ? rib.config.tint : rib.config.accent}
      accessibilityLabel={'Reminders, ' + description}
      disabled={enabled === undefined || change.isPending}
      onValueChange={change.mutate} />
    <Copy muted>{change.isPending ? 'Saving reminders…' : description}</Copy>
    {change.isSuccess && change.variables && !change.data
      ? <Copy muted>Allow notifications for this app in your phone’s settings.</Copy> : null}
    <Notice text={change.isError ? message(change.error) : ''} />
  </View>;
}

export function CustomerProfileRouter({ rib, busy, figures, orderHistory, className, home, openRequests }: {
  rib: Portal; busy: boolean; figures?: ReactNode; orderHistory?: () => void; className?: string;
  home?: Home; openRequests?: () => void;
}) {
  const c = useTheme();
  const mode = useThemeMode();
  const hidden = useBalanceHidden();
  const info = home?.personal_info;
  const guardian = rib.profile.relation === 'guardian';
  const name = info?.name || rib.profile.name;
  const email = info?.email || (guardian ? undefined : rib.email);
  const group = info?.group || className;
  const room = home?.stays?.find(stay => stay.status === 'current')?.room;
  const admission = home?.admission;
  const diet = home?.diet_plan?.diet_type;
  const initials = name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map(word => word[0]!.toUpperCase()).join('');
  const avatar = c.dark ? (rib.config.accent === '#111214' ? c.tile : rib.config.accent) : rib.config.tint;
  const avatarInk = c.dark ? rib.config.tint : rib.config.accent;
  const ModeIcon = mode === 'dark' ? Moon : mode === 'light' ? Sun : Smartphone;
  return <>
    <Entrance><View style={styles.identity}>
      <View accessible={false} style={[styles.avatar, { backgroundColor: avatar, borderRadius: c.buttonRadius }]}>
        <Text style={[type.title, { color: avatarInk }]}>{initials || '·'}</Text>
      </View>
      <Text accessibilityRole="header" style={[c.heading, styles.center, { color: c.ink }]}>{name}</Text>
      <Text style={[type.label, styles.center, { color: c.muted }]}>{rib.profile.business}</Text>
      {guardian ? <View style={[styles.badge, { borderRadius: c.buttonRadius, backgroundColor: avatar }]}>
        <Text style={[type.label, { color: avatarInk }]}>Parent view</Text>
      </View> : null}
    </View></Entrance>
    {figures}
    <Entrance><Card>
      <Copy heading>Personal info</Copy>
      <InfoRow icon={UserRound} label="Name" value={name} />
      {email ? <InfoRow icon={Mail} label="E-mail" value={email} /> : null}
      {info?.phone ? <InfoRow icon={Phone} label="Phone" value={info.phone} /> : null}
      {info?.code ? <InfoRow icon={Hash} label="ID code" value={info.code} /> : null}
      {info?.site ? <InfoRow icon={Building2} label="Site" value={info.site} /> : null}
      {group && group !== room && group !== admission?.ward ?
        <InfoRow icon={Building2} label={group === className ? 'Class' : 'Department or location'} value={group} /> : null}
      {room ? <InfoRow icon={Bed} label="Room" value={room} /> : null}
      {admission?.bed ? <InfoRow icon={Bed} label="Bed" value={[admission.ward, admission.bed].filter(Boolean).join(' · ')} /> : null}
      {diet ? <InfoRow icon={Utensils} label="Diet" value={diet} /> : null}
      <Text style={[type.label, { color: c.muted }]}>Managed at front desk</Text>
    </Card></Entrance>
    <Entrance><Card>
      <Copy heading>Preferences</Copy>
      <ReminderPreference rib={rib} />
      {!rib.config.hideBalancePreference ? <SettingRow icon={EyeOff} title="Hide balances" value={hidden} onValueChange={setBalanceHidden} /> : null}
      <SettingRow icon={ModeIcon} title="Appearance" />
      <Segmented label="Appearance" options={modes} value={mode} change={setThemeMode} />
      {orderHistory ? <SettingRow icon={ReceiptText} title="Order history" onPress={orderHistory} /> : null}
      {openRequests ? <SettingRow icon={MessageSquare} title="Help & requests" onPress={openRequests} /> : null}
      {rib.picker ? <SettingRow icon={Repeat} title="Switch profile" disabled={busy} onPress={rib.picker} /> : null}
    </Card></Entrance>
    <Entrance><Card style={styles.logout}>
      <SettingRow icon={LogOut} title="Log out" disabled={busy} onPress={rib.logout} />
    </Card></Entrance>
  </>;
}

const styles = StyleSheet.create({
  identity: { alignItems: 'center', gap: space.xs, paddingVertical: space.sm },
  avatar: { width: 84, height: 84, alignItems: 'center', justifyContent: 'center', borderCurve: 'continuous' },
  center: { textAlign: 'center' },
  badge: { paddingHorizontal: space.md, paddingVertical: space.xs, borderCurve: 'continuous' },
  logout: { paddingVertical: space.xs },
});
