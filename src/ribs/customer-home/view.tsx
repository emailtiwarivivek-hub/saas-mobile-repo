import { createElement, isValidElement, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { Activity, Star } from 'lucide-react-native';
import { SolidBed, SolidCalendar, SolidFood, SolidPill, SolidReceipt, SolidWallet } from '../../solid-icons';
import { Card, Copy, DetailSheet, ListPage, StatCard, type Trend } from '../../ui';
import { space, useTheme } from '../../theme';
import { pastels } from '../../verticals';
import { Entrance, RefreshRow } from '../../motion';
import type { ParcelIcon } from './home/parcels';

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

export type Figure = {
  label: string;
  value: ReactNode;
  a11yValue?: string;
  unit?: string;
  caption?: string;
  change?: string;
  trend?: Trend;
  icon?: ParcelIcon | ReactNode;
  detail?: ReactNode;
  open?: () => void;
};
const icons: Record<string, ParcelIcon> = {
  Wallet: SolidWallet, Points: Star, 'Orders this month': SolidReceipt, Stay: SolidBed, 'Bill so far': SolidReceipt, 'Room orders': SolidFood,
  Membership: SolidCalendar, Dues: SolidWallet, 'Last 30 days': Activity, 'Fees due': SolidWallet, 'Doses today': SolidPill, 'Bill due': SolidReceipt,
  'Days admitted': SolidBed,
};
function isFigureIcon(icon: ParcelIcon | ReactNode): icon is ParcelIcon {
  return typeof icon === 'function' || (typeof icon === 'object' && icon !== null && !isValidElement(icon) && 'render' in icon);
}
export function Figures({ items }: { items: (Figure | false | undefined | null)[] }) {
  const c = useTheme();
  const [selected, select] = useState('');
  const figures = items.filter((item): item is Figure => !!item);
  const current = figures.find(item => item.label === selected);
  if (!figures.length) return null;
  const tone = pastels[c.dark ? 'dark' : 'light'];
  return <Entrance><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
    {figures.map((item, i) => {
      const resolvedIcon = item.icon ?? icons[item.label] ?? SolidReceipt;
      const iconBg = tone.fill[i % 6];
      const iconFg = tone.ink[i % 6];
      const chip = <View style={{ width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: iconBg }}>
        {isFigureIcon(resolvedIcon) ? createElement(resolvedIcon, { size: 15, color: iconFg }) : resolvedIcon}
      </View>;
      const onPress = item.open ?? (item.detail ? () => select(item.label) : undefined);
      const a11y = [item.label, item.a11yValue ?? (typeof item.value === 'string' || typeof item.value === 'number' ? item.value : ''),
        item.unit, item.change, item.caption].filter(part => part !== '' && part !== undefined).join(', ');
      return <View key={item.label} style={figureColumn}>
        <StatCard label={item.label} value={item.value} unit={item.unit} caption={item.caption} icon={chip}
          change={item.change} trend={item.trend} onPress={onPress} accessibilityLabel={a11y} />
      </View>;
    })}
    {figures.length % 2 === 1 ? <View style={figureColumn} /> : null}
  </View>{current ? <DetailSheet close={() => select('')}><ListPage>
    <Copy heading>{current.label}</Copy>{current.detail ?? (current.caption ? <Copy muted>{current.caption}</Copy> : null)}
  </ListPage></DetailSheet> : null}</Entrance>;
}

const figureColumn = { flexBasis: '45%', flexGrow: 1 } as const;
