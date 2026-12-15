import { createElement, isValidElement, memo, useContext, useId, useLayoutEffect, useState, useEffect, useRef, type ComponentRef, type ComponentType, type ReactElement, type ReactNode } from 'react';
import { AccessibilityInfo, ActivityIndicator, Animated, Easing, Modal, Platform, ScrollView, RefreshControl, StyleSheet, Image, Pressable as NativePressable, type PressableProps, View, useWindowDimensions, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { Text, TextInput, AnimatedText } from './text';
import { ArrowDownRight, ArrowUpRight, CalendarDays, Check, ChevronDown, ChevronRight, Minus, Package, Plus, Utensils, Wallet, House, ReceiptText, Search, Trash2, UserRound, X, type LucideIcon } from 'lucide-react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { BusinessStyle, OnBand, inkOn, isDark, labelledTabColors, shadow, size, space, type, useTheme } from './theme';
import { Entrance, Refreshing, useBump, useTransition, usePressScale, useShimmer, Sheet, SheetNavigation, animate, useReducedMotion, useCloseSheet } from './motion';
import { parcelTones, tabLabel, type Tab, type VerticalConfig } from './verticals';
import { SolidBox, SolidHome, SolidUser } from './solid-icons';

const row = { flexDirection: 'row', alignItems: 'center', gap: space.sm } as const;
const center = { alignItems: 'center', justifyContent: 'center' } as const;
const circle = { ...center, width: 48, height: 48, borderRadius: 24 } as const;

export function Pressable({ onPressIn, onPressOut, containerStyle, ...props }: PressableProps & { containerStyle?: StyleProp<ViewStyle> }) {
  const { scale, press } = usePressScale();
  return <Animated.View style={[containerStyle, { transform: [{ scale }] }]}><NativePressable pressRetentionOffset={48} {...props}
    onPressIn={event => { press(true); onPressIn?.(event); }}
    onPressOut={event => { press(false); onPressOut?.(event); }}
  /></Animated.View>;
}

export function VerticalMark({ config, large = false, dark = false }: { config: VerticalConfig; large?: boolean; dark?: boolean }) {
  const c = useTheme();
  const diameter = large ? 64 : dark ? 40 : 44;
  const icon = large ? 44 : dark ? 26 : 32;
  return <View accessible={false} importantForAccessibility="no-hide-descendants" aria-hidden
    style={[center, { width: diameter, height: diameter, borderRadius: diameter / 2,
    backgroundColor: dark ? 'rgba(255,255,255,0.14)' : c.dark ? (config.accent === '#111214' ? c.tile : config.accent) : config.tint }]}>
    <Svg width={icon} height={icon} viewBox="0 0 44 42">
      <Path d={config.art} fill="none" stroke={dark ? '#ffffff' : c.dark ? config.tint : config.accent}
        strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg></View>;
}

export function EmptyState({ text, action }: { text: string; action?: ReactNode }) {
  const config = useContext(BusinessStyle);
  return <Entrance><Card style={{ alignItems: 'center', paddingVertical: 16, gap: 8 }}>
    {config && <VerticalMark config={config} />}
    <Copy muted>{text}</Copy>{action}
  </Card></Entrance>;
}

export function Brand({ onPaper = false }: { onPaper?: boolean }) {
  const c = useTheme();
  return <View style={row}><View style={[center, { width: 44, height: 44, borderRadius: 22, backgroundColor: '#0b0b0c' }]}>
    <Image accessible={false} source={require('../assets/razorbill-black.png')} style={{ width: size.mark, height: size.mark }} /></View>
    <Text style={[type.brand, { color: onPaper ? c.ink : '#fff' }]}>Blade</Text></View>;
}

/** A content card. `band` makes it the business's dark focal block (text inside turns light). */
/** The business's gradient behind a focal card: deep band colour into the accent, with two soft light circles. */
export function Glow({ config }: { config: VerticalConfig }) {
  // Drawn at the card's measured size: a percentage-sized Svg doesn't fill the card on iOS, and stretching would make the circles ovals.
  const [box, setBox] = useState({ w: 0, h: 0 });
  const id = 'glow' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const { w, h } = box;
  return <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
    onLayout={e => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
    {w > 0 && <Svg width={w} height={h}>
      <Defs><LinearGradient id={id} x1="0" y1={h} x2={w} y2="0" gradientUnits="userSpaceOnUse">
        <Stop offset="0" stopColor={config.band} /><Stop offset="1" stopColor={config.accent} />
      </LinearGradient></Defs>
      <Rect x="0" y="0" width={w} height={h} fill={'url(#' + id + ')'} />
      <Circle cx={w - h * 0.15} cy={-h * 0.05} r={h * 0.55} fill="#ffffff" opacity={0.1} />
      <Circle cx={w + h * 0.1} cy={h * 0.45} r={h * 0.4} fill="#ffffff" opacity={0.08} />
    </Svg>}
  </View>;
}
export function Card({ children, style, band = false }: { children: ReactNode; style?: StyleProp<ViewStyle>; band?: boolean }) {
  const c = useTheme();
  const config = useContext(BusinessStyle);
  const focal = band && config;
  // White cards on a white page: a 1px line keeps them apart (no shadows).
  const card = <View style={[{
    backgroundColor: focal ? config.band : c.paper, borderRadius: c.cardRadius + (focal ? 4 : 0), borderCurve: 'continuous',
    overflow: focal ? 'hidden' : 'visible', padding: focal ? 18 : 16, gap: space.sm },
    { borderWidth: focal || c.flat ? 0 : 1, borderColor: c.line }, !c.dark && !focal && shadow, style]}>
    {focal && <Glow config={config} />}{children}</View>;
  return band ? <OnBand.Provider value>{card}</OnBand.Provider> : card;
}

export type Trend = { direction: 'up' | 'down'; better: boolean };

export function TrendArrow({ trend }: { trend: Trend }) {
  const c = useTheme();
  const Icon = trend.direction === 'up' ? ArrowUpRight : ArrowDownRight;
  return <View accessible={false} importantForAccessibility="no-hide-descendants" aria-hidden>
    <Icon size={16} color={trend.better ? c.success : c.danger} strokeWidth={2} />
  </View>;
}

const trendUpBetter = Object.freeze<Trend>({ direction: 'up', better: true });
const trendUpWorse = Object.freeze<Trend>({ direction: 'up', better: false });
const trendDownBetter = Object.freeze<Trend>({ direction: 'down', better: true });
const trendDownWorse = Object.freeze<Trend>({ direction: 'down', better: false });

export function changeTrend(delta: number, lowerIsBetter = false): Trend | undefined {
  if (!delta) return undefined;
  if (delta > 0) return lowerIsBetter ? trendUpWorse : trendUpBetter;
  return lowerIsBetter ? trendDownBetter : trendDownWorse;
}

export function StatCard({ label, value, icon, unit, caption, change, trend, onPress, accessibilityLabel }: {
  label: string; value: ReactNode; icon?: ReactNode; unit?: string; caption?: string; change?: string; trend?: Trend;
  onPress?: () => void; accessibilityLabel?: string;
}) {
  const c = useTheme();
  const card = <Card style={uiStyles.statCard}>
    <View style={[row, { justifyContent: 'space-between', minHeight: 28 }]}>
      <Text style={[type.label, { flex: 1, color: c.muted }]}>{label}</Text>
      {trend ? <TrendArrow trend={trend} /> : icon}
    </View>
    <View style={uiStyles.statFigure}>
      <Text numberOfLines={1} adjustsFontSizeToFit style={[uiStyles.statValue, type.mono, { color: c.ink }]}>
        {value}{unit ? <Text style={[type.label, { color: c.muted, letterSpacing: 0 }]}>{' ' + unit}</Text> : null}
      </Text>
      {change ? <Text style={[type.caption, type.mono, { color: c.muted }]}>{change}</Text> : null}
    </View>
    {caption ? <Text style={[type.caption, { color: c.muted }]}>{caption}</Text> : null}
  </Card>;
  return onPress ? <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} onPress={onPress}>{card}</Pressable> :
    <View accessible={!!accessibilityLabel} accessibilityLabel={accessibilityLabel}>{card}</View>;
}

export function Action({ label, onPress, disabled = false, primary = false, compact = false, loading = false, muted = false, destructive = false }: {
  label: string; onPress: () => void; disabled?: boolean; primary?: boolean; compact?: boolean; loading?: boolean; muted?: boolean; destructive?: boolean;
}) {
  const c = useTheme();
  const fill = destructive ? (c.dark ? '#ef4444' : '#dc2626') : primary ? (c.onBand ? c.ink : c.cta) : undefined;
  const ink = destructive ? '#fff' : primary ? (c.onBand ? inkOn(c.ink) : c.ctaInk) : muted ? c.muted : c.ink;
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled, busy: loading }} disabled={disabled || loading} onPress={onPress}
    style={({ pressed }) => ({ ...center, minHeight: compact ? 44 : Math.max(48, size.control), paddingHorizontal: compact ? space.md : space.lg,
      borderRadius: c.buttonRadius, borderCurve: 'continuous',
      backgroundColor: fill ?? 'transparent', borderWidth: fill ? 0 : 1, borderColor: c.line, opacity: disabled && !loading ? 0.5 : pressed ? 0.85 : 1 })}>
    <View style={row}>{loading ? <ActivityIndicator size="small" color={ink} /> : null}
      <Text style={[type.label, { fontSize: compact ? 13 : 15, lineHeight: compact ? 18 : 20, fontWeight: '600', color: ink }]}>{label}</Text></View>
  </Pressable>;
}

export function Notice({ text }: { text: string }) {
  const c = useTheme();
  return text ? <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={[type.text, { color: c.ink }]}>{text[0].toUpperCase() + text.slice(1)}</Text> : null;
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

function isLucideIcon(icon: LucideIcon | ReactNode): icon is LucideIcon {
  return typeof icon === 'function' || (typeof icon === 'object' && icon !== null && !isValidElement(icon) && 'render' in icon);
}

export function HeaderPill({ label, icon, onPress, accessibilityLabel }: {
  label: string; icon?: LucideIcon | ReactNode; onPress: () => void; accessibilityLabel?: string;
}) {
  const c = useTheme();
  const config = useContext(BusinessStyle);
  const accent = config ? (c.dark ? config.tint : config.accent) : c.primary;
  return <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? label} hitSlop={4} onPress={onPress}
    style={[row, { justifyContent: 'center', height: 36, minWidth: 36, paddingHorizontal: space.md, gap: 6, borderRadius: 999,
      backgroundColor: c.paper, borderWidth: 1, borderColor: c.line }]}>
    {icon ? (isLucideIcon(icon) ? createElement(icon, { size: 15, color: accent, strokeWidth: 2 }) : icon) : null}
    <Text numberOfLines={1} style={[type.label, type.mono, { fontWeight: '600', color: c.ink }]}>{label}</Text>
  </Pressable>;
}

export function BadgeIconButton({ icon: Icon, badge = false, onPress, accessibilityLabel, dark = false, outlined = false }: {
  icon: ComponentType<{ size?: number; color?: string; strokeWidth?: number }>; outlined?: boolean; badge?: boolean; onPress: () => void; accessibilityLabel: string; dark?: boolean;
}) {
  const c = useTheme();
  const config = useContext(BusinessStyle);
  const accent = config ? (c.dark || dark ? config.tint : config.accent) : (dark ? '#ffffff' : c.primary);
  return <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} hitSlop={4} onPress={onPress}
    style={[center, outlined ? uiStyles.outlinedButton : dark
      ? { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.15)' }
      : { width: 38, height: 38, borderRadius: 19, backgroundColor: c.paper, borderWidth: 1, borderColor: c.line }]}>
    <Icon size={outlined ? 22 : dark ? 19 : 18} color={dark ? '#ffffff' : c.ink} strokeWidth={2} />
    {badge ? <View pointerEvents="none" accessible={false}
      style={{ position: 'absolute', top: outlined ? 4 : 7, right: outlined ? 4 : dark ? 7 : 5, width: 8, height: 8, borderRadius: 4,
        backgroundColor: outlined ? parcelTones.coral : accent }} /> : null}
  </Pressable>;
}

export function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress?: () => void }) {
  const c = useTheme();
  return <Pressable accessibilityRole={onPress ? 'button' : 'text'} aria-selected={selected} accessibilityState={{ selected }} onPress={onPress}
    style={[center, { minHeight: 40, paddingHorizontal: 16, borderRadius: 999, borderCurve: 'continuous', backgroundColor: selected ? c.primary : c.paper },
      !selected && { borderWidth: 1, borderColor: c.line }]}>
    <Text style={[type.label, { color: selected ? inkOn(c.primary) : c.ink }]}>{label}</Text></Pressable>;
}

const AnimatedPath = Animated.createAnimatedComponent(Path);
/** Plays once after a submit succeeds: the circle pops, the tick draws, then it hands back. */
export function SuccessMoment({ title, detail, accent, done }: { title: string; detail?: string; accent: string; done: () => void }) {
  const reduced = useReducedMotion();
  const progress = useRef(new Animated.Value(0)).current;
  const callback = useRef(done);
  useLayoutEffect(() => { callback.current = done; }, [done]);
  useLayoutEffect(() => {
    if (reduced !== false) { progress.setValue(1); const id = setTimeout(() => callback.current(), 900); return () => clearTimeout(id); }
    const animation = Animated.sequence([
      Animated.timing(progress, { toValue: 1, duration: 420, easing: Easing.out(Easing.back(1.6)), useNativeDriver: false }),
      Animated.delay(1100),
    ]);
    animation.start(({ finished }) => { if (finished) callback.current(); });
    return () => animation.stop();
  }, [progress, reduced]);
  return <Card style={{ alignItems: 'center', paddingVertical: 32, gap: 12 }}>
    <View accessibilityRole="alert" accessibilityLabel={title} accessibilityLiveRegion="polite" />
    <Animated.View style={[center, { width: 72, height: 72, borderRadius: 36, backgroundColor: accent,
      opacity: progress.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1, 1] }),
      transform: [{ scale: progress.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) }] }]}>
      <Svg width={40} height={40} viewBox="0 0 48 48"><AnimatedPath d="M10 25l9 9 19-19" fill="none"
        stroke={inkOn(accent)} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="44 44"
        strokeDashoffset={progress.interpolate({ inputRange: [0, 0.35, 1], outputRange: [44, 44, 0], extrapolate: 'clamp' })} /></Svg>
    </Animated.View>
    <Copy heading>{title}</Copy>{detail && <Copy muted>{detail}</Copy>}
  </Card>;
}

/** Quick-commerce ADD button that turns into a − qty + stepper once the item is in the cart. */
export function AddStepper({ qty, add, remove, label, accent, disabled = false, wide = false, small = false }: {
  qty: number; add: () => void; remove: () => void; label: string; accent: string; disabled?: boolean; wide?: boolean;
  /** A square "+" on a product picture that opens into a compact stepper. */
  small?: boolean;
}) {
  const c = useTheme();
  const shown = useTransition(qty > 0 ? 1 : 0);
  const bump = useBump(qty, true);
  const { scale, press } = usePressScale();
  const fg = inkOn(accent);
  const hit = { top: 6, bottom: 6, left: 6, right: 6 };
  const handlers = { onPressIn: () => press(true), onPressOut: () => press(false) };
  return <Animated.View style={{ height: wide ? 44 : small ? 34 : 36, width: wide ? 132 : small ? 64 : 88, borderRadius: 999, transform: [{ scale }], opacity: disabled && !qty ? 0.45 : 1 }}>
    <Animated.View pointerEvents={qty > 0 ? 'none' : 'auto'} style={[small ? { position: 'absolute', top: 0, right: 0, bottom: 0, width: 56 } : StyleSheetFill, { opacity: Animated.subtract(1, shown) }]}>
      <NativePressable {...handlers} hitSlop={hit} disabled={disabled} accessibilityRole="button" accessibilityLabel={'Add ' + label} accessibilityState={{ disabled }} onPress={add}
        style={[center, { flex: 1, borderRadius: 999, borderWidth: 1, backgroundColor: c.dark ? c.paper : blend(accent), borderColor: c.dark ? c.ink : accent }]}>
        <Text style={{ color: c.dark ? c.ink : accent, fontSize: 13, fontWeight: '700', letterSpacing: 0.3 }}>ADD</Text>
      </NativePressable>
    </Animated.View>
    <Animated.View pointerEvents={qty > 0 ? 'auto' : 'none'} style={[StyleSheetFill, row, { gap: 0, borderRadius: 999, backgroundColor: accent, opacity: shown,
      transform: [{ scale: shown.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) }] }]}>
      <NativePressable {...handlers} hitSlop={hit} accessibilityRole="button" accessibilityLabel={(qty === 1 ? 'Remove ' : 'Remove one ') + label} onPress={remove} style={[center, { flex: 1, alignSelf: 'stretch' }]}>
        {qty === 1 ? <Trash2 size={15} color={fg} strokeWidth={2.5} /> : <Minus size={16} color={fg} strokeWidth={3} />}</NativePressable>
      <AnimatedText accessibilityLiveRegion="polite" accessibilityLabel={qty + ' in cart'} style={[type.label, type.mono, { color: fg, fontWeight: '700', minWidth: 20, textAlign: 'center', transform: [{ scale: bump }] }]}>{qty}</AnimatedText>
      <NativePressable {...handlers} hitSlop={hit} disabled={disabled} accessibilityRole="button" accessibilityLabel={'Add one more ' + label} onPress={add} style={[center, { flex: 1, alignSelf: 'stretch', opacity: disabled ? 0.5 : 1 }]}>
        <Plus size={16} color={fg} strokeWidth={3} /></NativePressable>
    </Animated.View>
  </Animated.View>;
}
/** The accent at 6% on white, opaque so it reads over a product picture. */
const blend = (hex: string) => '#' + [1, 3, 5].map(i => Math.round(255 - (255 - parseInt(hex.slice(i, i + 2), 16)) * 0.06).toString(16).padStart(2, '0')).join('');
const StyleSheetFill ={ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 } as const;

/** A tick box with a short pop when it changes. */
export function Checkbox({ checked, change, label, disabled }: { checked: boolean; change: (checked: boolean) => void; label: string; disabled?: boolean }) {
  const c = useTheme();
  const on = useTransition(checked ? 1 : 0);
  const bump = useBump(checked ? 1 : 0, true);
  return <NativePressable disabled={disabled} accessibilityRole="checkbox" aria-checked={checked} accessibilityState={{ checked, disabled }} accessibilityLabel={label}
    onPress={() => change(!checked)} style={[row, { minHeight: 48, gap: 12 }]}>
    <Animated.View style={[center, { width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: checked ? c.primary : c.muted, transform: [{ scale: bump }] }]}>
      <Animated.View style={[center, StyleSheetFill, { borderRadius: 4, backgroundColor: c.primary, opacity: on }]}>
        <Check size={16} color={inkOn(c.primary)} strokeWidth={3} /></Animated.View>
    </Animated.View>
    <Text style={[type.text, { color: c.ink, flex: 1 }]}>{label}</Text>
  </NativePressable>;
}

export function Pill({ text, accent }: { text: string; accent: string }) {
  const reduced = useReducedMotion();
  const last = useRef(text);
  const [outgoing, setOutgoing] = useState<string | null>(null);
  const opacity = useRef(new Animated.Value(1)).current;
  useLayoutEffect(() => {
    if (last.current !== text && reduced === false) {
      setOutgoing(last.current);
      opacity.setValue(0);
      animate(opacity, 1, 160, () => setOutgoing(null));
    } else { opacity.setValue(1); setOutgoing(null); }
    last.current = text;
    return () => opacity.stopAnimation();
  }, [text, reduced, opacity]);
  return <View style={{ alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 32, backgroundColor: accent }}>
    {outgoing && <AnimatedText aria-hidden numberOfLines={1} style={[type.label, { position: 'absolute', color: inkOn(accent), opacity: Animated.subtract(1, opacity) }]}>{outgoing}</AnimatedText>}
    <AnimatedText style={[type.label, type.mono, { color: inkOn(accent), opacity }]}>{text}</AnimatedText></View>;
}

export function Signature({ text }: { text: string }) {
  const c = useTheme();
  return <View style={[center, { minWidth: 54, minHeight: 54, paddingHorizontal: 6, backgroundColor: c.tile, borderRadius: 16 }, c.edge]}>
    <Text style={[type.label, type.mono, { color: c.ink }]}>{text}</Text></View>;
}

export function SearchField({ value, change, label }: { value: string; change: (text: string) => void; label: string }) {
  const c = useTheme();
  return <View style={[row, { minHeight: 48, borderRadius: 999, paddingHorizontal: space.lg, backgroundColor: c.paper, borderWidth: 1, borderColor: c.line }]}>
    <Search color={c.muted} size={20} />
    <TextInput accessibilityLabel={label} placeholder={label} placeholderTextColor={c.muted} value={value} onChangeText={change}
      autoCapitalize="none" autoCorrect={false} returnKeyType="search" style={[type.text, { flex: 1, minHeight: 48, color: c.ink }]} />
    {!!value && <Pressable accessibilityLabel="Clear search" accessibilityRole="button" onPress={() => change('')} style={circle}>
      <X size={18} color={c.muted} /></Pressable>}
  </View>;
}

const icons = { Home: House, Order: Utensils, Orders: ReceiptText, Classes: CalendarDays, Timetable: CalendarDays, Fees: Wallet, Parcels: Package, Profile: UserRound };
const solidIcons = { Home: SolidHome, Parcels: SolidBox, Profile: SolidUser };
const tabSlot = 56;
const labelledSlot = 72;
export function PillTabBar({ tabs, active, select }: { tabs: Tab[]; active: Tab; select: (tab: Tab) => void }) {
  const c = useTheme();
  const config = useContext(BusinessStyle);
  const accent = config ? (c.dark && config.accent === '#111214' ? c.cta : config.accent) : c.primary;
  const activeInk = inkOn(accent);
  const reduced = useReducedMotion();
  const index = Math.max(0, tabs.indexOf(active));
  const position = useRef(new Animated.Value(index)).current;
  useEffect(() => {
    if (reduced === false) animate(position, index, 160); else position.setValue(index);
    return () => position.stopAnimation();
  }, [index, position, reduced]);
  if (config?.labelledTabs) return <LabelledTabs tabs={tabs} active={active} select={select} position={position} />;
  return <View accessibilityRole="tablist" style={[uiStyles.tabBar, c.dark && { borderColor: c.line }]}>
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, uiStyles.tabCircles]}>
      {tabs.map(tab => <View key={tab} style={[uiStyles.tabCircle, c.dark && { backgroundColor: c.line }]} />)}
    </View>
    <Animated.View pointerEvents="none" style={[uiStyles.activeTabCircle, { backgroundColor: accent,
      transform: [{ translateX: Animated.multiply(position, tabSlot) }] }]} />
    {tabs.map(tab => {
      const Icon = icons[tab];
      const selected = tab === active;
      return <Pressable key={tab} accessibilityRole="tab" aria-selected={selected} accessibilityState={{ selected }} accessibilityLabel={tabLabel(tab)} onPress={() => select(tab)}
        style={uiStyles.tabButton}>
        <Icon size={21} color={selected ? activeInk : '#fff'} strokeWidth={selected ? 2.1 : 1.8} />
      </Pressable>;
    })}
  </View>;
}

function LabelledTabs({ tabs, active, select, position }: {
  tabs: Tab[]; active: Tab; select: (tab: Tab) => void; position: Animated.Value;
}) {
  const { width } = useWindowDimensions();
  const barWidth = Math.min(420, width - 32);
  const slot = width < 350 ? tabSlot : labelledSlot;
  const selectedWidth = barWidth - 14 - (tabs.length - 1) * slot;
  return <View accessibilityRole="tablist" style={[uiStyles.tabBar, { width: barWidth, padding: 6, backgroundColor: '#111111', borderColor: '#111111' }]}>
    <Animated.View pointerEvents="none" style={{
      position: 'absolute', top: 6, left: 6, width: selectedWidth, height: 56, borderRadius: 28,
      backgroundColor: labelledTabColors.fill, transform: [{ translateX: Animated.multiply(position, slot) }],
    }} />
    {tabs.map(tab => {
      const Icon = solidIcons[tab as keyof typeof solidIcons] ?? icons[tab];
      const selected = tab === active;
      const label = tabLabel(tab);
      return <Pressable key={tab} accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{ selected }}
        aria-selected={selected} onPress={() => select(tab)}
        style={[center, { flexDirection: 'row', gap: 8, width: selected ? selectedWidth : slot, height: 56 }]}>
        <Icon size={22} color={selected ? labelledTabColors.ink : labelledTabColors.inactive} />
        {selected ? <Text style={{ fontSize: 14, fontWeight: '500', color: labelledTabColors.ink }}>{label}</Text> : null}
      </Pressable>;
    })}
  </View>;
}

export function Copy({children,muted=false,heading=false}:{children:ReactNode;muted?:boolean;heading?:boolean}) {
  const c=useTheme();
  return <Text accessibilityRole={heading?'header':undefined} style={[type.mono,heading?c.heading:{...type.text,fontSize:c.bodySize,lineHeight:Math.round(c.bodySize*1.5)},{color:muted?c.muted:c.ink}]}>{children}</Text>;
}
export function ListPage({children,refresh,refreshing=false}:{children:ReactNode;refresh?:()=>void;refreshing?:boolean}) {
  const c=useTheme();
  return <Refreshing.Provider value={refreshing}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{paddingHorizontal:space.lg,paddingTop:space.md,paddingBottom:20,gap:10}}
    refreshControl={refresh?<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={c.ink}/>:undefined}>{children}</ScrollView></Refreshing.Provider>;
}
export function Skeleton() {
  const c=useTheme();
  const opacity = useShimmer();
  const bar = c.dark ? c.tile : c.line; // a very light neutral so the shimmer reads on white
  return <Animated.View accessible accessibilityLabel="Loading" style={{ gap: 12, opacity }}>
    {[96, 56, 56].map((height, i) => <Card key={i} style={{ minHeight: height, justifyContent: 'center' }}>
      <View style={{ height: 12, width: i ? '56%' : '36%', borderRadius: 8, backgroundColor: bar }} />
      <View style={{ height: i ? 8 : 16, width: i ? '32%' : '68%', borderRadius: 8, backgroundColor: bar }} />
    </Card>)}
  </Animated.View>;
}
type DetailSheetProps = { children: ReactNode; close: () => void; locked?: boolean; visible?: boolean; onDismiss?: () => void; sheetKey?: string };
function SheetBody({children,close,locked,visible=true,onDismiss,sheetKey}:DetailSheetProps) {
  const dismiss=useCloseSheet(close);
  return <Modal transparent visible={visible} onDismiss={onDismiss} animationType="none" onRequestClose={()=>{if(visible&&!locked)dismiss()}}>
    <View style={{flex:1,paddingTop:64,backgroundColor:'#0008'}}><Sheet key={sheetKey} dismiss={locked?undefined:close}>{children}</Sheet></View>
  </Modal>;
}
export function DetailSheet(props:DetailSheetProps) {
  return <SheetNavigation enabled={false}><SheetBody {...props}/></SheetNavigation>;
}

export function ConfirmDialog({ visible, title, detail, confirmLabel, dismissLabel, onConfirm, onDismiss, loading, disabled, error }: {
  visible: boolean; title: string; detail: string; confirmLabel: string; dismissLabel: string;
  onConfirm: () => void; onDismiss: () => void; loading: boolean; disabled?: boolean; error: string;
}) {
  const c = useTheme();
  const reduced = useReducedMotion();
  const titleRef = useRef<ComponentRef<typeof View>>(null);
  const opacity = useRef(new Animated.Value(0)).current;
  const [mounted, setMounted] = useState(false);
  if (visible && !mounted) setMounted(true);
  if (!visible && mounted && reduced !== false) setMounted(false);
  useLayoutEffect(() => {
    if (!mounted) return;
    if (reduced === false) {
      animate(opacity, visible ? 1 : 0, visible ? 200 : 160, () => { if (!visible) setMounted(false); });
    } else {
      opacity.setValue(visible ? 1 : 0);
    }
    return () => opacity.stopAnimation();
  }, [mounted, opacity, reduced, visible]);

  function focusTitle() {
    requestAnimationFrame(() => {
      if (!titleRef.current) return;
      if (Platform.OS === 'web') titleRef.current.focus();
      else AccessibilityInfo.sendAccessibilityEvent(titleRef.current, 'focus');
    });
  }

  if (!mounted) return null;
  const dismiss = () => { if (visible && !loading) onDismiss(); };
  return <Modal transparent animationType="none" onRequestClose={dismiss} onShow={focusTitle}>
    <Animated.View style={[center, { flex: 1, padding: 24, backgroundColor: '#0008', opacity }]}>
      <NativePressable accessible={false} focusable={false} tabIndex={-1} onPress={dismiss} style={StyleSheetFill} />
      <Card style={{ width: '100%', maxWidth: 400, padding: 24, gap: 16 }}>
        <View ref={titleRef} accessible accessibilityRole="alert" accessibilityLabel={title} tabIndex={-1}>
          <Text style={[c.heading, { color: c.ink }]}>{title}</Text>
        </View>
        <Copy muted>{detail}</Copy>
        <Notice text={error} />
        <View style={{ gap: 8 }}>
          <Action destructive label={confirmLabel} onPress={onConfirm} loading={loading} disabled={!visible || disabled} />
          <Action label={dismissLabel} onPress={dismiss} disabled={!visible || loading} />
        </View>
      </Card>
    </Animated.View>
  </Modal>;
}

const raisedThumbShadow = {} as const;

/** A row of choices on a tile-coloured track with a white raised sliding thumb. */
export function Segmented<T extends string>({ options, value, change, label }: { options: { value: T; label: string }[]; value: T; change: (value: T) => void; label: string }) {
  const c = useTheme();
  const config = useContext(BusinessStyle);
  const accent = config ? (c.dark && config.accent === '#111214' ? c.flat ? labelledTabColors.fill : c.cta : config.accent) : c.cta;
  const activeInk = inkOn(accent);
  const reduced = useReducedMotion();
  const [width, setWidth] = useState(0);
  const index = Math.max(0, options.findIndex(o => o.value === value));
  const position = useRef(new Animated.Value(index)).current;
  useEffect(() => {
    if (reduced === false) animate(position, index, 200); else position.setValue(index);
    return () => position.stopAnimation();
  }, [index, position, reduced]);
  const gap = space.xs;
  const pillWidth = Math.max(0, (width - gap * (options.length - 1)) / Math.max(1, options.length));
  return <View accessibilityRole="radiogroup" accessibilityLabel={label} onLayout={e => setWidth(e.nativeEvent.layout.width)}
    style={[row, { gap, alignItems: 'stretch' }]}>
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, row, { gap, alignItems: 'stretch' }]}>
      {options.map(o => <View key={o.value} style={[uiStyles.segment, { backgroundColor: c.paper, borderColor: c.line }]} />)}
    </View>
    {pillWidth > 0 ? <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { right: undefined, width: pillWidth, borderRadius: 999,
      backgroundColor: accent, transform: [{ translateX: Animated.multiply(position, pillWidth + gap) }] }]} /> : null}
    {options.map(o => {
      const active = o.value === value;
      return <NativePressable key={o.value} accessibilityRole="radio" accessibilityState={{ checked: active }} aria-checked={active}
        onPress={() => change(o.value)} style={[uiStyles.segment, { backgroundColor: active && !pillWidth ? accent : 'transparent' }]}>
        <Text style={[type.label, { textAlign: 'center', color: active ? activeInk : c.ink, fontWeight: active ? '600' : '500' }]}>{o.label}</Text>
      </NativePressable>;
    })}
  </View>;
}

const uiStyles = StyleSheet.create({
  outlinedButton: { width: 52, height: 52, borderRadius: 26, borderWidth: 1, borderColor: '#5c5c5c' },
  statCard: {
    minHeight: 96,
    padding: space.md,
    gap: space.xs,
    justifyContent: 'space-between',
  },
  statFigure: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    columnGap: space.xs,
  },
  statValue: {
    flexShrink: 1,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  tabBar: {
    alignSelf: 'center',
    flexDirection: 'row',
    padding: space.xs,
    marginVertical: space.sm,
    backgroundColor: '#080808',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#080808',
    ...shadow,
  },
  tabCircles: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingHorizontal: space.xs,
  },
  tabCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#252525',
  },
  activeTabCircle: {
    position: 'absolute',
    top: space.xs,
    left: space.xs + (tabSlot - 52) / 2,
    width: 52,
    height: 52,
    borderRadius: 26,
  },
  tabButton: { ...center, width: tabSlot, height: 52 },
  segment: {
    ...center,
    flex: 1,
    minHeight: 44,
    paddingHorizontal: space.xs,
    paddingVertical: space.xs,
    borderRadius: 999,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  periodPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: space.sm,
    gap: space.xs,
    borderRadius: 999,
    borderCurve: 'continuous',
    borderWidth: 1,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 36,
    paddingHorizontal: 14,
    gap: 6,
    borderRadius: 999,
    borderCurve: 'continuous',
  },
  dateHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: space.md,
    alignItems: 'center',
    paddingHorizontal: space.xs,
  },
  dateCol: {
    flex: 1,
    gap: 2,
  },
  totalCol: {
    alignItems: 'flex-end',
    gap: 2,
  },
  valuePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    paddingHorizontal: space.sm,
    paddingVertical: space.xs,
    borderRadius: 12,
    borderCurve: 'continuous',
  },
  ledgerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: 56,
    padding: space.sm,
    borderWidth: 1,
    borderRadius: 16,
    borderCurve: 'continuous',
  },
  flatRow: { borderWidth: 0, borderRadius: 0, paddingHorizontal: 0 },
  ledgerBox: { flexDirection: 'column', alignItems: 'stretch', gap: 0, padding: 0 },
  ledgerFooter: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'flex-end', gap: space.sm, paddingHorizontal: space.sm, paddingBottom: space.sm },
  ledgerIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ledgerBody: {
    flex: 1,
    gap: 2,
  },
  ledgerRight: {
    alignItems: 'flex-end',
    gap: space.xs,
    maxWidth: '53%',
  },
  ledgerChip: {
    paddingHorizontal: space.sm,
    paddingVertical: 2,
    borderRadius: 999,
    borderCurve: 'continuous',
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: 52,
    paddingVertical: space.sm,
  },
  settingIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingBody: {
    flex: 1,
    gap: 2,
  },
  switchTrack: {
    width: 48,
    height: 28,
    borderRadius: 14,
    padding: 2,
    justifyContent: 'center',
    overflow: 'hidden',
  },
  switchThumb: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
});

const hit4 = { top: 4, bottom: 4, left: 4, right: 4 } as const;
const hitSwitch = { top: 8, bottom: 8, left: 4, right: 4 } as const;

export type HeroFigureProps = {
  value: ReactNode;
  decimals?: string;
  unit?: string;
  hidden?: boolean;
  size?: number;
  accessibilityLabel?: string;
  style?: StyleProp<TextStyle>;
};

/** Big tabular figure: integer in ink, decimals or unit in subtle; optional hidden masks as '••••'. */
export function HeroFigure({ value, decimals, unit, hidden = false, size: fontSize = 34, accessibilityLabel, style }: HeroFigureProps) {
  const c = useTheme();
  const baseStyle: TextStyle = {
    fontSize,
    lineHeight: Math.round(fontSize * 1.18),
    fontWeight: '700',
    letterSpacing: -0.8,
    color: c.ink,
  };
  if (hidden) {
    return (
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        accessibilityLabel={accessibilityLabel ?? 'Hidden amount'}
        style={[type.mono, baseStyle, style]}
      >
        ••••
      </Text>
    );
  }
  let head: ReactNode = value;
  let frac = decimals;
  let tail = '';
  if (!frac && typeof value === 'string') {
    const match = /^(.*?)(\.\d{1,2})([^0-9.]*)$/.exec(value);
    if (match) {
      head = match[1];
      frac = match[2];
      tail = match[3] ?? '';
    }
  }
  const unitSize = Math.max(14, Math.round(fontSize * 0.5));
  return (
    <Text
      numberOfLines={1}
      adjustsFontSizeToFit
      accessibilityLabel={accessibilityLabel}
      style={[type.mono, baseStyle, style]}
    >
      {head}
      {frac ? <Text style={[type.mono, { fontSize, fontWeight: '600', letterSpacing: -0.6, color: c.subtle }]}>{frac}</Text> : null}
      {tail ? tail : null}
      {unit ? <Text style={{ fontSize: unitSize, fontWeight: '500', letterSpacing: 0, color: c.subtle }}>{' ' + unit}</Text> : null}
    </Text>
  );
}

export type PeriodPillProps = {
  label: string;
  onPress: () => void;
  accessibilityLabel?: string;
  disabled?: boolean;
  selected?: boolean;
};

/** Current period with a chevron for controls that cycle through periods. */
export function PeriodPill({ label, onPress, accessibilityLabel, disabled = false, selected = true }: PeriodPillProps) {
  const c = useTheme();
  const config = useContext(BusinessStyle);
  const fill = selected ? (config ? (c.dark && config.accent === '#111214' ? c.cta : config.accent) : c.cta) : c.paper;
  const ink = selected ? inkOn(fill) : c.ink;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        uiStyles.periodPill,
        { backgroundColor: fill, borderColor: selected ? fill : c.line, opacity: disabled ? 0.5 : pressed ? 0.8 : 1 },
      ]}
    >
      <Text style={[type.label, { color: ink }]}>{label}</Text>
      <ChevronDown size={14} color={ink} strokeWidth={2} />
    </Pressable>
  );
}

export function SectionLink({ label, onPress }: { label: string; onPress: () => void }) {
  const c = useTheme();
  const config = useContext(BusinessStyle);
  const accent = config ? c.dark ? config.tint : config.accent : c.ink;
  return <Pressable accessibilityRole="button" onPress={onPress} style={[center, { minHeight: 44, paddingHorizontal: space.xs }]}>
    <Text style={[type.label, { color: accent, fontWeight: '600' }]}>{label}</Text>
  </Pressable>;
}

export type FilterChipProps = {
  label: string;
  /** Secondary text shown after the label with a gap, e.g. a price. */
  detail?: string;
  selected?: boolean;
  onPress?: () => void;
  onClear?: () => void;
  dismissible?: boolean;
  dropdown?: boolean;
  accessibilityLabel?: string;
};

/** Filter pill: selected becomes charcoal (cta/ctaInk) with an optional trailing ×. */
export function FilterChip({ label, detail, selected = false, onPress, onClear, dismissible = false, dropdown = false, accessibilityLabel, minHeight }: FilterChipProps & { minHeight?: number }) {
  const c = useTheme();
  const showClear = selected && (dismissible || !!onClear);
  const handlePress = onPress ?? onClear;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? (detail ? label + ', ' + detail : label)}
      aria-selected={selected}
      accessibilityState={{ selected }}
      hitSlop={hit4}
      onPress={handlePress}
      style={({ pressed }) => [
        uiStyles.filterChip,
        c.flat && { paddingHorizontal: 16 },
        minHeight ? { minHeight } : undefined,
        selected
          ? { backgroundColor: c.flat && c.dark ? labelledTabColors.fill : c.cta }
          : { backgroundColor: c.paper, borderWidth: c.flat ? 0 : 1, borderColor: c.line },
        { opacity: pressed ? 0.85 : 1 },
      ]}
    >
      <Text numberOfLines={1} style={{ fontSize: 13, lineHeight: 16, fontWeight: selected ? '600' : '500', color: selected ? c.ctaInk : c.ink }}>
        {label}
      </Text>
      {detail ? <Text numberOfLines={1} style={{ fontSize: 13, lineHeight: 16, fontWeight: '500', color: selected ? c.ctaInk : c.muted }}>{detail}</Text> : null}
      {showClear ? <X size={14} color={c.ctaInk} strokeWidth={2.2} /> : dropdown && !selected ? <ChevronDown size={14} color={c.muted} strokeWidth={2} /> : null}
    </Pressable>
  );
}

export type DateGroupCardProps = {
  date: string;
  total?: ReactNode;
  dateLabel?: string;
  totalLabel?: string;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/** A Date / Total header above individually surfaced rows. */
export function DateGroupCard({ date, total, dateLabel = 'Date', totalLabel = 'Total', children, style }: DateGroupCardProps) {
  const c = useTheme();
  const hasTotal = total !== undefined && total !== null && total !== '';
  return (
    <View style={[{ gap: space.sm }, style]}>
      <View style={uiStyles.dateHeader}>
        <View style={uiStyles.dateCol}>
          <Text style={{ fontSize: 12, lineHeight: 16, fontWeight: '500', color: c.muted }}>{dateLabel}</Text>
          <Text accessibilityRole="header" style={{ fontSize: 16, lineHeight: 22, fontWeight: '700', color: c.ink }}>{date}</Text>
        </View>
        {hasTotal ? (
          <View style={uiStyles.totalCol}>
            <Text style={{ fontSize: 12, lineHeight: 16, fontWeight: '500', color: c.muted }}>{totalLabel}</Text>
            <ValuePill><Text style={[type.mono, { fontSize: 14, fontWeight: '700', color: c.ink }]}>{total}</Text></ValuePill>
          </View>
        ) : null}
      </View>
      {children}
    </View>
  );
}

function ValuePill({ children }: { children: ReactNode }) {
  const c = useTheme();
  return <View style={[uiStyles.valuePill, c.flat ? { paddingHorizontal: 0 } : { backgroundColor: c.tile }]}>{children}</View>;
}

export type LedgerRowProps = {
  icon?: LucideIcon | ReactNode;
  iconBg?: string;
  iconColor?: string;
  title: string;
  meta?: string;
  amount?: ReactNode;
  amountTone?: 'default' | 'positive' | 'negative';
  amountColor?: string;
  trend?: Trend;
  chip?: ReactNode;
  chipBg?: string;
  chipColor?: string;
  onPress?: () => void;
  accessibilityLabel?: string;
  /** Buttons for this row, shown inside the same box under it. */
  footer?: ReactNode;
};

/** Transaction or activity row: 40x40 tile icon, title + muted meta, right tabular amount + optional chip. */
export const LedgerRow = memo(function LedgerRow({
  icon,
  iconBg,
  iconColor,
  title,
  meta,
  amount,
  amountTone = 'default',
  amountColor,
  trend,
  chip,
  chipBg,
  chipColor,
  onPress,
  accessibilityLabel,
  footer,
}: LedgerRowProps) {
  const c = useTheme();
  const box = [uiStyles.ledgerRow, { backgroundColor: c.paper, borderColor: c.line }, !c.dark && shadow];
  // With a footer the border moves to the outer box, so the row and its buttons share it without nesting buttons.
  const surface = footer ? [uiStyles.ledgerRow, { borderWidth: 0 }] : box;
  const withFooter = (node: ReactElement) => footer ? (
    <View style={[box, uiStyles.ledgerBox]}>
      {node}
      <View style={uiStyles.ledgerFooter}>{footer}</View>
    </View>
  ) : node;
  const resolvedAmountColor = amountColor ?? (amountTone === 'positive' ? c.success : amountTone === 'negative' ? c.danger : c.ink);
  const iconNode = icon ? (isLucideIcon(icon) ? createElement(icon, { size: 18, color: iconColor ?? c.ink, strokeWidth: 1.9 }) : icon) : null;
  const content = (
    <>
      {iconNode ? (
        <View style={[uiStyles.ledgerIcon, { backgroundColor: iconBg ?? c.tile }]}>
          {iconNode}
        </View>
      ) : null}
      <View style={uiStyles.ledgerBody}>
        <Text style={[type.label, { fontWeight: '700', color: c.ink }]}>{title}</Text>
        {meta ? <Text numberOfLines={1} style={{ fontSize: 13, lineHeight: 18, color: c.muted }}>{meta}</Text> : null}
      </View>
      {amount !== undefined || chip !== undefined ? (
        <View style={uiStyles.ledgerRight}>
          {amount !== undefined && amount !== null ? (
            <ValuePill>
              <Text style={[type.label, type.mono, { flexShrink: 1, fontWeight: '600', color: resolvedAmountColor }]}>{amount}</Text>
              {trend ? <TrendArrow trend={trend} /> : null}
            </ValuePill>
          ) : null}
          {chip !== undefined && chip !== null && chip !== '' ? (
            typeof chip === 'string' || typeof chip === 'number' ? (
              <View style={[uiStyles.ledgerChip, { backgroundColor: chipBg ?? c.tile }]}>
                <Text numberOfLines={1} style={[type.mono, { fontSize: 11, lineHeight: 14, fontWeight: '600', color: chipColor ?? c.muted }]}>
                  {chip}
                </Text>
              </View>
            ) : chip
          ) : null}
        </View>
      ) : null}
    </>
  );
  if (!onPress) return withFooter(<View style={surface}>{content}</View>);
  const a11y = accessibilityLabel ?? [
    title,
    meta,
    typeof amount === 'string' || typeof amount === 'number' ? String(amount) : undefined,
    typeof chip === 'string' || typeof chip === 'number' ? String(chip) : undefined,
  ].filter(Boolean).join(', ');
  return withFooter(
    <Pressable accessibilityRole="button" accessibilityLabel={a11y} onPress={onPress} style={surface}>
      {content}
    </Pressable>
  );
});

export type InfoRowProps = {
  icon?: LucideIcon | ReactNode;
  label: string;
  value: ReactNode;
  subtitle?: string;
  onPress?: () => void;
  trailing?: ReactNode;
  accessibilityLabel?: string;
};

/** Personal or account detail row with a leading icon and a trailing value. */
export function InfoRow({ icon, label, subtitle, value, onPress, trailing, accessibilityLabel }: InfoRowProps) {
  const c = useTheme();
  const surface = [uiStyles.ledgerRow, { backgroundColor: c.paper, borderColor: c.line }, !c.dark && shadow, c.flat && uiStyles.flatRow];
  const iconNode = icon ? (isLucideIcon(icon) ? createElement(icon, { size: 18, color: c.flat ? c.ink : c.muted, strokeWidth: 1.8 }) : icon) : null;
  const body = (
    <>
      {iconNode ? <View style={[uiStyles.ledgerIcon, { backgroundColor: c.tile }]}>{iconNode}</View> : null}
      <View style={uiStyles.ledgerBody}>
        <Text style={[type.label, { fontWeight: '700', color: c.ink }]}>{label}</Text>
        {subtitle ? <Text style={[type.caption, { color: c.muted }]}>{subtitle}</Text> : null}
      </View>
      {value !== undefined && value !== null && value !== '' ? <View style={uiStyles.ledgerRight}>
        <ValuePill>{typeof value === 'string' || typeof value === 'number' ? (
          <Text style={[type.label, { flexShrink: 1, color: c.ink }]}>{value}</Text>
        ) : value}</ValuePill>
      </View> : null}
      {trailing ?? null}
    </>
  );
  if (!onPress) return <View style={surface}>{body}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? [label, subtitle, typeof value === 'string' || typeof value === 'number' ? value : undefined].filter(Boolean).join(', ')}
      onPress={onPress}
      style={surface}
    >
      {body}
    </Pressable>
  );
}

export type ToggleSwitchProps = {
  value: boolean;
  onValueChange: (next: boolean) => void;
  label?: string;
  disabled?: boolean;
  accent?: string;
};

function ToggleTrack({ value, accent, disabled }: { value: boolean; accent?: string; disabled?: boolean }) {
  const c = useTheme();
  const config = useContext(BusinessStyle);
  const progress = useTransition(value ? 1 : 0, true);
  const trackOn = accent ?? (config ? (c.dark && config.accent === '#111214' ? c.primary : config.accent) : c.primary);
  const thumbColor = value && c.dark && !isDark(trackOn) ? c.ctaInk : '#ffffff';
  const trackOff = c.subtle + '59';
  return (
    <View style={[uiStyles.switchTrack, { backgroundColor: trackOff, opacity: disabled ? 0.5 : 1 }]}>
      <Animated.View pointerEvents="none" style={[StyleSheetFill, { backgroundColor: trackOn, opacity: progress }]} />
      <Animated.View
        pointerEvents="none"
        style={[
          uiStyles.switchThumb,
          { backgroundColor: thumbColor, transform: [{ translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [0, 20] }) }] },
          !c.dark && raisedThumbShadow,
        ]}
      />
    </View>
  );
}

/** Accessible switch with animated thumb and business accent when on. */
export function ToggleSwitch({ value, onValueChange, label, disabled = false, accent }: ToggleSwitchProps) {
  return (
    <NativePressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value, disabled }}
      aria-checked={value}
      disabled={disabled}
      hitSlop={hitSwitch}
      onPress={() => onValueChange(!value)}
    >
      <ToggleTrack value={value} accent={accent} disabled={disabled} />
    </NativePressable>
  );
}

export type SettingRowProps = {
  icon?: LucideIcon | ReactNode;
  iconBg?: string;
  iconColor?: string;
  title: string;
  subtitle?: string;
  detail?: string;
  onPress?: () => void;
  value?: boolean;
  onValueChange?: (next: boolean) => void;
  accent?: string;
  chevron?: boolean;
  trailing?: ReactNode;
  destructive?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
};

/** Settings list row: 36x36 tile icon, title/subtitle, and a chevron or ToggleSwitch on the right. */
export function SettingRow({
  icon,
  iconBg,
  iconColor,
  title,
  subtitle,
  detail,
  onPress,
  value,
  onValueChange,
  accent,
  chevron,
  trailing,
  destructive = false,
  disabled = false,
  accessibilityLabel,
}: SettingRowProps) {
  const c = useTheme();
  const isSwitch = value !== undefined && onValueChange !== undefined;
  const showChevron = !isSwitch && trailing === undefined && (chevron ?? !!onPress);
  const fg = destructive ? c.danger : c.ink;
  const iconNode = icon ? (isLucideIcon(icon) ? createElement(icon, { size: 18, color: iconColor ?? fg, strokeWidth: 1.8 }) : icon) : null;
  const content = (
    <>
      {iconNode ? (
        <View style={[uiStyles.settingIcon, { backgroundColor: iconBg ?? c.tile }]}>
          {iconNode}
        </View>
      ) : null}
      <View style={uiStyles.settingBody}>
        <Text numberOfLines={1} style={{ fontSize: 15, lineHeight: 20, fontWeight: '500', color: fg }}>{title}</Text>
        {subtitle ? <Text numberOfLines={2} style={{ fontSize: 13, lineHeight: 18, color: c.muted }}>{subtitle}</Text> : null}
      </View>
      {isSwitch ? (
        <View pointerEvents="none">
          <ToggleTrack value={value} accent={accent} disabled={disabled} />
        </View>
      ) : trailing !== undefined ? trailing : (
        <>
          {detail ? <Text numberOfLines={1} style={{ fontSize: 13, lineHeight: 18, color: c.muted }}>{detail}</Text> : null}
          {showChevron ? <ChevronRight size={18} color={c.muted} /> : null}
        </>
      )}
    </>
  );
  if (isSwitch) {
    return (
      <Pressable
        accessibilityRole="switch"
        accessibilityLabel={accessibilityLabel ?? (subtitle ? `${title}, ${subtitle}` : title)}
        accessibilityState={{ checked: value, disabled }}
        aria-checked={value}
        disabled={disabled}
        onPress={() => onValueChange(!value)}
        style={[uiStyles.settingRow, disabled && { opacity: 0.5 }]}
      >
        {content}
      </Pressable>
    );
  }
  if (!onPress) return <View style={uiStyles.settingRow}>{content}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? [title, subtitle, detail].filter(Boolean).join(', ')}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[uiStyles.settingRow, disabled && { opacity: 0.5 }]}
    >
      {content}
    </Pressable>
  );
}
