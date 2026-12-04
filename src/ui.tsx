import { useEffect, useRef, type ReactNode } from 'react';
import { Animated, Image, Pressable, Text, TextInput, View, type StyleProp, type ViewStyle } from 'react-native';
import { ChevronDown, ClipboardCheck, House, ReceiptText, Search, UserRound, X } from 'lucide-react-native';
import { radius, shadow, size, space, type, useTheme } from './theme';
import { animate, useReducedMotion } from './motion';
import type { Live, TileSpec, VerticalConfig } from './verticals';

const row = { flexDirection: 'row', alignItems: 'center', gap: space.sm } as const;
const center = { alignItems: 'center', justifyContent: 'center' } as const;
const circle = { ...center, width: 48, height: 48, borderRadius: 24 } as const;

export function Brand({ onPaper = false }: { onPaper?: boolean }) {
  const c = useTheme();
  return <View style={row}><View style={[center, { width: 44, height: 44, borderRadius: 22, backgroundColor: '#fff' }]}>
    <Image accessible={false} source={require('../assets/razorbill.png')} style={{ width: size.mark, height: size.mark }} /></View>
    <Text style={[type.brand, { color: onPaper ? c.ink : '#fff' }]}>Blade</Text></View>;
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const c = useTheme();
  return <View style={[shadow, { backgroundColor: c.paper, borderRadius: radius, padding: space.lg, gap: space.sm, borderWidth: 1, borderColor: c.line }, style]}>{children}</View>;
}

export function Action({ label, onPress, disabled = false, primary = false }: {
  label: string; onPress: () => void; disabled?: boolean; primary?: boolean;
}) {
  const c = useTheme();
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => ({ ...center, minHeight: size.control, paddingHorizontal: space.lg, borderRadius: 24,
      backgroundColor: primary ? '#090909' : 'transparent', borderWidth: primary && c.dark ? 1 : 0, borderColor: c.line, opacity: disabled || pressed ? 0.65 : 1 })}>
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
  return <View style={[row, { paddingHorizontal: 24, paddingTop: 16 }]}>
    <Pressable accessibilityRole="button" accessibilityLabel={'Switch business, ' + name} onPress={picker} style={{ flex: 1, minHeight: 48, justifyContent: 'center' }}>
      <Text style={[type.label, { color: c.muted }]}>{config.name}</Text>
      <View style={row}><Text numberOfLines={1} style={[type.text, { flexShrink: 1, color: c.ink, fontWeight: '700' }]}>{name}</Text><ChevronDown size={16} color={c.muted}/></View>
    </Pressable>
    <IconButton label="Search business tools" onPress={search}><Search color={c.ink} size={20}/></IconButton>
    <IconButton label="Open profile" onPress={profile}><UserRound color={c.ink} size={20}/></IconButton>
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

export function Tile({ tile, open, columns }: { columns: number; tile: TileSpec; open: () => void }) {
  const c = useTheme();
  return <View style={{ width: `${100 / columns}%`, padding: 4 }}>
    <Pressable accessibilityRole="button" accessibilityLabel={tile.label} onPress={open} style={({ pressed }) =>
      [center, { minHeight: 96, paddingVertical: 12, paddingHorizontal: 2, borderWidth: 1, borderColor: c.line, borderRadius: 16, backgroundColor: c.paper, gap: space.xs, opacity: pressed ? 0.7 : 1 }]}>
      <View style={[center, { width: 36, height: 36, borderRadius: 18, backgroundColor: c.tile }]}><Text accessible={false} style={{ fontSize: 20 }}>{tile.illustration}</Text></View>
      <Text style={[type.label, { color: c.ink, fontSize: 13, textAlign: 'center' }]}>{tile.label}</Text>
    </Pressable></View>;
}

export function Banner({ config, value, comparison, open }: { config: VerticalConfig; value?: string; comparison?: string; open: () => void }) {
  return <View style={[row, { minHeight: 168, padding: space.xl, borderRadius: 24, backgroundColor: config.accent }]}>
    <View style={{ flex: 1, gap: space.xs }}><Text style={[config.banner.figure ? type.label : type.heading, { color: '#fff' }]}>{config.banner.figure ?? config.headline.join(' ')}</Text>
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
  const reduced = useReducedMotion();
  const index = tabs.indexOf(active);
  const position = useRef(new Animated.Value(index)).current;
  useEffect(() => {
    if (reduced === false) animate(position, index, 160); else position.setValue(index);
    return () => position.stopAnimation();
  }, [index, position, reduced]);
  return <View accessibilityRole="tablist" style={[row, shadow, { alignSelf: 'center', backgroundColor: '#0b0b0c', gap: 0, padding: 4, borderRadius: 32, marginVertical: 8 }]}>
    <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 4, top: 4, bottom: 4, width: 86, borderRadius: 24, backgroundColor: '#373839', transform: [{ translateX: Animated.multiply(position, 86) }] }}/>
    {tabs.map(tab => {
      const Icon = icons[tab];
      const selected = tab === active;
      const color = selected ? '#fff' : '#bcbdbd';
      return <Pressable key={tab} accessibilityRole="tab" accessibilityState={{ selected }} accessibilityLabel={tab} onPress={() => select(tab)}
        style={[center, { minHeight: 48, width: 86 }]}>
        <Icon size={20} color={color}/><Text style={{ fontSize: 12, color, fontWeight: '600' }}>{tab}</Text>
      </Pressable>;
    })}
  </View>;
}
