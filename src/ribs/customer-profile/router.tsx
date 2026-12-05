import type { ReactNode } from 'react';
import { View, Text } from 'react-native';
import { LogOut, Moon, Repeat, Sun, Smartphone } from 'lucide-react-native';
import { Action, Card, Copy, Segmented } from '../../ui';
import { setThemeMode, type, useTheme, useThemeMode, type ThemeMode } from '../../theme';
import { Entrance } from '../../motion';
import type { Portal } from '../customer-home/interactor';

const modes: { value: ThemeMode; label: string }[] = [
  { value: 'system', label: 'Phone' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

export function CustomerProfileRouter({ rib, busy, figures }: { rib: Portal; busy: boolean; figures?: ReactNode }) {
  const c = useTheme();
  const mode = useThemeMode();
  const initials = rib.profile.name.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]!.toUpperCase()).join('');
  const ModeIcon = mode === 'dark' ? Moon : mode === 'light' ? Sun : Smartphone;
  return <>
    <Entrance><Card style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
      <View style={{ width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: rib.config.tint }}>
        <Text style={[type.heading, { color: rib.config.accent }]}>{initials || '·'}</Text>
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Copy heading>{rib.profile.name}</Copy>
        <Copy muted>{rib.profile.business}</Copy>
        {!!rib.email && <Copy muted>{rib.email}</Copy>}
      </View>
    </Card></Entrance>
    {figures}
    <Entrance><Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <ModeIcon size={18} color={c.muted} />
        <Text style={[type.label, { color: c.ink, flex: 1 }]}>Appearance</Text>
      </View>
      <Segmented label="Appearance" options={modes} value={mode} change={setThemeMode} />
    </Card></Entrance>
    <Entrance><Card>
      {rib.picker && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Repeat size={18} color={c.muted} /><View style={{ flex: 1 }}><Action label="Switch profile" disabled={busy} onPress={rib.picker} /></View>
      </View>}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <LogOut size={18} color={c.muted} /><View style={{ flex: 1 }}><Action primary label="Sign out" disabled={busy} onPress={rib.logout} /></View>
      </View>
    </Card></Entrance>
  </>;
}
