import { useState } from 'react';
import { View } from 'react-native';
import type { StaffMe, StaffOrder, StockLine } from '../../lib/staff';
import { Entrance } from '../../motion';
import { Text } from '../../text';
import { space, type, useTheme } from '../../theme';
import { Card, Chip, EmptyState, SearchField } from '../../ui';
import { money, when } from './view';

const amount = (value: number, unit: string) => `${Number(value.toFixed(3))} ${unit}`.trim();

export function StockTab({ lines }: { lines: StockLine[] }) {
  const c = useTheme();
  const low = lines.filter(line => line.low);
  const [all, setAll] = useState(!low.length);
  const [search, setSearch] = useState('');
  const term = search.trim().toLowerCase();
  // A search looks through everything, whichever list is open.
  const shown = term ? lines.filter(line => line.name.toLowerCase().includes(term)) : all ? lines : low;
  return <>
    <SearchField label="Search stock" value={search} change={setSearch} />
    {term ? null : <View style={{ flexDirection: 'row', gap: space.sm }}>
      <Chip label={'Running low (' + low.length + ')'} selected={!all} onPress={() => setAll(false)} />
      <Chip label={'All (' + lines.length + ')'} selected={all} onPress={() => setAll(true)} />
    </View>}
    {shown.length ? <Entrance><Card style={{ gap: 0, paddingVertical: space.sm }}>
      {shown.map((line, i) => <View key={line.id} accessible accessibilityLabel={[line.name, line.place, amount(line.amount, line.unit) + ' left', line.low ? 'running low' : ''].filter(Boolean).join(', ')}
        style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md, borderTopWidth: i ? 1 : 0, borderTopColor: c.line }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[type.text, { color: c.ink, fontWeight: '600' }]}>{line.name}</Text>
          {line.place ? <Text style={[type.label, { color: c.muted }]}>{line.place}</Text> : null}
        </View>
        <View style={{ alignItems: 'flex-end', gap: 2 }}>
          <Text style={[type.text, type.mono, { color: line.low ? c.danger : c.ink, fontWeight: '600' }]}>{amount(line.amount, line.unit)}</Text>
          {line.minimum > 0 ? <Text style={[type.caption, type.mono, { color: c.muted }]}>minimum {amount(line.minimum, line.unit)}</Text> : null}
        </View>
      </View>)}
    </Card></Entrance> : <EmptyState text={term ? 'Nothing in stock matches that.' : all ? 'No stock has been added yet.' : 'Nothing is running low.'} />}
  </>;
}

const steps: Record<string, string> = { placed: 'New', preparing: 'Preparing', ready: 'Ready' };
export function OrdersTab({ me, orders }: { me: StaffMe; orders: StaffOrder[] }) {
  const c = useTheme();
  const [step, setStep] = useState<string | null>(null);
  const shown = step ? orders.filter(order => order.status === step) : orders;
  return <>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
      <Chip label={'All (' + orders.length + ')'} selected={!step} onPress={() => setStep(null)} />
      {Object.entries(steps).map(([status, label]) => <Chip key={status} selected={step === status} onPress={() => setStep(status)}
        label={label + ' (' + orders.filter(order => order.status === status).length + ')'} />)}
    </View>
    {shown.length ? shown.map(order => <Entrance key={order.id}><Card>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.md }}>
        <Text style={[type.text, type.mono, { color: c.ink, fontWeight: '700' }]}>#{order.number}</Text>
        <Text style={[type.label, { color: order.status === 'ready' ? c.success : c.ink, fontWeight: '600' }]}>{steps[order.status] ?? order.status}</Text>
      </View>
      <Text style={[type.text, { color: c.ink }]}>{order.items.map(item => item.qty + ' × ' + item.name).join(', ')}</Text>
      <Text style={[type.label, type.mono, { color: c.muted }]}>
        {[when(me, order.created_at), order.outlet, order.location ?? order.person ?? order.customer_name, money(me, order.total)].filter(Boolean).join(' · ')}</Text>
    </Card></Entrance>) : <EmptyState text="No open orders here." />}
  </>;
}
