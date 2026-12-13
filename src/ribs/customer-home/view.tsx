import { createElement, isValidElement, useState, type ReactNode } from 'react';
import { Animated, View } from 'react-native';
import { Text } from '../../text';
import Svg, { Path, Circle } from 'react-native-svg';
import { Activity, BedDouble, CalendarClock, ChevronRight, ConciergeBell, Pill, Receipt, ReceiptText, Star, Wallet } from 'lucide-react-native';
import { Card, Copy, DetailSheet, ListPage, Pressable } from '../../ui';
import { shadow, type, useTheme } from '../../theme';
import type { Portal } from './interactor';
import { pastels } from '../../verticals';
import { Entrance, RefreshRow, useTransition } from '../../motion';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
/** The screen's one focal block: a dark band, or for food a white card led by the accent action (DESIGN.md). */
export function Banner({
  rib,
  title,
  value,
  detail,
  children,
  progress,
}: {
  rib: Portal;
  title?: string;
  value: ReactNode;
  detail?: string;
  children?: ReactNode;
  progress?: number;
}) {
  const config = rib.config;
  const c = useTheme();
  const ring = useTransition(progress ?? 0, false, 0);
  // Every business leads with one gradient card in its own colour holding the thing that matters now.
  return (
    <Entrance><Card band>
      <BannerBody title={title} value={value} detail={detail} art={config.art} accent={c.ink} band
        ring={progress !== undefined ? ring : undefined}>{children}</BannerBody>
    </Card></Entrance>
  );
}
function BannerBody({ title, value, detail, art, accent, band, ring, children }: {
  title?: string; value: ReactNode; detail?: string; art: string; accent: string; band: boolean;
  ring?: ReturnType<typeof useTransition>; children?: ReactNode;
}) {
  const c = useTheme();
  const mark = band ? c.ink : accent;
  return <>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
      <View style={{ flex: 1, gap: 4 }}>
        {title && <Text style={[type.label, { color: c.muted }]}>{title}</Text>}
        <Text accessibilityRole="header" adjustsFontSizeToFit numberOfLines={2}
          style={[type.title, type.mono, c.display, { color: band ? c.ink : accent }]}>{value}</Text>
      </View>
      <View style={{ borderRadius: 32, backgroundColor: band ? c.tile : accent + '1f' }}><Svg width={64} height={64} viewBox="0 0 48 48">
        {ring && <>
          <Circle cx={24} cy={24} r={22} stroke={c.line} strokeWidth={3} fill="none" />
          <AnimatedCircle cx={24} cy={24} r={22} stroke={accent} strokeWidth={3} fill="none" strokeLinecap="round"
            strokeDasharray={138.23} strokeDashoffset={ring.interpolate({ inputRange: [0, 1], outputRange: [138.23, 0] })}
            rotation="-90" origin="24,24" />
        </>}
        <Path d={art} fill="none" stroke={mark} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
      </Svg></View>
    </View>
    {detail && <Text style={[type.label, { color: c.muted }]}>{detail}</Text>}
    {children}
  </>;
}
export function Section({ title, rows, revisions }: { title: ReactNode; revisions?: readonly unknown[]; rows: ReactNode[] | undefined }) {
  if (!rows?.length) return null;
  return (
    <Entrance><Card>
      <Copy heading>{title}</Copy>
      {rows.map((child, i) => (
        <Entrance key={isValidElement(child) ? child.key ?? i : i}><RefreshRow revision={revisions?.[i]}><View style={{ paddingTop: 8, gap: 4 }}>
          {child}
        </View></RefreshRow></Entrance>
      ))}
    </Card></Entrance>
  );
}

type Figure = { label: string; value: ReactNode; a11yValue?: string; unit?: string; detail?: ReactNode; open?: () => void };
const icons: Record<string, typeof Wallet> = {
  Wallet, Points: Star, 'Orders this month': ReceiptText, Stay: BedDouble, 'Bill so far': Receipt, 'Room orders': ConciergeBell,
  Membership: CalendarClock, Dues: Wallet, 'Last 30 days': Activity, 'Fees due': Wallet, 'Doses today': Pill, 'Bill due': Receipt,
  'Days admitted': BedDouble,
};
export function Figures({ items }: { items: (Figure | false | undefined | null)[] }) {
  const c = useTheme();
  const [selected, select] = useState('');
  const figures = items.filter((item): item is Figure => !!item);
  const current = figures.find(item => item.label === selected);
  if (!figures.length) return null;
  return <Entrance><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
    {figures.map((item, i) => {
      const icon = icons[item.label] ?? ReceiptText;
      const wide = i === figures.length - 1 && figures.length % 2 === 1;
      const value = <Text numberOfLines={1} adjustsFontSizeToFit style={[type.mono, { fontSize: 24, lineHeight: 30, fontWeight: '700', letterSpacing: -0.4, color: c.ink }]}>
        {item.value}{item.unit && ' '}{item.unit && <Text style={{ fontSize: 13, fontWeight: '500', letterSpacing: 0, color: c.muted }}>{item.unit}</Text>}
      </Text>;
      const name = <Text numberOfLines={1} style={{ fontSize: 13, lineHeight: 18, fontWeight: '500', color: c.muted }}>{item.label}</Text>;
      // Each tile gets its own soft colour from the shared palette.
      const tone = pastels[c.dark ? 'dark' : 'light'];
      const chip = <View style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: tone.fill[i % 6] }}>
        {createElement(icon, { size: 18, color: tone.ink[i % 6], strokeWidth: 2 })}</View>;
      return <View key={item.label} style={{ flexBasis: wide ? '100%' : '45%', flexGrow: 1 }}>
        <Pressable accessibilityRole="button" onPress={item.open ?? (() => select(item.label))}
          accessibilityLabel={item.label + ', ' + (item.a11yValue ?? item.value) + (item.unit ? ' ' + item.unit : '')}
          style={[{ minHeight: wide ? 72 : 112, padding: 16, gap: wide ? 12 : 10, backgroundColor: c.paper,
            borderRadius: c.cardRadius, flexDirection: wide ? 'row' : 'column', alignItems: wide ? 'center' : 'stretch',
            justifyContent: 'space-between' }, c.dark ? { borderWidth: 1, borderColor: c.line } : { ...shadow, ...c.edge }]}>
          {wide ? <>{chip}<View style={{ flex: 1 }}>{name}{value}</View><ChevronRight size={18} color={c.muted} /></>
            : <><View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>{chip}<ChevronRight size={16} color={c.muted} /></View>
              <View>{value}{name}</View></>}
        </Pressable>
      </View>;
    })}
  </View>{current && <DetailSheet close={() => select('')}><ListPage>
    <Copy heading>{current.label}</Copy>{current.detail}
  </ListPage></DetailSheet>}</Entrance>;
}

/** A friendly invitation card in the business's gradient: its icon, a short question and one full-width white pill. */
export function Hero({ rib, title, detail, action, onPress }: { rib: Portal; title: string; detail?: string; action: string; onPress: () => void }) {
  const config = rib.config;
  return <Entrance><Card band style={{ gap: 12 }}><HeroBody config={config} title={title} detail={detail} action={action} onPress={onPress} /></Card></Entrance>;
}
function HeroBody({ config, title, detail, action, onPress }: { config: Portal['config']; title: string; detail?: string; action: string; onPress: () => void }) {
  const c = useTheme();
  return <>
    <View style={{ width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: c.tile }}>
      <Svg width={24} height={24} viewBox="0 0 48 48"><Path d={config.art} fill="none" stroke={c.ink} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" /></Svg>
    </View>
    <View style={{ gap: 6 }}>
      <Text accessibilityRole="header" style={{ fontSize: 22, lineHeight: 28, fontWeight: '600', letterSpacing: -0.3, color: c.ink }}>{title}</Text>
      {detail && <Text style={[type.label, { fontWeight: '400', color: c.muted }]}>{detail}</Text>}
    </View>
    <Pressable accessibilityRole="button" onPress={onPress} style={{ minHeight: 48, borderRadius: 999, alignItems: 'center', justifyContent: 'center', backgroundColor: '#ffffff' }}>
      <Text style={{ fontSize: 15, fontWeight: '600', color: config.band }}>{action}</Text>
    </Pressable>
  </>;
}
