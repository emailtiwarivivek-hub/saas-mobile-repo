import { useEffect, useRef, type ReactNode } from 'react';
import { Animated, Modal, ScrollView, RefreshControl, useWindowDimensions, Image, Pressable, Text, TextInput, View, type StyleProp, type ViewStyle } from 'react-native';
import { CalendarDays, Utensils, BookOpen, Wallet, House, ReceiptText, Search, UserRound, X } from 'lucide-react-native';
import { shadow, size, space, type, useTheme } from './theme';
import { Sheet, SheetNavigation, animate, useReducedMotion, useCloseSheet } from './motion';
import type { Tab } from './verticals';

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
  return <View style={[shadow, { backgroundColor: c.paper, borderRadius: c.cardRadius, padding: space.lg, gap: space.sm, borderWidth: 1, borderColor: c.line }, style]}>{children}</View>;
}

export function StatCard({ label, value }: { label: string; value: string | number }) {
  const c = useTheme();
  return (
    <Card>
      <Text style={[type.label, { color: c.muted }]}>{label}</Text>
      <Text style={[type.title, c.display, type.mono, { color: c.ink, fontWeight: '800' }]}>{value}</Text>
    </Card>
  );
}

export function Action({ label, onPress, disabled = false, primary = false, compact = false }: {
  label: string; onPress: () => void; disabled?: boolean; primary?: boolean; compact?: boolean;
}) {
  const c = useTheme();
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => ({ ...center, minHeight: compact ? 44 : size.control, paddingHorizontal: compact ? space.md : space.lg, borderRadius: 24,
      backgroundColor: primary ? '#090909' : 'transparent', borderWidth: compact || (primary && c.dark) ? 1 : 0, borderColor: c.line, opacity: disabled || pressed ? 0.65 : 1 })}>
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
  return <Pressable accessibilityRole={onPress ? 'button' : 'text'} aria-selected={selected} accessibilityState={{ selected }} onPress={onPress}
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

const icons = { Home: House, Order: Utensils, Orders: ReceiptText, Classes: CalendarDays, Timetable: BookOpen, Fees: Wallet, Profile: UserRound };
export function PillTabBar({ tabs, active, select }: { tabs: Tab[]; active: Tab; select: (tab: Tab) => void }) {
  const width = Math.min(86, (useWindowDimensions().width - 24) / tabs.length);
  const reduced = useReducedMotion();
  const index = tabs.indexOf(active);
  const position = useRef(new Animated.Value(index)).current;
  useEffect(() => {
    if (reduced === false) animate(position, index, 160); else position.setValue(index);
    return () => position.stopAnimation();
  }, [index, position, reduced]);
  return <View accessibilityRole="tablist" style={[row, shadow, { alignSelf: 'center', backgroundColor: '#0b0b0c', gap: 0, padding: 4, borderRadius: 32, marginVertical: 8 }]}>
    <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 4, top: 4, bottom: 4, width, borderRadius: 24, backgroundColor: '#373839', transform: [{ translateX: Animated.multiply(position, width) }] }}/>
    {tabs.map(tab => {
      const Icon = icons[tab];
      const selected = tab === active;
      const color = selected ? '#fff' : '#bcbdbd';
      return <Pressable key={tab} accessibilityRole="tab" aria-selected={selected} accessibilityState={{ selected }} accessibilityLabel={tab} onPress={() => select(tab)}
        style={[center, { minHeight: 48, width }]}>
        <Icon size={20} color={color}/><Text style={{ fontSize: 12, color, fontWeight: '600' }}>{tab}</Text>
      </Pressable>;
    })}
  </View>;
}

export function Copy({children,muted=false,heading=false}:{children:ReactNode;muted?:boolean;heading?:boolean}) {
  const c=useTheme();
  return <Text accessibilityRole={heading?'header':undefined} style={[heading?type.heading:type.text,heading?c.display:{fontSize:c.bodySize},{color:muted?c.muted:c.ink}]}>{children}</Text>;
}
export function ListPage({children,refresh,refreshing=false}:{children:ReactNode;refresh?:()=>void;refreshing?:boolean}) {
  const c=useTheme();
  return <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:16,gap:16,paddingBottom:32}}
    refreshControl={refresh?<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={c.ink}/>:undefined}>{children}</ScrollView>;
}
export function Skeleton() {
  const c=useTheme();
  return <View accessible accessibilityLabel="Loading" style={{gap:16}}>{[96,48,48].map((height,i)=><View key={i} style={{height,backgroundColor:c.tile,borderRadius:16}}/>)}</View>;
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
