import { createElement, useEffect, useRef, useState } from 'react';
import { Check, ChevronsRight, MessageSquareText, X } from 'lucide-react-native';
import Svg, { Path } from 'react-native-svg';
import { Animated, Image, View, Text } from 'react-native';
import { Action, EmptyState, Pressable, Card, ConfirmDialog, Copy, DetailSheet, ListPage, Notice } from '../../ui';
import { Entrance, RefreshRow, useTransition } from '../../motion';
import { type, useTheme } from '../../theme';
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
const stageLabels = { placed: 'Received', preparing: 'Preparing', ready: 'Ready', delivered: 'Done' };

function TrackingBar({ status, accent }: { status: keyof typeof stageLabels; accent: string }) {
  const c = useTheme();
  const current = stages.indexOf(status);
  const progress = useTransition(current);
  return <View accessible accessibilityLiveRegion="polite" accessibilityLabel={stageLabels[status] + ', step ' + (current + 1) + ' of 4'}
    style={{ flexDirection: 'row', gap: 6 }}>
    {stages.map((stage, i) => <View key={stage} style={{ flex: 1, gap: 4 }}>
      <View style={{ height: 6, borderRadius: 3, backgroundColor: c.line }}>
        <Animated.View style={{ flex: 1, borderRadius: 3, backgroundColor: accent,
          opacity: progress.interpolate({ inputRange: [i - 1, i], outputRange: [0, 1], extrapolate: 'clamp' }) }} />
      </View>
      <Text style={[type.label, { textAlign: 'center', fontSize: 12, color: i === current ? c.ink : c.muted,
        fontWeight: i === current ? '600' : '400' }]}>{stageLabels[stage]}</Text>
    </View>)}
  </View>;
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
function Round({ color, icon }: { color: string; icon: typeof Check }) {
  return <View style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: color + '22' }}>
    {createElement(icon, { size: 20, color, strokeWidth: 2.5 })}</View>;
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
  summary = false,
  onPress,
}: {
  rib: Portal;
  order: OrderSummary;
  summary?: boolean;
  onPress?: () => void;
}) {
  const c = useTheme();
  const open = openOrder(order);
  const cancelled = order.status === 'cancelled';
  const accent = c.dark ? rib.config.tint : rib.config.accent;
  const ink = statusInk(order.status, c, accent);
  const when = rib.timestamp(order.created_at);
  if (!open) {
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
          <Round color={ink} icon={ChevronsRight} />
        </View>
        {open && <View style={row} accessible accessibilityLabel={'Order progress: ' + label(order.status)}>
          {stages.map((stage, index) => <View key={stage} style={{ flex: 1, gap: 4 }}>
            <View style={{ height: 4, borderRadius: 2, backgroundColor: index <= currentStage ? accent : c.line }} />
            <Text style={[type.label, { fontSize: 12, color: stage === order.status ? c.ink : c.muted }]}>{label(stage)}</Text>
          </View>)}
        </View>}
      </Card>
    </View>
  );
  return <Entrance><RefreshRow revision={order}>
    <Pressable accessibilityRole="button" accessibilityLabel={'View order ' + order.number + ', ' + headlines[order.status] + ', ' + when + ', ' + rib.money(order.total)} onPress={onPress}>
      {header}
    </Pressable>
  </RefreshRow></Entrance>;
}

function DetailTicket({ rib, order, token }: { rib: Portal; order: OrderSummary; token?: string }) {
  const c = useTheme();
  const [error, setError] = useState('');
  const accent = c.dark ? rib.config.tint : rib.config.accent;
  const cancelled = order.status === 'cancelled';
  const mutedText = [type.text, { color: c.muted }];
  const itemSummary = (item: OrderSummary['items'][number]) =>
    [`${item.qty} × ${item.name}`, item.options].filter(Boolean).join(' · ');
  const subtotal = order.items.reduce((n, item) => n + item.line_total, 0);
  const charges = Math.round((order.total - subtotal) * 100) / 100;
  return <Entrance><RefreshRow revision={order}><View style={{ gap: 24 }}>
    <View style={{ gap: 4 }}>
      <Text style={[type.label, { color: c.muted }]}>{[rib.profile.business, order.outlet].filter(Boolean).join(' · ')}</Text>
      <Text accessibilityRole="header" style={{ fontSize: 34, lineHeight: 40, fontWeight: '700', letterSpacing: -0.8, color: c.ink }}>Order #{order.number}</Text>
      <Text style={mutedText}>{rib.money(order.total)} · {rib.timestamp(order.created_at)}</Text>
      {order.items.map((item, i) => <Text key={i} style={mutedText}>{itemSummary(item)}</Text>)}
    </View>
    {!!order.note && <View style={[row, { alignItems: 'flex-start', padding: 12, backgroundColor: c.tile, borderRadius: 12 }]}>
      <MessageSquareText size={18} color={c.muted} />
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={[type.label, { color: c.muted }]}>Note for the kitchen</Text>
        <Text style={[type.text, { color: c.ink }]}>{order.note}</Text>
      </View>
    </View>}
    <View style={{ gap: 8 }}>
      {order.status === 'cancelled' ? <>
        <Text accessibilityLiveRegion="polite" style={[type.text, { fontWeight: '600', color: statusInk(order.status, c, accent) }]}>Order cancelled</Text>
        {!!order.cancel_reason && <Text style={mutedText}>{order.cancel_reason}</Text>}
      </> : <TrackingBar status={order.status} accent={accent} />}
      {openOrder(order) && <Text style={[type.label, { textAlign: 'center', fontWeight: '400', color: c.muted }]}>{"We'll update this as your order moves along."}</Text>}
    </View>
    <View style={{ gap: 8 }}>
      <Text style={[c.heading, { color: c.ink }]}>Items</Text>
      {order.items.map((item, i) => <View key={i} style={row}>
        <Text style={[type.label, { flex: 1, color: c.ink }]}>
          {[itemSummary(item), item.free_qty > 0 && `${item.free_qty} free`].filter(Boolean).join(' · ')}
        </Text>
        <Text style={[type.label, type.mono, { color: c.ink }]}>{rib.money(item.line_total)}</Text>
      </View>)}
    </View>
    <View style={{ gap: 4 }}>
      <Text style={[c.heading, { color: c.ink, marginBottom: 8 }]}>Payment</Text>
      <Line name="Items" value={rib.money(subtotal)} />
      {charges !== 0 && <Line name={charges > 0 ? 'Taxes and charges' : 'Discount'} value={(charges < 0 ? '−' : '') + rib.money(Math.abs(charges))}
        color={charges < 0 ? accent : undefined} />}
      <Line strong name="Total" value={rib.money(order.total)} color={cancelled ? c.muted : c.success} />
    </View>
    {!!token && <View>
      <Action compact muted label="Follow order" onPress={() => void openWebPage('f/' + encodeURIComponent(token)).catch(() => setError('Could not open order tracking.'))} />
      <Notice text={error} />
    </View>}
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
    {confirmed && order.status === 'placed' ? <View style={row}>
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
            <DetailTicket rib={rib} order={order} token={tokens[order.number]} />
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
