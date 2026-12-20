import { createElement, isValidElement, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { Activity, Star } from 'lucide-react-native';
import { SolidBed, SolidCalendar, SolidFood, SolidPill, SolidReceipt, SolidWallet } from '../../solid-icons';
import { Card, Copy, DetailSheet, ListPage, StatCard, type Trend } from '../../ui';
import { space, useTheme } from '../../theme';
import { Entrance, RefreshRow } from '../../motion';
import type { ParcelIcon } from './home/parcels';

export function Section({ title, rows, revisions }: { title: ReactNode; revisions?: readonly unknown[]; rows: ReactNode[] | undefined }) {
  const c = useTheme();
  if (!rows?.length) return null;
  return (
    <Entrance><View style={{ gap: space.sm }}>
      <View style={{ paddingHorizontal: 2 }}><Copy heading>{title}</Copy></View>
      <Card style={{ gap: 0, paddingVertical: space.xs }}>
        {rows.map((child, i) => (
          <Entrance key={isValidElement(child) ? child.key ?? i : i}><RefreshRow revision={revisions?.[i]}>
            <View style={{ paddingVertical: 10, gap: 4, borderTopWidth: i ? 1 : 0, borderTopColor: c.line }}>
              {child}
            </View>
          </RefreshRow></Entrance>
        ))}
      </Card>
    </View></Entrance>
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
  return <Entrance><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
    {figures.map(item => {
      const resolvedIcon = item.icon ?? icons[item.label] ?? SolidReceipt;
      const chip = <View style={{ width: 28, height: 28, borderRadius: 8, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center', backgroundColor: c.chip }}>
        {isFigureIcon(resolvedIcon) ? createElement(resolvedIcon, { size: 15, color: c.chipInk }) : resolvedIcon}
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
