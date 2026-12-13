import { createElement, isValidElement, useContext, useId, useLayoutEffect, useState, useEffect, useRef, type ComponentRef, type ReactNode } from 'react';
import { AccessibilityInfo, ActivityIndicator, Animated, Easing, Modal, Platform, ScrollView, RefreshControl, useWindowDimensions, Image, Pressable as NativePressable, type PressableProps, View, type StyleProp, type ViewStyle } from 'react-native';
import { Text, TextInput, AnimatedText } from './text';
import { CalendarDays, Check, Minus, Plus, Utensils, Wallet, House, ReceiptText, Search, Trash2, UserRound, X, type LucideIcon } from 'lucide-react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { BusinessStyle, OnBand, inkOn, shadow, size, space, type, useTheme } from './theme';
import { Entrance, Refreshing, useBump, useTransition, usePressScale, useShimmer, Sheet, SheetNavigation, animate, useReducedMotion, useCloseSheet } from './motion';
import { tabLabel, type Tab, type VerticalConfig } from './verticals';

const row = { flexDirection: 'row', alignItems: 'center', gap: space.sm } as const;
const center = { alignItems: 'center', justifyContent: 'center' } as const;
const circle = { ...center, width: 48, height: 48, borderRadius: 24 } as const;

export function Pressable({ onPressIn, onPressOut, ...props }: PressableProps) {
  const { scale, press } = usePressScale();
  return <Animated.View style={{ transform: [{ scale }] }}><NativePressable pressRetentionOffset={48} {...props}
    onPressIn={event => { press(true); onPressIn?.(event); }}
    onPressOut={event => { press(false); onPressOut?.(event); }}
  /></Animated.View>;
}

export function VerticalMark({ config, large = false }: { config: VerticalConfig; large?: boolean }) {
  const c = useTheme();
  const size = large ? 64 : 44;
  return <View style={[center, { width: size, height: size, borderRadius: size / 2,
    backgroundColor: c.dark ? config.accent : config.tint }]}>
    <Svg accessible={false} width={large ? 44 : 32} height={large ? 44 : 32} viewBox="0 0 44 42">
      <Path d={config.art} fill="none" stroke={c.dark ? config.tint : config.accent}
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
  return <View style={row}><View style={[center, { width: 44, height: 44, borderRadius: 22, backgroundColor: '#fff' }]}>
    <Image accessible={false} source={require('../assets/razorbill.png')} style={{ width: size.mark, height: size.mark }} /></View>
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
  // White tiles on the grey page with a soft shadow; the focal card is the business's gradient.
  const card = <View style={[{
    backgroundColor: focal ? config.band : c.paper, borderRadius: c.cardRadius + (focal ? 4 : 0), overflow: focal ? 'hidden' : 'visible',
    padding: focal ? 18 : 16, gap: space.sm }, c.dark ? { borderWidth: focal ? 0 : 1, borderColor: c.line } : !focal && { ...shadow, ...c.edge }, style]}>
    {focal && <Glow config={config} />}{children}</View>;
  return band ? <OnBand.Provider value>{card}</OnBand.Provider> : card;
}

export function StatCard({ label, value }: { label: string; value: ReactNode }) {
  const c = useTheme();
  return (
    <Card>
      <Text style={[type.label, { color: c.muted }]}>{label}</Text>
      <Text style={[type.title, c.display, type.mono, { color: c.ink, fontWeight: '700' }]}>{value}</Text>
    </Card>
  );
}

export function Action({ label, onPress, disabled = false, primary = false, compact = false, loading = false, muted = false, destructive = false }: {
  label: string; onPress: () => void; disabled?: boolean; primary?: boolean; compact?: boolean; loading?: boolean; muted?: boolean; destructive?: boolean;
}) {
  const c = useTheme();
  const fill = destructive ? (c.dark ? '#ef4444' : '#dc2626') : primary ? (c.onBand ? c.ink : c.primary) : undefined;
  const ink = destructive ? '#fff' : fill ? inkOn(fill) : muted ? c.muted : c.ink;
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled, busy: loading }} disabled={disabled || loading} onPress={onPress}
    style={({ pressed }) => ({ ...center, minHeight: compact ? 44 : size.control, paddingHorizontal: compact ? space.md : space.lg,
      borderRadius: Math.min(c.buttonRadius, 24),
      backgroundColor: fill ?? 'transparent', borderWidth: fill ? 0 : 1, borderColor: c.line, opacity: disabled && !loading ? 0.5 : pressed ? 0.85 : 1 })}>
    <View style={row}>{loading && <ActivityIndicator size="small" color={ink} />}
      <Text style={[type.label, { color: ink }]}>{label}</Text></View>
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

export function BadgeIconButton({ icon: Icon, badge = false, onPress, accessibilityLabel }: {
  icon: LucideIcon; badge?: boolean; onPress: () => void; accessibilityLabel: string;
}) {
  const c = useTheme();
  const config = useContext(BusinessStyle);
  const accent = config ? (c.dark ? config.tint : config.accent) : c.primary;
  return <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} hitSlop={4} onPress={onPress}
    style={[center, { width: 38, height: 38, borderRadius: 19, backgroundColor: c.paper, borderWidth: 1, borderColor: c.line }]}>
    <Icon size={18} color={c.ink} strokeWidth={2} />
    {badge ? <View pointerEvents="none" accessible={false}
      style={{ position: 'absolute', top: 7, right: 5, width: 8, height: 8, borderRadius: 4, backgroundColor: accent }} /> : null}
  </Pressable>;
}

export function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress?: () => void }) {
  const c = useTheme();
  return <Pressable accessibilityRole={onPress ? 'button' : 'text'} aria-selected={selected} accessibilityState={{ selected }} onPress={onPress}
    style={[center, { minHeight: 40, paddingHorizontal: 16, borderRadius: 999, backgroundColor: selected ? c.primary : c.paper }, !selected && c.edge]}>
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

const icons = { Home: House, Order: Utensils, Orders: ReceiptText, Classes: CalendarDays, Timetable: CalendarDays, Fees: Wallet, Profile: UserRound };
export function PillTabBar({ tabs, active, select }: { tabs: Tab[]; active: Tab; select: (tab: Tab) => void }) {
  const c = useTheme();
  const config = useContext(BusinessStyle);
  const accent = config ? (c.dark ? config.tint : config.accent) : c.primary;
  const pill = config ? (c.dark ? config.tint + '33' : config.accent + '1a') : c.tile;
  const pillEdge = config ? null : c.edge;
  const width = Math.min(86, (useWindowDimensions().width - 24) / tabs.length);
  const reduced = useReducedMotion();
  const index = tabs.indexOf(active);
  const position = useRef(new Animated.Value(index)).current;
  useEffect(() => {
    if (reduced === false) animate(position, index, 160); else position.setValue(index);
    return () => position.stopAnimation();
  }, [index, position, reduced]);
  return <View accessibilityRole="tablist" style={[row, shadow, { alignSelf: 'center', backgroundColor: c.paper, gap: 0, padding: 4, borderRadius: 32, marginVertical: 8, borderWidth: 1, borderColor: c.line }]}>
    <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 4, top: 4, bottom: 4, width, borderRadius: 24, backgroundColor: pill, ...pillEdge, transform: [{ translateX: Animated.multiply(position, width) }] }}/>
    {tabs.map((tab, i) => {
      const Icon = icons[tab];
      const selected = tab === active;
      const color = selected ? accent : c.muted;
      const emphasis = position.interpolate({ inputRange: [i - 1, i, i + 1], outputRange: [0, 1, 0], extrapolate: 'clamp' });
      return <Pressable key={tab} accessibilityRole="tab" aria-selected={selected} accessibilityState={{ selected }} accessibilityLabel={tabLabel(tab)} onPress={() => select(tab)}
        style={[center, { minHeight: 48, width }]}>
        <Animated.View style={{ transform: [{ translateY: Animated.multiply(emphasis, -2) }] }}><Icon size={20} color={color}/></Animated.View>
        <AnimatedText style={{ fontSize: 12, color, fontWeight: selected ? '600' : '500', opacity: emphasis.interpolate({ inputRange: [0,1], outputRange: [0.72,1] }) }}>{tabLabel(tab)}</AnimatedText>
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
function SheetBody({children,close,locked}:{children:ReactNode;close:()=>void;locked?:boolean}) {
  const dismiss=useCloseSheet(close);
  return <Modal transparent visible animationType="none" onRequestClose={()=>{if(!locked)dismiss()}}>
    <View style={{flex:1,paddingTop:64,backgroundColor:'#0008'}}><Sheet dismiss={locked?undefined:close}>{children}</Sheet></View>
  </Modal>;
}
export function DetailSheet(props:{children:ReactNode;close:()=>void;locked?:boolean}) {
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

/** A row of choices with a sliding selected pill. */
export function Segmented<T extends string>({ options, value, change, label }: { options: { value: T; label: string }[]; value: T; change: (value: T) => void; label: string }) {
  const c = useTheme();
  const reduced = useReducedMotion();
  const [width, setWidth] = useState(0);
  const index = Math.max(0, options.findIndex(o => o.value === value));
  const position = useRef(new Animated.Value(index)).current;
  useEffect(() => {
    if (reduced === false) animate(position, index, 200); else position.setValue(index);
    return () => position.stopAnimation();
  }, [index, position, reduced]);
  const step = width / options.length;
  return <View accessibilityRole="radiogroup" accessibilityLabel={label} onLayout={e => setWidth(e.nativeEvent.layout.width - 8)}
    style={[row, { gap: 0, padding: 4, borderRadius: 999, backgroundColor: c.tile }, c.edge]}>
    {width > 0 && <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 4, top: 4, bottom: 4, width: step, borderRadius: 999,
      backgroundColor: c.primary, transform: [{ translateX: Animated.multiply(position, step) }] }]} />}
    {options.map(o => <NativePressable key={o.value} accessibilityRole="radio" accessibilityState={{ checked: o.value === value }} aria-checked={o.value === value}
      onPress={() => change(o.value)} style={[center, { flex: 1, minHeight: 40 }]}>
      <Text style={[type.label, { color: o.value === value ? inkOn(c.primary) : c.muted }]}>{o.label}</Text>
    </NativePressable>)}
  </View>;
}
