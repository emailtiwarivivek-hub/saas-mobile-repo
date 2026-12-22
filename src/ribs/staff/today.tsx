import { useState } from 'react';
import { View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { message } from '../../lib/api';
import { seesInbox, tabFor, type Approval, type Briefing, type Inbox, type InboxItem, type StaffMe, type StaffOrder, type StockLine } from '../../lib/staff';
import { Entrance } from '../../motion';
import { SolidBed, SolidBox, SolidCalendar, SolidDumbbell, SolidPill, SolidReceipt, SolidTruck, SolidUser, SolidWallet } from '../../solid-icons';
import { Text } from '../../text';
import { space, type, useTheme } from '../../theme';
import { Action, Card, ConfirmDialog, Copy, Dot, EmptyState, Pressable } from '../../ui';
import type { StaffTab } from '../../verticals';
import { Figures, type Figure } from '../customer-home/view';
import { money } from './view';

function figures(me: StaffMe, b: Briefing): Figure[] {
  const last = 'last ' + b.weekday;
  const list: (Figure | false)[] = [
    b.revenue_today !== undefined && { label: 'Sales today', icon: SolidWallet, value: money(me, b.revenue_today), caption: money(me, b.revenue_last_week ?? 0) + ' by now ' + last },
    b.orders_today !== undefined && { label: 'Orders today', icon: SolidReceipt, value: b.orders_today, caption: (b.orders_last_week ?? 0) + ' by now ' + last },
    b.pharmacy_sales_today !== undefined && { label: 'Pharmacy sales', icon: SolidPill, value: money(me, b.pharmacy_sales_today), caption: (b.pharmacy_bills_today ?? 0) + ' bills today' },
    b.total_beds !== undefined && { label: me.tenant.vertical === 'hospital' ? 'Beds in use' : 'Rooms in use', icon: SolidBed, value: b.active_stays ?? 0, caption: 'of ' + b.total_beds },
    b.checkins_today !== undefined && { label: 'Check-ins today', icon: SolidDumbbell, value: b.checkins_today, caption: (b.checkins_last_week ?? 0) + ' by now ' + last },
    b.active_memberships !== undefined && { label: 'Active members', icon: SolidUser, value: b.active_memberships },
    b.attendance_total !== undefined && { label: 'Present today', icon: SolidCalendar, value: b.attendance_present ?? 0, caption: (b.attendance_marked ?? 0) + ' marked of ' + b.attendance_total },
    b.shipments_out !== undefined && { label: 'Out for delivery', icon: SolidTruck, value: b.shipments_out },
    b.shipments_delivered_today !== undefined && { label: 'Delivered today', icon: SolidBox, value: b.shipments_delivered_today },
  ];
  return list.filter((item): item is Figure => !!item);
}

function AttentionRow({ item, first, onPress }: { item: InboxItem; first: boolean; onPress?: () => void }) {
  const c = useTheme();
  const urgent = item.severity === 'high';
  const row = <View style={{ flexDirection: 'row', gap: space.md, paddingVertical: space.md, borderTopWidth: first ? 0 : 1, borderTopColor: c.line }}>
    <View style={{ paddingTop: 8 }}><Dot color={urgent ? c.danger : item.severity === 'medium' ? '#ff6b3d' : c.subtle} /></View>
    <View style={{ flex: 1, gap: 2 }}>
      <Text style={[type.text, { color: c.ink, fontWeight: '600' }]}>{item.title}</Text>
      <Text style={[type.label, { color: c.muted }]}>{[item.site, item.detail].filter(Boolean).join(' · ')}</Text>
    </View>
    {onPress ? <ChevronRight size={18} color={c.muted} style={{ alignSelf: 'center' }} /> : null}
  </View>;
  const label = [urgent ? 'Urgent' : '', item.title, item.site, item.detail].filter(Boolean).join(', ');
  return onPress ? <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}>{row}</Pressable> : <View accessible accessibilityLabel={label}>{row}</View>;
}

function Approvals({ me, rows, decide }: { me: StaffMe; rows: Approval[]; decide: (id: string, approve: boolean) => Promise<unknown> }) {
  const c = useTheme();
  const [asked, ask] = useState<{ row: Approval; approve: boolean } | null>(null);
  const [visible, show] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const start = (row: Approval, approve: boolean) => { ask({ row, approve }); setError(''); show(true); };
  const confirm = async () => {
    if (!asked) return;
    setBusy(true); setError('');
    try { await decide(asked.row.id, asked.approve); show(false); } catch (e) { setError(message(e)); } finally { setBusy(false); }
  };
  // The dialog stays mounted without rows, so a refused approval can still say why.
  return <>{rows.length ? <Entrance><Card>
    <Copy heading>Waiting for your approval</Copy>
    {rows.map((row, i) => <View key={row.id} style={{ gap: space.sm, paddingVertical: space.sm, borderTopWidth: i ? 1 : 0, borderTopColor: c.line }}>
      <Text style={[type.text, { color: c.ink, fontWeight: '600' }]}>{row.summary}</Text>
      <Text style={[type.label, type.mono, { color: c.muted }]}>{[money(me, row.amount), row.requested_by_name && 'asked by ' + row.requested_by_name].filter(Boolean).join(' · ')}</Text>
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <View style={{ flex: 1 }}><Action compact primary label="Approve" accessibilityLabel={'Approve ' + row.summary} onPress={() => start(row, true)} /></View>
        <View style={{ flex: 1 }}><Action compact label="Reject" accessibilityLabel={'Reject ' + row.summary} onPress={() => start(row, false)} /></View>
      </View>
    </View>)}
  </Card></Entrance> : null}
    <ConfirmDialog visible={visible} title={asked?.approve ? 'Approve this?' : 'Reject this?'} detail={asked ? asked.row.summary + ', ' + money(me, asked.row.amount) : ''}
      confirmLabel={asked?.approve ? 'Approve' : 'Reject'} dismissLabel="Go back" destructive={asked?.approve === false} loading={busy} error={error} onConfirm={() => { void confirm(); }} onDismiss={() => show(false)} />
  </>;
}

export function TodayTab({ me, inbox, approvals, orders, stock, tabs, select, open, decide }: {
  me: StaffMe; inbox?: Inbox; approvals?: Approval[]; orders?: StaffOrder[]; stock?: StockLine[]; tabs: StaffTab[];
  select: (tab: StaffTab) => void; open: (link: string) => void; decide: (id: string, approve: boolean) => Promise<unknown>;
}) {
  const low = stock?.filter(line => line.low);
  const waiting = approvals ? <Approvals me={me} rows={approvals} decide={decide} /> : null;
  if (seesInbox(me)) return <>
    {waiting}
    {inbox ? <>
      <Figures items={figures(me, inbox.briefing)} />
      {inbox.items.length ? <Entrance><Card style={{ gap: 0 }}>
        <Copy heading>Needs attention</Copy>
        {inbox.items.map((item, i) => <AttentionRow key={item.kind + item.title + (item.site ?? '')} item={item} first={!i}
          onPress={tabFor(item.action.href, tabs) ? () => open(item.action.href) : undefined} />)}
      </Card></Entrance> : <EmptyState text="Nothing needs you right now." />}
    </> : null}
  </>;
  // Staff can't open the managers' figures, so their Today is the lists they work from.
  const own: Figure[] = [
    ...(orders ? [{ label: 'Open orders', icon: SolidReceipt, value: orders.length, open: () => select('Open orders') }] : []),
    ...(low ? [{ label: 'Running low', icon: SolidBox, value: low.length, open: () => select('Stock') }] : []),
  ];
  return <>
    {waiting}
    {own.length ? <Figures items={own} /> : approvals?.length ? null : <EmptyState text="Alerts for you will show up here and in Alerts." action={<Action compact label="Open Alerts" onPress={() => select('Alerts')} />} />}
    {low?.length ? <Entrance><Card style={{ gap: 0 }}>
      <Copy heading>Running low</Copy>
      {low.slice(0, 5).map((line, i) => <AttentionRow key={line.id} first={!i} onPress={() => select('Stock')}
        item={{ kind: 'stock', severity: line.amount <= 0 ? 'high' : 'medium', title: line.name, site: line.place, detail: `${line.amount} ${line.unit}`.trim() + ' left', action: { href: '' } }} />)}
    </Card></Entrance> : null}
  </>;
}
