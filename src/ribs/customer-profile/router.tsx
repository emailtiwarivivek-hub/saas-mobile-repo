import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useMutation } from '@tanstack/react-query';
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
    <SettingRow title="Reminders" value={enabled ?? false}
      accent={c.primary}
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
  return <>
    <Entrance><View style={styles.identity}>
      <View accessible={false} style={[styles.avatar, { backgroundColor: c.cta, borderRadius: c.buttonRadius }]}>
        <Text style={[type.title, { color: c.ctaInk }]}>{initials || '·'}</Text>
      </View>
      <View style={styles.identityText}>
        <Text accessibilityRole="header" style={[styles.name, { color: c.ink }]}>{name}</Text>
        <Text style={[type.label, { color: c.muted }]}>{rib.profile.business}</Text>
        {guardian ? <View style={[styles.badge, { backgroundColor: c.chip, borderColor: c.chipInk + '40' }]}>
          <Text style={[type.label, { color: c.chipInk, fontWeight: '600' }]}>Parent view</Text>
        </View> : null}
      </View>
    </View></Entrance>
    {figures}
    <Entrance><Card>
      <Copy heading>Personal info</Copy>
      <InfoRow label="Name" value={name} />
      {email ? <InfoRow label="E-mail" value={email} /> : null}
      {info?.phone ? <InfoRow label="Phone" value={info.phone} /> : null}
      {info?.code ? <InfoRow label="ID code" value={info.code} /> : null}
      {info?.site ? <InfoRow label="Site" value={info.site} /> : null}
      {group && group !== room && group !== admission?.ward ?
        <InfoRow label={group === className ? 'Class' : 'Department or location'} value={group} /> : null}
      {room ? <InfoRow label="Room" value={room} /> : null}
      {admission?.bed ? <InfoRow label="Bed" value={[admission.ward, admission.bed].filter(Boolean).join(' · ')} /> : null}
      {diet ? <InfoRow label="Diet" value={diet} /> : null}
      <Text style={[type.label, { color: c.muted }]}>Managed at the {rib.config.desk}</Text>
    </Card></Entrance>
    <Entrance><Card>
      <Copy heading>Preferences</Copy>
      <ReminderPreference rib={rib} />
      {!rib.config.hideBalancePreference ? <SettingRow title="Hide balances" value={hidden} onValueChange={setBalanceHidden} /> : null}
      <SettingRow title="Appearance" />
      <Segmented label="Appearance" options={modes} value={mode} change={setThemeMode} />
      {orderHistory ? <SettingRow title="Order history" onPress={orderHistory} /> : null}
      {openRequests ? <SettingRow title="Help & requests" onPress={openRequests} /> : null}
      {rib.picker ? <SettingRow title="Switch profile" disabled={busy} onPress={rib.picker} /> : null}
    </Card></Entrance>
    <Entrance><Card style={styles.logout}>
      <SettingRow title="Log out" disabled={busy} onPress={rib.logout} />
    </Card></Entrance>
  </>;
}

const styles = StyleSheet.create({
  identity: { flexDirection: 'row', alignItems: 'center', gap: space.lg, paddingVertical: space.sm },
  identityText: { flex: 1, gap: space.xs, alignItems: 'flex-start' },
  name: { fontSize: 24, lineHeight: 30, fontWeight: '600', letterSpacing: -0.4 },
  avatar: { width: 72, height: 72, alignItems: 'center', justifyContent: 'center', borderCurve: 'continuous' },
  badge: { borderWidth: 0, borderRadius: 999, paddingHorizontal: space.sm, paddingVertical: 2 },
  logout: { paddingVertical: space.xs },
});
