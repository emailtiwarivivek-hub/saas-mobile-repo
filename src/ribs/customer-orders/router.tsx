import { createElement, useEffect, useRef, useState } from 'react';
import { Check, ChevronsRight, X } from 'lucide-react-native';
import Svg, { Path } from 'react-native-svg';
import { Animated, Image, Platform, ScrollView, View, Text } from 'react-native';
import { Action, EmptyState, Pressable, Card, ConfirmDialog, Copy, DetailSheet, ListPage, Notice } from '../../ui';
import { Entrance, RefreshRow, useBump } from '../../motion';
import { inkOn, type, useTheme } from '../../theme';
import type { OrderSummary } from '../../lib/portal';
import { ApiError, message } from '../../lib/api';
import { openWebPage } from '../../lib/web';
import { sceneFor } from '../../scenes';
import { openOrder, type Portal } from '../customer-home/interactor';

const row = { flexDirection: 'row', alignItems: 'center', gap: 8 } as const;
const stages = ['placed', 'preparing', 'ready', 'delivered'] as const;
const descriptions = {
  placed: 'Your order has been placed',
  preparing: 'The kitchen is preparing it',
  ready: 'Ready to collect',
  delivered: 'Delivered',
  cancelled: 'This order was cancelled',
};
const label = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const headlines = { placed: 'Order placed', preparing: 'Being prepared', ready: 'Ready to collect', delivered: 'Delivered', cancelled: 'Order cancelled' };
/** Vertical progress: done steps filled, the current one in the business colour, the rest hollow. */
function Timeline({ status, accent }: { status: OrderSummary['status']; accent: string }) {
  const c = useTheme();
  const current = stages.indexOf(status as typeof stages[number]);
  const scale = useBump(current);
  return (
    <View accessible accessibilityLiveRegion={Platform.OS === 'web' ? 'polite' : undefined}
      accessibilityLabel={label(status) + ', step ' + (current + 1) + ' of 4'}>
      {stages.map((stage, i) => {
        const done = i < current, now = i === current, last = i === stages.length - 1;
        const fill = now ? accent : done ? c.ink : 'transparent';
        return <View key={stage} style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ alignItems: 'center', width: 24 }}>
            <Animated.View style={{ width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: fill,
              borderWidth: done || now ? 0 : 1.5, borderColor: c.line, transform: [{ scale: now ? scale : 1 }] }}>
              {(done || now) && <Check size={14} color={inkOn(fill)} strokeWidth={3} />}
            </Animated.View>
            {!last && <View style={{ flex: 1, width: 2, minHeight: 16, marginVertical: 2, borderRadius: 1, backgroundColor: done ? c.ink : c.line }} />}
          </View>
          <View style={{ flex: 1, paddingBottom: last ? 0 : 14, gap: 2 }}>
            <Text style={[type.label, { color: done || now ? c.ink : c.muted, fontWeight: now ? '600' : '500' }]}>{label(stage)}</Text>
            {now && <Text style={[type.label, { fontWeight: '400', color: c.muted }]}>{descriptions[stage]}</Text>}
          </View>
        </View>;
      })}
    </View>
  );
}
/** The business's square badge: its art on its band colour. */
function Badge({ rib, size = 48 }: { rib: Portal; size?: number }) {
  return <View style={{ width: size, height: size, borderRadius: size / 4, alignItems: 'center', justifyContent: 'center', backgroundColor: rib.config.band }}>
    <Svg accessible={false} width={size * 0.62} height={size * 0.6} viewBox="0 0 44 42">
      <Path d={rib.config.art} fill="none" stroke={rib.config.bandInk} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  </View>;
}
const statusInk = (status: OrderSummary['status'], c: ReturnType<typeof useTheme>, accent: string) =>
  status === 'delivered' ? c.success : status === 'cancelled' ? (c.dark ? '#ff6b9a' : '#d6336c') : accent;
/** A round tinted button or mark, like the status icons in the list. */
function Round({ color, icon, label, onPress }: { color: string; icon: typeof Check; label?: string; onPress?: () => void }) {
  const mark = <View style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: color + '22' }}>
    {createElement(icon, { size: 20, color, strokeWidth: 2.5 })}</View>;
  return onPress ? <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={{ padding: 2 }}>{mark}</Pressable> : mark;
}
function Line({ name, value, strong, color }: { name: string; value: string; strong?: boolean; color?: string }) {
  const c = useTheme();
  return <View style={[row, { justifyContent: 'space-between', minHeight: 38, borderTopWidth: 1, borderColor: c.line }]}>
    <Text style={[type.text, { color: color ?? c.ink, fontWeight: strong ? '700' : '400', fontSize: strong ? 18 : 15 }]}>{name}</Text>
    <Text style={[type.text, type.mono, { color: color ?? c.ink, fontWeight: strong ? '700' : '500', fontSize: strong ? 18 : 15 }]}>{value}</Text>
  </View>;
}
export function Ticket({
  rib,
  order,
  token,
  summary = false,
  detailed = false,
  onPress,
}: {
  rib: Portal;
  order: OrderSummary;
  token?: string;
  summary?: boolean;
  detailed?: boolean;
  onPress?: () => void;
}) {
  const c = useTheme(),
    [error, setError] = useState('');
  const open = openOrder(order);
  const cancelled = order.status === 'cancelled';
  const accent = c.dark ? rib.config.tint : rib.config.accent;
  const ink = statusInk(order.status, c, accent);
  const follow = token ? () => void openWebPage('f/' + encodeURIComponent(token)).catch(() => setError('Could not open order tracking.')) : undefined;
  const when = rib.timestamp(order.created_at);
  if (!open && !detailed) {
    const card = <View style={{ paddingVertical: 12, gap: 12, borderBottomWidth: 1, borderColor: c.line }}>
      <View style={[row, { gap: 12 }]}>
        <Badge rib={rib} size={40} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[type.text, type.mono, { fontWeight: '700', color: cancelled ? c.muted : c.ink }]}>#{order.number}</Text>
          <Text style={[type.label, { fontWeight: '400', color: c.muted }]}>{when}</Text>
        </View>
        <Text style={[type.label, type.mono, { fontWeight: '400', color: cancelled ? c.muted : c.ink, alignSelf: 'flex-start' }]}>{rib.money(order.total)}</Text>
      </View>
      <View style={[row, { justifyContent: 'space-between' }]}>
        <Text style={[type.text, { color: ink, fontWeight: '500' }]}>{headlines[order.status]}</Text>
        <Round color={ink} icon={cancelled ? X : Check} />
      </View>
    </View>;
    return <Entrance><RefreshRow revision={order}>{onPress
      ? <Pressable accessibilityRole="button" accessibilityLabel={'View order ' + order.number + ', ' + headlines[order.status] + ', ' + rib.money(order.total)} onPress={onPress}>{card}</Pressable>
      : card}</RefreshRow></Entrance>;
  }
  const currentStage = stages.findIndex(stage => stage === order.status);
  const header = (
    <View>
      <View style={{ width: '100%', aspectRatio: 3.6, borderRadius: c.cardRadius, overflow: 'hidden' }}>
        <Image accessible={false} source={sceneFor(rib.config.layout)} resizeMode="cover"
          style={{ width: '100%', height: '100%', opacity: c.dark && rib.config.layout !== 'gym' ? 0.8 : 1 }} />
      </View>
      <Card style={{ marginTop: -28, marginHorizontal: 12, padding: 14, gap: 0 }}>
        <View style={[row, { gap: 16, paddingBottom: 16 }]}>
          <Badge rib={rib} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[type.heading, type.mono, { fontSize: 18, lineHeight: 24, color: c.ink }]}>#{order.number}</Text>
            <Text style={[type.text, { color: c.muted }]}>{when}</Text>
          </View>
          {summary && <Text style={[type.text, type.mono, { color: cancelled ? c.muted : c.ink, textAlign: 'right' }]}>{rib.money(order.total)}</Text>}
        </View>
        <View style={[row, { justifyContent: 'space-between', minHeight: 52, borderTopWidth: 1, borderColor: c.line }]}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text accessibilityLiveRegion="polite" style={[type.text, { color: ink, fontWeight: '600' }]}>{headlines[order.status]}</Text>
            {open && <Text style={[type.label, { fontWeight: '400', color: c.muted }]}>{descriptions[order.status]}</Text>}
          </View>
          {summary ? <Round color={ink} icon={ChevronsRight} /> :
            follow && <Round color={ink} icon={ChevronsRight} label="Follow order" onPress={follow} />}
        </View>
        {open && !detailed && <View style={row} accessible accessibilityLabel={'Order progress: ' + label(order.status)}>
          {stages.map((stage, index) => <View key={stage} style={{ flex: 1, gap: 4 }}>
            <View style={{ height: 4, borderRadius: 2, backgroundColor: index <= currentStage ? accent : c.line }} />
            <Text style={[type.label, { fontSize: 12, color: stage === order.status ? c.ink : c.muted }]}>{label(stage)}</Text>
          </View>)}
        </View>}
        <Notice text={error} />
      </Card>
    </View>
  );
  if (summary) return <Entrance><RefreshRow revision={order}>
    <Pressable accessibilityRole="button" accessibilityLabel={'View order ' + order.number + ', ' + headlines[order.status] + ', ' + when + ', ' + rib.money(order.total)} onPress={onPress}>
      {header}
    </Pressable>
  </RefreshRow></Entrance>;
  const count = order.items.reduce((n, item) => n + item.qty, 0);
  const subtotal = order.items.reduce((n, item) => n + item.line_total, 0);
  const charges = Math.round((order.total - subtotal) * 100) / 100;
  return <Entrance><RefreshRow revision={order}><View style={{ gap: 14 }}>
    {header}
    <View style={{ gap: 12 }}>
      <View style={[row, { justifyContent: 'space-between' }]}>
        <Text style={[c.heading, { color: c.ink }]}>Items</Text>
        <Text style={[type.label, { color: accent }]}>{count} {count === 1 ? 'item' : 'items'}</Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
        {order.items.map((item, i) => <View key={i} style={{ width: 72, gap: 6 }}>
          <View style={{ width: 72, height: 72, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: c.dark ? c.tile : rib.config.tint }}>
            <Text style={{ fontSize: 30, fontWeight: '700', color: accent }}>{item.name.charAt(0).toUpperCase()}</Text>
            <View style={{ position: 'absolute', top: 6, right: 6, minWidth: 24, height: 24, borderRadius: 12, paddingHorizontal: 6,
              alignItems: 'center', justifyContent: 'center', backgroundColor: rib.config.band }}>
              <Text style={{ fontSize: 12, fontWeight: '700', color: rib.config.bandInk }}>×{item.qty}</Text>
            </View>
          </View>
          <Text numberOfLines={2} style={[type.label, { fontWeight: '400', color: c.ink }]}>{item.name}</Text>
        </View>)}
      </ScrollView>
      {order.items.map((item, i) => <View key={i} style={row}>
        <Text style={[type.label, { flex: 1, color: c.ink }]}>
          {[`${item.qty} × ${item.name}`, item.options, item.free_qty > 0 && `${item.free_qty} free`].filter(Boolean).join(' · ')}
        </Text>
        <Text style={[type.label, type.mono, { color: c.ink }]}>{rib.money(item.line_total)}</Text>
      </View>)}
    </View>
    {detailed && <View style={{ gap: 4 }}>
      <Text style={[c.heading, { color: c.ink, marginBottom: 8 }]}>Payment</Text>
      <Line name="Items" value={rib.money(subtotal)} />
      {charges !== 0 && <Line name={charges > 0 ? 'Taxes and charges' : 'Discount'} value={(charges < 0 ? '−' : '') + rib.money(Math.abs(charges))}
        color={charges < 0 ? accent : undefined} />}
      <Line strong name="Total" value={rib.money(order.total)} color={cancelled ? c.muted : c.success} />
    </View>}
    {detailed && !cancelled && <Card style={{ gap: 12 }}>
      <Text style={[c.heading, { color: c.ink }]}>Progress</Text>
      <Timeline status={order.status} accent={rib.config.accent} />
    </Card>}
  </View></RefreshRow></Entrance>;
}
function CancelOrder({ rib, order, refresh }: { rib: Portal; order: OrderSummary; refresh: () => void }) {
  const c = useTheme();
  const sending = useRef(false);
  const [confirming, setConfirming] = useState(false);
  const [loading, setLoading] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState('');

  async function cancel() {
    if (sending.current) return;
    sending.current = true;
    setLoading(true);
    setError('');
    try {
      await rib.cancelOrder(order.number);
      setConfirming(false);
      setConfirmed(true);
      refresh();
    } catch (e) {
      setError(message(e));
      if (e instanceof ApiError && e.status === 409) refresh();
    } finally {
      sending.current = false;
      setLoading(false);
    }
  }

  return <>
    {confirmed ? <View style={row}>
      <Check size={16} color={c.success} />
      <Text accessibilityLiveRegion="polite" style={[type.label, { color: c.success }]}>Order cancelled</Text>
    </View> : order.status === 'placed' && <Action muted label="Cancel order" onPress={() => { setError(''); setConfirming(true); }} />}
    <ConfirmDialog visible={confirming} title={`Cancel order #${order.number}?`}
      detail="You won't be charged. This can't be undone." confirmLabel="Yes, cancel order" dismissLabel="Keep order"
      onConfirm={cancel} onDismiss={() => { if (!sending.current) setConfirming(false); }}
      loading={loading} disabled={order.status !== 'placed'} error={error} />
  </>;
}

export function CustomerOrdersRouter({
  rib,
  orders,
  tokens,
  refresh,
  refreshing,
  error,
  orderFood,
  initialOrder,
  consumeInitialOrder,
}: {
  rib: Portal;
  orders: OrderSummary[];
  tokens: Record<number, string>;
  refresh: () => void;
  refreshing: boolean;
  error: string;
  orderFood: () => void;
  initialOrder: number | null;
  consumeInitialOrder: () => void;
}) {
  const [selected, select] = useState(initialOrder);
  useEffect(() => {
    if (initialOrder !== null) consumeInitialOrder();
  }, [initialOrder, consumeInitialOrder]);
  const order = orders.find((o) => o.number === selected);
  return (
    <>
      {orders.length ? (
        <>
          {orders.filter(openOrder).map(o => <Ticket key={o.number} rib={rib} summary order={o} onPress={() => select(o.number)} />)}
          {orders.some(o => !openOrder(o)) && <Copy heading>Earlier</Copy>}
          {orders.some(o => !openOrder(o)) && <Card style={{ paddingVertical: 0, gap: 0 }}>
            {orders.filter(o => !openOrder(o)).map(o => <Ticket key={o.number} rib={rib} order={o} onPress={() => select(o.number)} />)}
          </Card>}
        </>
      ) : (
        <EmptyState text="Your orders will appear here." action={<Action compact label="Browse menu" onPress={orderFood} />} />
      )}
      {order && (
        <DetailSheet close={() => select(null)}>
          <ListPage refresh={refresh} refreshing={refreshing}>
            <Ticket detailed rib={rib} order={order} token={tokens[order.number]} />
            {!!error && (
              <>
                <Notice text={error} />
                <Action label="Retry" onPress={refresh} />
              </>
            )}
            <CancelOrder key={order.number} rib={rib} order={order} refresh={refresh} />
          </ListPage>
        </DetailSheet>
      )}
    </>
  );
}
