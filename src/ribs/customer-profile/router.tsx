import { createElement, type ReactNode } from 'react';
import { View } from 'react-native';
import { Text } from '../../text';
import { ChevronRight, LogOut, Moon, ReceiptText, Repeat, Sun, Smartphone, type LucideIcon } from 'lucide-react-native';
import { Card, Pressable, Segmented } from '../../ui';
import { setThemeMode, type, useTheme, useThemeMode, type ThemeMode } from '../../theme';
import { Entrance } from '../../motion';
import type { Portal } from '../customer-home/interactor';

const modes: { value: ThemeMode; label: string }[] = [
  { value: 'system', label: 'Phone' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

/** An account row like a quick-commerce app: icon on a grey tile, label, chevron. */
function Row({ icon, label, onPress, disabled }: { icon: LucideIcon; label: string; onPress: () => void; disabled?: boolean }) {
  const c = useTheme();
  return <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} accessibilityState={{ disabled }} onPress={onPress}
    style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, opacity: disabled ? 0.5 : 1 }}>
    <View style={{ width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: c.tile }}>
      {createElement(icon, { size: 18, color: c.ink, strokeWidth: 1.75 })}
    </View>
    <Text style={[type.text, { flex: 1, color: c.ink }]}>{label}</Text>
    <ChevronRight size={18} color={c.muted} />
  </Pressable>;
}

export function CustomerProfileRouter({ rib, busy, figures, orderHistory, className }: { rib: Portal; busy: boolean; figures?: ReactNode; orderHistory?: () => void; className?: string }) {
  const c = useTheme();
  const mode = useThemeMode();
  const initials = rib.profile.name.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]!.toUpperCase()).join('');
  const guardian = rib.profile.relation === 'guardian';
  const ModeIcon = mode === 'dark' ? Moon : mode === 'light' ? Sun : Smartphone;
  const caption = { fontSize: 12, lineHeight: 16, color: c.muted, marginTop: 6 };
  return <>
    <Entrance><View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 4 }}>
      <View style={{ width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: c.dark ? rib.config.accent : rib.config.tint }}>
        <Text style={[type.heading, { color: c.dark ? rib.config.tint : rib.config.accent }]}>{initials || '·'}</Text>
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ fontSize: 18, lineHeight: 23, fontWeight: '800', color: c.ink }}>{rib.profile.name}</Text>
        <Text style={{ fontSize: 13, lineHeight: 18, color: c.muted }}>{[rib.profile.business, rib.email].filter(Boolean).join(' · ')}</Text>
        {(className || guardian) ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 2 }}>
            {className ? <Text style={[type.label, { color: c.muted }]}>{className}</Text> : null}
            {guardian ? (
              <View style={{ paddingHorizontal: 10, paddingVertical: 2, borderRadius: c.buttonRadius, backgroundColor: c.dark ? rib.config.accent : rib.config.tint }}>
                <Text style={{ fontSize: 12, lineHeight: 16, fontWeight: '600', color: c.dark ? rib.config.tint : rib.config.accent }}>Parent view</Text>
              </View>
            ) : null}
          </View>
        ) : null}
      </View>
    </View></Entrance>
    {figures}
    <Text style={caption}>Your information</Text>
    <Entrance><Card style={{ paddingVertical: 4, gap: 0 }}>
      {orderHistory && <Row icon={ReceiptText} label="Order history" onPress={orderHistory} />}
      {rib.picker && <Row icon={Repeat} label="Switch profile" disabled={busy} onPress={rib.picker} />}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52 }}>
        <View style={{ width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: c.tile }}>
          <ModeIcon size={18} color={c.ink} strokeWidth={1.75} />
        </View>
        <Text style={[type.text, { color: c.ink }]}>Appearance</Text>
      </View>
      <View style={{ paddingBottom: 10 }}><Segmented label="Appearance" options={modes} value={mode} change={setThemeMode} /></View>
    </Card></Entrance>
    <Entrance><Card style={{ paddingVertical: 4, gap: 0 }}>
      <Row icon={LogOut} label="Log out" disabled={busy} onPress={rib.logout} />
    </Card></Entrance>
  </>;
}
