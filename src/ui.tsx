import type { ReactNode } from 'react';
import { Image, Pressable, Text, TextInput, View, type StyleProp, type ViewStyle } from 'react-native';
import { Bell, ClipboardCheck, House, ReceiptText, Search, UserRound, X } from 'lucide-react-native';
import { radius, shadow, size, space, type, useTheme } from './theme';
import type { Live, TileSpec, VerticalConfig } from './verticals';

const row = { flexDirection: 'row', alignItems: 'center', gap: space.sm } as const;
const center = { alignItems: 'center', justifyContent: 'center' } as const;
const circle = { ...center, width: 48, height: 48, borderRadius: 24 } as const;

export function Brand() {
  return <View style={row}><View style={[center, { width: 44, height: 44, borderRadius: 22, backgroundColor: '#fff' }]}>
    <Image accessible={false} source={require('../assets/razorbill.png')} style={{ width: size.mark, height: size.mark }} /></View>
    <Text style={[type.brand, { color: '#fff' }]}>Blade</Text></View>;
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const c = useTheme();
  return <View style={[shadow, { backgroundColor: c.paper, borderRadius: radius, padding: space.lg, gap: space.sm }, style]}>{children}</View>;
}

export function Action({ label, onPress, disabled = false, primary = false }: {
  label: string; onPress: () => void; disabled?: boolean; primary?: boolean;
}) {
  const c = useTheme();
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => ({ ...center, minHeight: size.control, paddingHorizontal: space.lg, borderRadius: 24,
      backgroundColor: primary ? '#090909' : 'transparent', opacity: disabled || pressed ? 0.65 : 1 })}>
    <Text style={[type.label, { color: primary ? '#fff' : c.ink }]}>{label}</Text>
  </Pressable>;
}

export function Notice({ text }: { text: string }) {
  const c = useTheme();
  return text ? <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={[type.text, { color: c.ink }]}>{text}</Text> : null;
}

export function Dot({ color }: { color: string }) {
  return <View style={{ backgroundColor: color, width: 8, height: 8, borderRadius: 4 }} />;
}

export function IconButton({ label, children, onPress, dark, disabled }:  { label: string; children: ReactNode; onPress: () => void; dark?: boolean; disabled?: boolean }) {
  const c = useTheme();
  return <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} accessibilityState={{ disabled }} onPress={onPress}
    style={[circle, { borderWidth: 1, borderColor: dark ? '#444' : c.line, backgroundColor: dark ? '#262626' : c.paper }]}>
    {children}</Pressable>;
}

export function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress?: () => void }) {
  const c = useTheme();
  return <Pressable accessibilityRole={onPress ? 'button' : 'text'} accessibilityState={{ selected }} onPress={onPress}
    style={[center, { minHeight: 44, paddingHorizontal: 14, borderRadius: 24, borderWidth: 1, borderColor: c.line, backgroundColor: selected ? '#090909' : c.paper }]}>
    <Text style={[type.label, { color: selected ? '#fff' : c.ink }]}>{label}</Text></Pressable>;
}

export function Pill({ text, accent }: { text: string; accent: string }) {
  return <View style={{ alignSelf: 'center', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 32, backgroundColor: accent }}>
    <Text style={[type.label, { color: '#fff' }]}>{text}</Text></View>;
}

export function Signature({ text }: { text: string }) {
  const c = useTheme();
  return <View style={[center, { minWidth: 54, minHeight: 54, paddingHorizontal: 6, backgroundColor: c.tile, borderRadius: 16 }]}>
    <Text style={[type.label, type.mono, { color: c.ink }]}>{text}</Text></View>;
}

export function Header({ name, config, picker, profile, search }: { name: string; config: VerticalConfig; picker: () => void; profile: () => void; search: () => void }) {
  const c = useTheme();
  return <View style={[row, { paddingHorizontal: space.xl, paddingVertical: space.md }]}>
    <IconButton label="Search business tools" onPress={search}><Search color={c.ink} size={20} /></IconButton>
    <Pressable onPress={picker} accessibilityRole="button" accessibilityLabel={'Switch business, ' + name} style={[center, { flex: 1, minHeight: 48 }]}>
      <Text style={{ color: c.muted }}>Business</Text>
      <View style={row}><Dot color={config.accent} /><Text numberOfLines={1} style={[type.label, { flexShrink: 1, color: c.ink }]}>{name}</Text></View>
    </Pressable>
    <IconButton label="Notifications, open profile" onPress={profile}><Bell color={c.ink} size={20} /></IconButton>
  </View>;
}

export function SearchField({ value, change, label }: { value: string; change: (text: string) => void; label: string }) {
  const c = useTheme();
  return <View style={[row, { minHeight: 50, borderRadius: 25, borderWidth: 1, borderColor: c.line, paddingHorizontal: space.lg, backgroundColor: c.paper }]}>
    <Search color={c.muted} size={20} />
    <TextInput accessibilityLabel={label} placeholder={label} placeholderTextColor={c.muted} value={value} onChangeText={change}
      autoCapitalize="none" autoCorrect={false} returnKeyType="search" style={[type.text, { flex: 1, minHeight: 48, color: c.ink }]} />
    {!!value && <Pressable accessibilityLabel="Clear search" accessibilityRole="button" onPress={() => change('')} style={circle}>
      <X size={18} color={c.muted} /></Pressable>}
  </View>;
}

export function Tile({ tile, open }: { tile: TileSpec; open: () => void }) {
  const c = useTheme();
  return <View style={{ width: '25%', padding: 3 }}>
    <Pressable accessibilityRole="button" accessibilityLabel={tile.label} onPress={open} style={({ pressed }) =>
      [center, { aspectRatio: 1, minHeight: 78, paddingVertical: 8, borderRadius: 16, backgroundColor: c.tile, gap: space.xs, opacity: pressed ? 0.7 : 1 }]}>
      <View style={[center, { width: 36, height: 36, borderRadius: 18, backgroundColor: c.paper }]}><Text accessible={false} style={{ fontSize: 22 }}>{tile.illustration}</Text></View>
      <Text style={[type.label, { color: c.ink, fontSize: 13, textAlign: 'center' }]}>{tile.label}</Text>
    </Pressable></View>;
}

export function Banner({ config, value, comparison, open }: { config: VerticalConfig; value?: string; comparison?: string; open: () => void }) {
  return <View style={[row, { padding: space.xl, borderRadius: 20, backgroundColor: config.accent }]}>
    <View style={{ flex: 1, gap: space.xs }}><Text style={[type.label, { color: '#fff' }]}>{config.banner.figure ?? config.headline.join(' ')}</Text>
      {value != null && <Text style={[type.title, { color: '#fff' }]}>{value}</Text>}
      {value != null && <Text style={{ color: '#fff' }}>{comparison || 'Today so far'}</Text>}
      <View style={{ alignSelf: 'flex-start', marginTop: 8 }}><Action primary onPress={open}
        label={config.live === 'Orders' ? 'View orders' : config.live ? 'View check-ins' : 'Open reports'} /></View></View>
    <View style={[circle, { width: 70, height: 70, borderRadius: 35, backgroundColor: '#ffffff21' }]}>
      <Text accessible={false} aria-hidden style={{ fontSize: 46 }}>{config.banner.illustration}</Text>
    </View>
  </View>;
}

export type Tab = 'Home' | Live | 'Profile';
const icons = { Home: House, Orders: ReceiptText, 'Check-ins': ClipboardCheck, Profile: UserRound };
export function PillTabBar({ live, active, select }: { live: Live | null; active: Tab; select: (tab: Tab) => void }) {
  const tabs: Tab[] = live ? ['Home', live, 'Profile'] : ['Home', 'Profile'];
  return <View accessibilityRole="tablist" style={[row, shadow, { alignSelf: 'center', backgroundColor: '#090909', borderRadius: 32,
    marginHorizontal: space.lg, marginVertical: space.sm, padding: 6, gap: space.md }]}>
    {tabs.map(tab => {
      const Icon = icons[tab];
      const selected = tab === active;
      return <Pressable key={tab} accessibilityRole="tab" accessibilityState={{ selected }} accessibilityLabel={tab} onPress={() => select(tab)}
        style={[row, center, { minHeight: 46, minWidth: 54, borderRadius: 26, backgroundColor: selected ? '#292929' : 'transparent' }]}>
        <Icon size={21} color={selected ? '#fff' : '#a4a4a4'} />
      </Pressable>;
    })}
  </View>;
}
