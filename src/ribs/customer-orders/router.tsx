import { createElement, memo, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Star } from '../../icons';
import { SolidChat, SolidReceipt } from '../../solid-icons';
import { statusFill } from '../../verticals';
import { StatusPill } from '../customer-home/home/parcels';
import Svg, { Path } from 'react-native-svg';
import { Animated, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../../text';
import { Action, EmptyState, Pressable, Card, ConfirmDialog, DateGroupCard, DetailSheet, FilterChip, LedgerRow, ListPage, Notice, SearchField } from '../../ui';
import { Entrance, RefreshRow, useTransition } from '../../motion';
import { hiddenFigure, space, type, useBalanceHidden, useTheme } from '../../theme';
import type { OrderSummary } from '../../lib/portal';
import { ApiError, message } from '../../lib/api';
import { buildReceiptHtml, pdfLabel, shareReceipt, type ReceiptLine } from '../../lib/receipt';
import { openWebPage } from '../../lib/web';
import { iconFor } from '../customer-menu/router';
import { PayOrder } from '../customer-home/home/pay';
import { groupByDay, type DayGroup } from '../customer-home/home/shared';
import { openOrder, type Portal } from '../customer-home/interactor';

const monthFormat = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric', timeZone: 'UTC' });

const paymentLabels = { cash: 'Cash', card: 'Card', upi: 'UPI', wallet: 'Wallet', account: 'Account', online: 'Online' } as const;

function receiptErrorText(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}

function orderReceiptHtml(rib: Portal, order: OrderSummary) {
  const lines: ReceiptLine[] = order.items.map((item) => {
    const details = [item.options, item.free_qty > 0 ? `${item.free_qty} free` : ''].filter(Boolean).join(' · ');
    return {
      label: details ? `${item.name} (${details})` : item.name,
      qty: item.qty,
      amount: rib.money(item.line_total),
    };
  });
  const hasSubtotal = order.subtotal !== undefined;
  const subtotal = hasSubtotal ? rib.money(order.subtotal!) : undefined;
  const discount = order.discount ? '−' + rib.money(order.discount) : undefined;
  const tax =
    order.tax !== undefined && (order.tax !== 0 || hasSubtotal)
      ? rib.money(order.tax)
      : undefined;
  const paidVia = order.payment_mode ? paymentLabels[order.payment_mode] : undefined;
  const business = [rib.profile.business, order.outlet].filter(Boolean).join(' · ');
  const footer =
    [
      rib.profile.name,
      order.status === 'cancelled'
        ? order.cancel_reason
          ? 'Cancelled · ' + order.cancel_reason
          : 'Cancelled'
        : undefined,
      order.note ? 'Note: ' + order.note : undefined,
    ]
      .filter(Boolean)
      .join(' · ') || undefined;

  return buildReceiptHtml({
    business,
    title: 'Order receipt',
    number: order.number,
    date: rib.timestamp(order.created_at),
    lines,
    subtotal,
    discount,
    tax,
    total: rib.money(order.total),
    paidVia,
    footer,
  });
}

const row = { flexDirection: 'row', alignItems: 'center', gap: 8 } as const;
const stages = ['placed', 'preparing', 'ready', 'delivered'] as const;
const descriptions = {
  placed: 'Your order has been placed',
  preparing: 'The kitchen is preparing it',
  ready: 'Ready to collect',
  delivered: 'Delivered',
  cancelled: 'This order was cancelled',
};
const headlines = { placed: 'Order placed', preparing: 'Being prepared', ready: 'Ready to collect', delivered: 'Delivered', cancelled: 'Order cancelled' };
const stageLabels = { placed: 'Placed', preparing: 'Preparing', ready: 'Ready', delivered: 'Delivered' };

function TrackingBar({ status }: { status: keyof typeof stageLabels }) {
  const c = useTheme();
  const current = stages.indexOf(status);
  const progress = useTransition(current);
  return <View accessible accessibilityLiveRegion="polite" accessibilityLabel={stageLabels[status] + ', step ' + (current + 1) + ' of 4'}
    style={{ flexDirection: 'row', gap: 6 }}>
    {stages.map((stage, i) => <View key={stage} style={{ flex: 1, gap: 4 }}>
      <View style={{ height: 6, borderRadius: 3, backgroundColor: c.line }}>
        <Animated.View style={{ flex: 1, borderRadius: 3, backgroundColor: status === 'delivered' ? c.success : c.primary,
          opacity: progress.interpolate({ inputRange: [i - 1, i], outputRange: [0, 1], extrapolate: 'clamp' }) }} />
      </View>
      <Text style={[type.label, { textAlign: 'center', fontSize: 12, color: i === current ? c.ink : c.muted,
        fontWeight: i === current ? '600' : '400' }]}>{stageLabels[stage]}</Text>
    </View>)}
  </View>;
}
/** The business's square badge: its art in Blade blue on a pale tile. */
function Badge({ rib, size = 48 }: { rib: Portal; size?: number }) {
  const c = useTheme();
  return <View accessible={false} importantForAccessibility="no-hide-descendants" aria-hidden
    style={{ width: size, height: size, borderRadius: 8, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center', backgroundColor: c.tile, ...c.edge }}>
    <Svg width={size * 0.62} height={size * 0.6} viewBox="0 0 44 42">
      <Path d={rib.config.art} fill="none" stroke={c.primary} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  </View>;
}
function Line({ name, value, strong, color }: { name: string; value: string; strong?: boolean; color?: string }) {
  const c = useTheme();
  return <View style={[row, { minHeight: 38, borderTopWidth: 1, borderColor: c.line }]}>
    <Text style={[type.text, { flexShrink: 1, color: color ?? c.ink, fontWeight: strong ? '600' : '400', fontSize: strong ? 18 : 15 }]}>{name}</Text>
    <View accessible={false} style={{ flex: 1, minWidth: space.sm, borderBottomWidth: 1, borderStyle: 'dotted', borderColor: c.line, alignSelf: 'flex-end', marginBottom: 10 }} />
    <Text style={[type.text, type.mono, { color: color ?? c.ink, fontWeight: strong ? '600' : '500', fontSize: strong ? 18 : 15 }]}>{value}</Text>
  </View>;
}
function Ticket({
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
  const total = useBalanceHidden() ? hiddenFigure : rib.money(order.total);
  const open = openOrder(order);
  const cancelled = order.status === 'cancelled';
  const when = rib.timestamp(order.created_at);
  if (!open) {
    const card = <Card style={{ paddingVertical: 12, gap: 12 }}>
      <View style={[row, { gap: 12 }]}>
        <Badge rib={rib} size={40} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[type.text, type.mono, { fontWeight: '600', color: cancelled ? c.muted : c.ink }]}>#{order.number}</Text>
          <Text style={[type.label, { fontWeight: '400', color: c.muted }]}>{when}</Text>
        </View>
        <Text style={[type.label, type.mono, { fontWeight: '400', color: cancelled ? c.muted : c.ink, alignSelf: 'flex-start' }]}>{total}</Text>
      </View>
      <View style={[row, { justifyContent: 'space-between' }]}>
        <Text style={[type.text, { flex: 1, color: c.ink, fontWeight: '500' }]}>{headlines[order.status]}</Text>
        <StatusPill status={order.status} />
      </View>
    </Card>;
    return <Entrance><RefreshRow revision={order}>{onPress
      ? <Pressable accessibilityRole="button" accessibilityLabel={'View order ' + order.number + ', ' + headlines[order.status] + ', ' + total} onPress={onPress}>{card}</Pressable>
      : card}</RefreshRow></Entrance>;
  }
  const currentStage = stages.findIndex(stage => stage === order.status);
  const header = (
    <View>
      <Card style={{ padding: 16, gap: 0 }}>
        <View style={[row, { gap: 16, paddingBottom: 16 }]}>
          <Badge rib={rib} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[type.heading, type.mono, { fontSize: 18, lineHeight: 24, color: c.ink }]}>#{order.number}</Text>
            <Text style={[type.text, { color: c.muted }]}>{when}</Text>
          </View>
          {summary && <Text style={[type.text, type.mono, { color: cancelled ? c.muted : c.ink, textAlign: 'right' }]}>{total}</Text>}
        </View>
        <View style={[row, { justifyContent: 'space-between', minHeight: 52, borderTopWidth: 1, borderColor: c.line }]}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text accessibilityLiveRegion="polite" style={[type.text, { color: c.ink, fontWeight: '600' }]}>{headlines[order.status]}</Text>
            {open && <Text style={[type.label, { fontWeight: '400', color: c.muted }]}>{descriptions[order.status]}</Text>}
          </View>
          <StatusPill status={order.status} />
        </View>
        {open && <View style={row} accessible accessibilityLabel={'Order progress: ' + headlines[order.status]}>
          {stages.map((stage, index) => <View key={stage} style={{ flex: 1, gap: 4 }}>
            <View style={{ height: 4, borderRadius: 2, backgroundColor: index <= currentStage ? c.primary : c.line }} />
            <Text style={[type.label, { fontSize: 12, color: stage === order.status ? c.ink : c.muted }]}>{stageLabels[stage]}</Text>
          </View>)}
        </View>}
      </Card>
    </View>
  );
  return <Entrance><RefreshRow revision={order}>
    <Pressable accessibilityRole="button" accessibilityLabel={'View order ' + order.number + ', ' + headlines[order.status] + ', ' + when + ', ' + total} onPress={onPress}>
      {header}
    </Pressable>
  </RefreshRow></Entrance>;
}

const historyStyles = StyleSheet.create({
  stack: { gap: space.md },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  summary: { justifyContent: 'space-between', flexWrap: 'wrap' },
  summaryText: { flex: 1, minWidth: 132 },
});


const periods = ['All time', 'Last 7 days', 'This month'] as const;
const statuses = ['All', 'Live', 'Delivered', 'Cancelled'] as const;
type HistoryFilter = 'Period' | 'Status' | 'Outlet';
const filters: HistoryFilter[] = ['Period', 'Status', 'Outlet'];

const OrderLedgerRow = memo(function OrderLedgerRow({
  number, outlet, amount, time, cancelled, rating, canRate, color, open, reorder, rate,
}: {
  number: number;
  outlet: string;
  amount: string;
  time: string;
  cancelled: boolean;
  rating?: number | null;
  canRate: boolean;
  color: string;
  open: (number: number) => void;
  reorder?: (number: number) => void;
  rate: (number: number) => void;
}) {
  const c = useTheme();
  const viewOrder = useCallback(() => open(number), [number, open]);
  const reorderOrder = useCallback(() => reorder?.(number), [number, reorder]);
  const rateOrder = useCallback(() => rate(number), [number, rate]);
  const title = [outlet, '#' + number].filter(Boolean).join(' · ');
  return (
    <Entrance>
      <LedgerRow
        icon={<SolidReceipt size={18} color={color} />}
        iconColor={color}
        title={title}
        meta={time}
        amount={amount}
        chip={cancelled ? 'Cancelled' : 'Delivered'}
        chipTone={statusFill(cancelled ? 'cancelled' : 'delivered')}
        onPress={viewOrder}
        footer={!cancelled && (reorder || canRate || rating != null) ? (
        <>
          {reorder ? <FilterChip selected label="Reorder" accessibilityLabel={'Reorder order ' + number} onPress={reorderOrder} /> : null}
          {rating != null ? (
            <View style={row} accessible accessibilityLabel={'You rated ' + rating + ' out of 5'}>
              {[1, 2, 3, 4, 5].map((n) => (
                <Star key={n} size={14} color={n <= rating ? color : c.muted} fill={n <= rating ? color : 'none'} />
              ))}
            </View>
          ) : canRate ? <FilterChip outlined label="Rate" accessibilityLabel={'Rate order ' + number} onPress={rateOrder} /> : null}
        </>
      ) : undefined}
      />
    </Entrance>
  );
});

function OrderReceipt({ rib, order }: { rib: Portal; order: OrderSummary }) {
  const sharing = useRef(false);
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');

  async function share() {
    if (sharing.current) return;
    sharing.current = true;
    setBusy(true);
    setReady(false);
    setError('');
    try {
      await shareReceipt(orderReceiptHtml(rib, order), `order-${order.number}-receipt.pdf`);
      setReady(true);
    } catch (e) {
      setError(receiptErrorText(e, 'Could not share receipt.'));
    } finally {
      sharing.current = false;
      setBusy(false);
    }
  }

  return (
    <>
      <Action label={pdfLabel('receipt', ready)} loading={busy} onPress={share} />
      <Notice text={error} />
    </>
  );
}

function DetailTicket({ rib, order, token, online, reorder }: { rib: Portal; order: OrderSummary; token?: string; online: boolean; reorder?: () => void }) {
  const c = useTheme();
  const hidden = useBalanceHidden();
  const money = (amount: number) => hidden ? hiddenFigure : rib.money(amount);
  const [error, setError] = useState('');
  const accent = c.primary;
  const cancelled = order.status === 'cancelled';
  const mutedText = [type.text, { color: c.muted }];
  const itemsTotal = order.items.reduce((n, item) => n + item.line_total, 0);
  const hasBreakdown = order.subtotal !== undefined || order.discount !== undefined || order.tax !== undefined;
  const charges = Math.round((order.total - itemsTotal) * 100) / 100;
  const count = order.items.reduce((n, item) => n + item.qty, 0);
  // Only cash is still owed, and only until the order is handed over.
  const toPay = openOrder(order) && order.payment_mode === 'cash' ? order.to_pay : undefined;
  const prepaid = order.payment_mode === 'online' ? cancelled ? 'You paid online. The business will send your money back.' : 'Paid online'
    : order.payment_mode === 'wallet' ? cancelled ? 'The money is back in your wallet.' : 'Paid from your wallet' : '';
  const covered = toPay === undefined ? 0 : Math.round((order.total - toPay) * 100) / 100;
  // Cards on the sheet, like a delivery app's cart: status, items, note, bill.
  return <Entrance><RefreshRow revision={order}><View style={{ gap: 12 }}>
    <Card style={{ gap: 12 }}>
      <View style={{ gap: 2 }}>
        <Text style={[type.label, { color: c.muted }]}>{[rib.profile.business, order.outlet].filter(Boolean).join(' · ')}</Text>
        <Text accessibilityRole="header" style={{ fontSize: 30, lineHeight: 36, fontWeight: '600', letterSpacing: -0.8, color: c.ink }}>Order #{order.number}</Text>
        <Text style={mutedText}>{money(order.total)} · {rib.timestamp(order.created_at)}</Text>
      </View>
      {order.status === 'cancelled' ? <View style={{ gap: 2 }}>
        <View accessibilityLiveRegion="polite"><StatusPill status={order.status} /></View>
        {!!order.cancel_reason && <Text style={mutedText}>{order.cancel_reason}</Text>}
      </View> : <TrackingBar status={order.status} />}
      {openOrder(order) && <Text style={[type.label, { textAlign: 'center', fontWeight: '400', color: c.muted }]}>{"We'll update this as your order moves along."}</Text>}
    </Card>
    <Card style={{ gap: 14 }}>
      <View style={[row, { justifyContent: 'space-between' }]}>
        <Text style={[c.heading, { color: c.ink }]}>Items</Text>
        <Text style={[type.label, { color: c.muted }]}>{count} {count === 1 ? 'item' : 'items'}</Text>
      </View>
      {order.items.map((item, i) => <View key={i} style={[row, { gap: 12, alignItems: 'flex-start' }]}>
        <View style={{ width: 52, height: 52, borderRadius: 8, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center', backgroundColor: c.tile, ...c.edge }}>
          {createElement(iconFor(item.name), { size: 24, color: c.primary })}
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[type.text, { color: c.ink, fontWeight: '500' }]}>{item.name}</Text>
          {(!!item.options || item.free_qty > 0) && <Text style={[type.label, { fontWeight: '400', color: c.muted }]}>
            {[item.options, item.free_qty > 0 && `${item.free_qty} free`].filter(Boolean).join(' · ')}</Text>}
        </View>
        <View style={{ alignItems: 'flex-end', gap: 2 }}>
          <Text style={[type.label, type.mono, { color: c.ink, fontWeight: '600' }]}>{money(item.line_total)}</Text>
          <Text style={[type.label, { fontWeight: '400', color: c.muted }]}>× {item.qty}</Text>
        </View>
      </View>)}
    </Card>
    {!!order.note && <Card style={[row, { alignItems: 'flex-start' }]}>
      <SolidChat size={18} color={c.primary} />
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={[type.label, { color: c.muted }]}>Note for the kitchen</Text>
        <Text style={[type.text, { color: c.ink }]}>{order.note}</Text>
      </View>
    </Card>}
    <Card style={{ gap: 4 }}>
      <Text style={[c.heading, { color: c.ink, marginBottom: 4 }]}>Bill details</Text>
      {hasBreakdown ? (
        <>
          <Line name="Subtotal" value={money(order.subtotal ?? itemsTotal)} />
          {!!order.discount && <Line name="Discount" value={'−' + money(order.discount)} color={accent} />}
          {order.tax !== undefined && (order.tax !== 0 || order.subtotal !== undefined) && (
            <Line name="Tax" value={money(order.tax)} />
          )}
        </>
      ) : (
        <>
          <Line name="Item total" value={money(itemsTotal)} />
          {charges !== 0 && <Line name={charges > 0 ? 'Taxes and charges' : 'Discount'} value={(charges < 0 ? '−' : '') + money(Math.abs(charges))}
            color={charges < 0 ? accent : undefined} />}
        </>
      )}
      {covered > 0 && <Line name="Meal allowance and points" value={'−' + money(covered)} color={accent} />}
      <Line strong name={toPay === undefined ? 'Total' : 'To pay'} value={money(toPay ?? order.total)} color={cancelled ? c.muted : toPay === undefined ? c.ink : c.success} />
      {!!prepaid && <Text style={[type.label, { color: cancelled ? c.muted : c.success }]}>{prepaid}</Text>}
    </Card>
    {online && !!token && toPay !== undefined && toPay >= 1 && <PayOrder rib={rib} number={order.number} token={token} />}
    {!openOrder(order) ? <OrderReceipt key={order.number} rib={rib} order={order} /> : null}
    {order.status === 'delivered' && reorder && <Action primary label="Reorder" onPress={reorder} />}
    {openOrder(order) && !!token && <View>
      <Action compact muted label="Follow order" onPress={() => void openWebPage('f/' + encodeURIComponent(token)).catch(() => setError('Could not open order tracking.'))} />
      <Notice text={error} />
    </View>}
  </View></RefreshRow></Entrance>;
}

function RateSheet({ rib, order, refresh, close }: { rib: Portal; order: OrderSummary; refresh: () => void; close: () => void }) {
  const c = useTheme();
  const accent = c.primary;
  const sending = useRef(false);
  const [rating, setRating] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [focused, setFocused] = useState(false);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  async function submit() {
    if (sending.current || !rating || !order.track_token || order.rating != null) return;
    sending.current = true;
    setLoading(true);
    setError('');
    try {
      await rib.deps.api.request('/api/public/feedback/' + encodeURIComponent(order.track_token), 'POST', {
        rating,
        feedback: feedback.trim(),
      });
      setDone(true);
      refresh();
    } catch (e) {
      setError(message(e));
      if (e instanceof ApiError && e.status === 409) refresh();
    } finally {
      sending.current = false;
      setLoading(false);
    }
  }

  return (
    <DetailSheet close={close} locked={loading}>
      <ListPage>
        {done ? (
          <Card style={{ alignItems: 'center', paddingVertical: 24, gap: 12 }}>
            <View style={{ width: 44, height: 44, borderRadius: 8, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center', backgroundColor: c.tile, ...c.edge }}>
              <Check size={22} color={c.success} strokeWidth={2.5} />
            </View>
            <Text accessibilityLiveRegion="polite" style={[c.heading, { color: c.ink }]}>Thanks for rating</Text>
            <View style={{ width: '100%', paddingTop: 4 }}>
              <Action label="Done" onPress={close} />
            </View>
          </Card>
        ) : (
          <View style={{ gap: 16, padding: 4 }}>
            <Text accessibilityRole="header" style={[c.heading, { color: c.ink }]}>How was order #{order.number}?</Text>
            <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8 }}>
              {[1, 2, 3, 4, 5].map((n) => (
                <Pressable
                  key={n}
                  accessibilityRole="button"
                  accessibilityLabel={n === 1 ? '1 star' : `${n} stars`}
                  accessibilityState={{ selected: n <= rating, disabled: loading }}
                  disabled={loading}
                  onPress={() => setRating(n)}
                  style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}
                >
                  <Star size={32} color={n <= rating ? accent : c.muted} fill={n <= rating ? accent : 'none'} strokeWidth={1.75} />
                </Pressable>
              ))}
            </View>
            <TextInput
              accessibilityLabel="Tell us more (optional)"
              placeholder="Tell us more (optional)"
              placeholderTextColor={c.muted}
              value={feedback}
              editable={!loading}
              onChangeText={setFeedback}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              multiline
              textAlignVertical="top"
              style={[
                type.text,
                {
                  color: c.ink,
                  backgroundColor: c.tile,
                  minHeight: 96,
                  padding: 12,
                  borderRadius: c.buttonRadius, borderCurve: 'continuous',
                  borderWidth: 0.5,
                  borderColor: focused ? c.focus : c.line,
                },
              ]}
            />
            <Notice text={error} />
            <Action primary label="Send rating" loading={loading} disabled={!rating || order.rating != null} onPress={() => void submit()} />
          </View>
        )}
      </ListPage>
    </DetailSheet>
  );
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
    </View> : order.status === 'placed' && <Action destructive label="Cancel order" onPress={() => { setError(''); setConfirming(true); }} />}
    <ConfirmDialog visible={confirming} title={`Cancel order #${order.number}?`}
      detail="You won't be charged. This can't be undone." confirmLabel="Yes, cancel order" dismissLabel="Keep order"
      onConfirm={cancel} onDismiss={() => { if (!sending.current) setConfirming(false); }}
      loading={loading} disabled={order.status !== 'placed'} error={error} />
  </>;
}

export function CustomerOrdersRouter({
  rib,
  orders,
  online,
  tokens,
  refresh,
  refreshing,
  error,
  orderFood,
  reorder,
  initialOrder,
  consumeInitialOrder,
}: {
  rib: Portal;
  orders: OrderSummary[];
  online: boolean;
  tokens: Record<number, string>;
  refresh: () => void;
  refreshing: boolean;
  error: string;
  orderFood: () => void;
  reorder?: (order: OrderSummary) => void;
  initialOrder: number | null;
  consumeInitialOrder: () => void;
}) {
  const c = useTheme();
  const accent = c.primary;
  const hidden = useBalanceHidden();
  const shown = (amount: number) => hidden ? hiddenFigure : rib.money(amount);
  const [selected, select] = useState(initialOrder);
  const [query, setQuery] = useState('');
  const [period, setPeriod] = useState<(typeof periods)[number]>('All time');
  const [status, setStatus] = useState<(typeof statuses)[number]>('All');
  const [outlet, setOutlet] = useState('');
  const [activeFilter, setActiveFilter] = useState<HistoryFilter | null>(null);
  const [ratingTarget, setRatingTarget] = useState<number | null>(null);
  const statementRef = useRef(false);
  const [statementBusy, setStatementBusy] = useState(false);
  const [statementReady, setStatementReady] = useState(false);
  const [statementError, setStatementError] = useState('');
  useEffect(() => {
    if (initialOrder !== null) consumeInitialOrder();
  }, [initialOrder, consumeInitialOrder]);
  const order = orders.find((o) => o.number === selected);
  const ratingOrder = orders.find((o) => o.number === ratingTarget);
  const { day: today } = rib.clock();
  const monthKey = today.slice(0, 7);
  const monthLabel = monthFormat.format(new Date(monthKey + '-01T00:00:00Z'));
  const orderDays = useMemo(() => orders.map((order) => {
    const ms = Date.parse(order.created_at);
    const { day, time } = Number.isFinite(ms) ? rib.clock(ms) : { day: '', time: '' };
    return { order, day, time };
  }), [orders, rib]);
  const monthOrders = orderDays
    .filter(({ order, day }) => order.status !== 'cancelled' && day.startsWith(monthKey))
    .map(({ order }) => order);
  const monthTotal = monthOrders.reduce((sum, o) => sum + o.total, 0);
  // Hotels add older room orders to the list, so only the newest ten say how far back it is complete.
  const oldestDay = orderDays.slice(0, 10).reduce((oldest, { day }) => day && day < oldest ? day : oldest, today);
  const recent = orders.length >= 10;
  const statementPartial = recent && oldestDay >= monthKey;

  // Subtract calendar days from the business day key, independent of DST and the phone's zone.
  const weekStart = new Date(Date.parse(today) - 6 * 86400000).toISOString().slice(0, 10);
  const outlets = [...new Set(orders.map((o) => o.outlet).filter((name): name is string => !!name))];
  const needle = query.trim().toLowerCase();
  const matches = orderDays.filter(({ order, day }) => {
    if (period === 'This month' && !day.startsWith(monthKey)) return false;
    if (period === 'Last 7 days' && (day < weekStart || day > today)) return false;
    if (status === 'Live' && !openOrder(order)) return false;
    if (status === 'Delivered' && order.status !== 'delivered') return false;
    if (status === 'Cancelled' && order.status !== 'cancelled') return false;
    if (outlet && order.outlet !== outlet) return false;
    return !needle || [String(order.number), '#' + order.number, order.outlet, ...order.items.map((item) => item.name)]
      .some((value) => value?.toLowerCase().includes(needle));
  });
  const earlier = matches.filter(({ order }) => !openOrder(order));
  const groups = groupByDay(earlier, ({ day }) => day, rib);
  const undated = earlier.filter(({ day }) => !day);
  if (undated.length) groups.push({ day: '', items: undated });
  const live = matches.filter(({ order }) => openOrder(order));
  // The first days fill the screen when the page opens, the rest are drawn right after. Whole days, so totals stay right.
  const allDays = useDeferredValue(true, false);
  let rows = 0;
  const shownGroups = allDays ? groups : groups.filter(({ items }) => (rows += items.length) - items.length < 6);

  const reorderNumber = useCallback((number: number) => {
    const previous = orders.find((o) => o.number === number);
    if (previous) reorder?.(previous);
  }, [orders, reorder]);

  const renderDay = (item: DayGroup<(typeof orderDays)[number]>) => (
    <Entrance key={item.day || 'undated'}>
      <DateGroupCard
        date={item.day ? rib.date(item.day) : 'Date unavailable'}
        total={shown(item.items.reduce((sum, { order }) => sum + (order.status === 'cancelled' ? 0 : order.total), 0))}
      >
        {item.items.map(({ order, time }) => (
          <RefreshRow key={order.number} revision={order}>
            <OrderLedgerRow number={order.number} outlet={order.outlet ?? ''} amount={shown(order.total)}
              time={time} cancelled={order.status === 'cancelled'} rating={order.rating}
              canRate={!!order.track_token} color={accent} open={select}
              reorder={reorder ? reorderNumber : undefined} rate={setRatingTarget} />
          </RefreshRow>
        ))}
      </DateGroupCard>
    </Entrance>
  );

  const selectFilter = (kind: HistoryFilter) => setActiveFilter(activeFilter === kind ? null : kind);
  const clearFilters = () => {
    setQuery('');
    setPeriod('All time');
    setStatus('All');
    setOutlet('');
    setActiveFilter(null);
  };

  async function onShareStatement() {
    if (statementRef.current || !monthOrders.length) return;
    statementRef.current = true;
    setStatementBusy(true);
    setStatementReady(false);
    setStatementError('');
    try {
      const html = buildReceiptHtml({
        business: rib.profile.business,
        title: statementPartial ? 'Recent orders this month' : 'Monthly statement',
        number: monthLabel,
        date: rib.date(today),
        lines: monthOrders.map((o) => ({
          label: [`#${o.number}`, o.outlet, rib.timestamp(o.created_at)].filter(Boolean).join(' · '),
          amount: rib.money(o.total),
        })),
        total: rib.money(monthTotal),
        footer: [rib.profile.name, `${monthOrders.length} ${monthOrders.length === 1 ? 'order' : 'orders'}`]
          .filter(Boolean)
          .join(' · '),
      });
      await shareReceipt(html, `statement-${monthKey}.pdf`);
      setStatementReady(true);
    } catch (e) {
      setStatementError(receiptErrorText(e, 'Could not share statement.'));
    } finally {
      statementRef.current = false;
      setStatementBusy(false);
    }
  }

  return (
    <>
      <Entrance>
        <View style={historyStyles.stack}>
          <SearchField value={query} change={setQuery} label="Search order number, dish or outlet" />
          <View style={historyStyles.pills}>
            {filters.filter((kind) => kind !== 'Outlet' || outlets.length > 0 || !!outlet).map((kind) => {
              const value = kind === 'Period' ? (period === 'All time' ? '' : period) : kind === 'Status' ? (status === 'All' ? '' : status) : outlet;
              return (
                <FilterChip key={kind} label={value || kind} accessibilityLabel={value ? kind + ', ' + value : kind}
                  dropdown selected={!!value || activeFilter === kind} onPress={() => selectFilter(kind)} />
              );
            })}
          </View>
          {activeFilter ? (
            <Card>
              <View style={historyStyles.pills}>
                {activeFilter === 'Period' ? periods.map((value) => (
                  <FilterChip key={value} label={value} selected={period === value}
                    onPress={() => { setPeriod(value); setActiveFilter(null); }} />
                )) : activeFilter === 'Status' ? statuses.map((value) => (
                  <FilterChip key={value} label={value} selected={status === value}
                    onPress={() => { setStatus(value); setActiveFilter(null); }} />
                )) : ['', ...outlets].map((value) => (
                  <FilterChip key={value} label={value || 'All outlets'} selected={outlet === value}
                    onPress={() => { setOutlet(value); setActiveFilter(null); }} />
                ))}
              </View>
            </Card>
          ) : null}
          <View style={[row, historyStyles.summary]}>
            <Text style={[type.label, type.mono, historyStyles.summaryText, { color: c.muted }]}>
              {statementPartial ? 'Latest orders this month' : 'This month'}{' · '}
              <Text style={{ color: c.ink, fontWeight: '600' }}>{shown(monthTotal)}</Text>
            </Text>
            <Action compact label={pdfLabel('statement', statementReady)}
              disabled={monthOrders.length === 0} loading={statementBusy} onPress={onShareStatement} />
          </View>
          <Notice text={statementError} />
        </View>
      </Entrance>
      {live.map(({ order: current }) => (
        <Ticket key={current.number} rib={rib} order={current} summary onPress={() => select(current.number)} />
      ))}
      {groups.length > 0 ? (
        <>
          <Entrance>
            <View style={[row, historyStyles.summary]}>
              <Text accessibilityRole="header" style={[c.heading, { color: c.ink }]}>Earlier</Text>
              {recent ? <Text style={[type.label, { color: c.muted }]}>Latest orders</Text> : null}
            </View>
          </Entrance>
          <View style={{ gap: space.md, paddingBottom: space.md }}>{shownGroups.map(renderDay)}</View>
        </>
      ) : live.length === 0 ? (
        <EmptyState text={orders.length ? 'No orders match your search and filters.' : 'Your orders will appear here.'}
          action={<Action compact label={orders.length ? 'Clear filters' : 'Browse menu'} onPress={orders.length ? clearFilters : orderFood} />} />
      ) : null}
      {order && (
        <DetailSheet close={() => select(null)}>
          <ListPage refresh={refresh} refreshing={refreshing}>
            <DetailTicket
              rib={rib}
              order={order}
              token={tokens[order.number] ?? order.track_token}
              online={online}
              reorder={reorder ? () => { select(null); reorder(order); } : undefined}
            />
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
      {ratingOrder && (
        <RateSheet
          key={ratingOrder.number}
          rib={rib}
          order={ratingOrder}
          refresh={refresh}
          close={() => setRatingTarget(null)}
        />
      )}
    </>
  );
}
