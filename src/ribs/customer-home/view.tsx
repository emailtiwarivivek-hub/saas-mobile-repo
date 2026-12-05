import { createElement, isValidElement, useState, type ReactNode } from 'react';
import { Animated, Image, View, Text } from 'react-native';
import Svg, { Path, Circle } from 'react-native-svg';
import { Activity, BedDouble, CalendarClock, ChevronRight, ConciergeBell, Pill, Receipt, ReceiptText, Star, Wallet } from 'lucide-react-native';
import { Card, Copy, DetailSheet, ListPage, Pressable } from '../../ui';
import { inkOn, shadow, type, useTheme } from '../../theme';
import type { Portal } from './interactor';
import { sceneFor } from '../../scenes';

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
  const band = config.focal === 'band';
  const ring = useTransition(progress ?? 0, false, 0);
  return (
    <Entrance><Card band={band} style={band ? undefined : { padding: 24 }}>
      <BannerBody title={title} value={value} detail={detail} art={config.art} accent={config.accent} band={band}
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
          style={[type.title, type.mono, c.display, { color: c.ink }]}>{value}</Text>
      </View>
      <Svg width={64} height={64} viewBox="0 0 48 48">
        {ring && <>
          <Circle cx={24} cy={24} r={22} stroke={c.line} strokeWidth={3} fill="none" />
          <AnimatedCircle cx={24} cy={24} r={22} stroke={accent} strokeWidth={3} fill="none" strokeLinecap="round"
            strokeDasharray={138.23} strokeDashoffset={ring.interpolate({ inputRange: [0, 1], outputRange: [138.23, 0] })}
            rotation="-90" origin="24,24" />
        </>}
        <Path d={art} fill="none" stroke={mark} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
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
      const chip = <View style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: c.tile }}>
        {createElement(icon, { size: 18, color: c.ink, strokeWidth: 1.75 })}</View>;
      return <View key={item.label} style={{ flexBasis: wide ? '100%' : '45%', flexGrow: 1 }}>
        <Pressable accessibilityRole="button" onPress={item.open ?? (() => select(item.label))}
          accessibilityLabel={item.label + ', ' + (item.a11yValue ?? item.value) + (item.unit ? ' ' + item.unit : '')}
          style={{ minHeight: wide ? 72 : 112, padding: 14, gap: wide ? 12 : 10, ...shadow, backgroundColor: c.paper, borderWidth: c.dark ? 1 : 0, borderColor: c.line,
            borderRadius: Math.max(0, c.cardRadius - 4), flexDirection: wide ? 'row' : 'column', alignItems: wide ? 'center' : 'stretch',
            justifyContent: 'space-between' }}>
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

/** A friendly invitation card: a short question, one white pill button and the business's art. */
export function Hero({ rib, title, detail, action, onPress }: { rib: Portal; title: string; detail?: string; action: string; onPress: () => void }) {
  const c = useTheme();
  const config = rib.config;
  return <Entrance><View style={[shadow, { borderRadius: c.cardRadius, overflow: 'hidden', backgroundColor: c.paper, borderWidth: c.dark ? 1 : 0, borderColor: c.line }]}>
    <View style={{ width: '100%', aspectRatio: 3.6 }}>
      <Image accessible={false} source={sceneFor(config.layout)} resizeMode="cover"
        style={{ width: '100%', height: '100%', opacity: c.dark && config.layout !== 'gym' ? 0.8 : 1 }} />
    </View>
    <View style={{ padding: 14, gap: 10 }}>
      <View style={{ gap: 4 }}>
        <Text accessibilityRole="header" style={{ fontSize: 19, lineHeight: 24, fontWeight: '700', letterSpacing: -0.2, color: c.ink }}>{title}</Text>
        {detail && <Text style={[type.label, { fontWeight: '400', color: c.muted }]}>{detail}</Text>}
      </View>
      <Pressable accessibilityRole="button" onPress={onPress} style={{ alignSelf: 'flex-start', minHeight: 44, paddingHorizontal: 18, borderRadius: 22,
        justifyContent: 'center', backgroundColor: config.accent }}>
        <Text style={[type.label, { fontWeight: '600', color: inkOn(config.accent) }]}>{action}</Text>
      </Pressable>
    </View>
  </View></Entrance>;
}
