import { Building2, Check, LogOut, Mail, ShieldCheck, UserRound } from 'lucide-react-native';
import type { StaffMe } from '../../lib/staff';
import { Entrance } from '../../motion';
import { setThemeMode, useTheme, useThemeMode, type ThemeMode } from '../../theme';
import { Card, Copy, InfoRow, Notice, Segmented, SettingRow } from '../../ui';
import { roleName } from './view';

const modes: { value: ThemeMode; label: string }[] = [{ value: 'system', label: 'Phone' }, { value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }];

export function AccountTab({ me, busy, error, switchBusiness, logout }: {
  me: StaffMe; busy: boolean; error: string; switchBusiness: (id: string) => void; logout: () => void;
}) {
  const c = useTheme();
  const mode = useThemeMode();
  return <>
    <Notice text={error} tone="danger" />
    <Entrance><Card>
      <Copy heading>You</Copy>
      <InfoRow icon={UserRound} label="Name" value={me.user.name} />
      <InfoRow icon={Mail} label="E-mail" value={me.user.email} />
      <InfoRow icon={ShieldCheck} label="Role" value={roleName(me)} />
    </Card></Entrance>
    {me.orgs.length > 1 ? <Entrance><Card>
      <Copy heading>Your businesses</Copy>
      {me.orgs.map(org => <SettingRow key={org.id} icon={org.id === me.tenant.id ? Check : Building2} iconBg={c.chip} iconColor={c.chipInk} title={org.name}
        accessibilityLabel={org.id === me.tenant.id ? org.name + ', open now' : 'Switch to ' + org.name}
        disabled={busy || org.id === me.tenant.id} onPress={() => switchBusiness(org.id)} />)}
    </Card></Entrance> : null}
    <Entrance><Card><Copy heading>Appearance</Copy><Segmented label="Appearance" options={modes} value={mode} change={setThemeMode} /></Card></Entrance>
    <Entrance><Card style={{ paddingVertical: 4 }}>
      <SettingRow icon={LogOut} iconBg={c.danger + '14'} iconColor={c.danger} title="Log out" disabled={busy} onPress={logout} />
    </Card></Entrance>
  </>;
}
