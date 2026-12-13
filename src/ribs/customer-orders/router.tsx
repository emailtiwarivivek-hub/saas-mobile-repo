import { createElement, useEffect, useRef, useState } from 'react';
import { Check, ChevronsRight, Download, MessageSquareText, Star, X } from 'lucide-react-native';
import Svg, { Path } from 'react-native-svg';
import { ActivityIndicator, Animated, View } from 'react-native';
import { Text, TextInput } from '../../text';
import { Action, EmptyState, Pressable, Card, ConfirmDialog, DetailSheet, ListPage, Notice } from '../../ui';
import { Entrance, RefreshRow, useTransition } from '../../motion';
import { type, useTheme } from '../../theme';
import type { OrderSummary } from '../../lib/portal';
import { ApiError, message } from '../../lib/api';
import { buildReceiptHtml, shareReceipt, type ReceiptLine } from '../../lib/receipt';
import { openWebPage } from '../../lib/web';
import { iconFor } from '../customer-menu/router';
import { openOrder, type Portal } from '../customer-home/interactor';

const monthFormat = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric', timeZone: 'UTC' });

const paymentLabels = { cash: 'Cash', card: 'Card', upi: 'UPI', wallet: 'Wallet', account: 'Account' } as const;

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
  status === 'delivered' ? c.success : status === 'cancelled' ? c.danger : accent;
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
      <Card style={{ padding: 16, gap: 0 }}>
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

/** One order in History, like a delivery app's past orders: shop and status on a grey band, items, actions, date and bill. */
function HistoryCard({
  rib,
  order,
  onPress,
  reorder,
  rate,
}: {
  rib: Portal;
  order: OrderSummary;
  onPress: () => void;
  reorder?: () => void;
  rate?: () => void;
}) {
  const c = useTheme();
  const sharingRef = useRef(false);
  const [sharing, setSharing] = useState(false);
  const [receiptError, setReceiptError] = useState('');
  const accent = c.dark ? rib.config.tint : rib.config.accent;
  const ink = statusInk(order.status, c, accent);
  const open = openOrder(order);
  const delivered = order.status === 'delivered';
  const rated = delivered && order.rating != null;
  const canRate = delivered && order.rating == null && !!order.track_token && !!rate;
  const shown = order.items.slice(0, 2);
  const more = order.items.length - shown.length;
  const icon = order.status === 'cancelled' ? X : order.status === 'delivered' ? Check : ChevronsRight;
  const muted = [type.label, { color: c.muted, fontWeight: '400' }] as const;

  async function onShareReceipt() {
    if (sharingRef.current) return;
    sharingRef.current = true;
    setSharing(true);
    setReceiptError('');
    try {
      await shareReceipt(orderReceiptHtml(rib, order), `order-${order.number}-receipt.pdf`);
    } catch (e) {
      setReceiptError(receiptErrorText(e, 'Could not share receipt.'));
    } finally {
      sharingRef.current = false;
      setSharing(false);
    }
  }
  return <Entrance><RefreshRow revision={order}><Card style={{ padding: 0, gap: 0, overflow: 'hidden' }}>
    <Pressable accessibilityRole="button" accessibilityLabel={'View order ' + order.number + ', ' + headlines[order.status] + ', ' + rib.money(order.total)} onPress={onPress}>
      <View style={[row, { alignItems: 'flex-start', padding: 14, backgroundColor: c.tile }, !c.dark && { borderBottomWidth: 1, borderColor: c.line }]}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text numberOfLines={1} style={[type.text, { color: c.ink, fontWeight: '800' }]}>{rib.profile.business}</Text>
          <Text numberOfLines={1} style={muted}>{[order.outlet, '#' + order.number].filter(Boolean).join(' · ')}</Text>
        </View>
        <View style={[row, { gap: 6 }]}>
          <Text accessibilityLiveRegion="polite" style={[type.label, { color: ink, fontWeight: '700' }]}>{headlines[order.status]}</Text>
          <View style={{ width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: ink }}>
            {createElement(icon, { size: 13, color: c.dark ? '#000' : '#fff', strokeWidth: 3 })}</View>
        </View>
      </View>
      <View style={{ paddingHorizontal: 14, paddingTop: 12, gap: 8 }}>
        {shown.map((item, i) => <View key={i} style={row}>
          <View style={{ minWidth: 34, paddingHorizontal: 6, paddingVertical: 3, borderRadius: 6, alignItems: 'center', backgroundColor: c.tile, ...c.edge }}>
            <Text style={[type.label, type.mono, { fontSize: 12, color: c.muted, fontWeight: '700' }]}>{item.qty} ×</Text>
          </View>
          <Text numberOfLines={1} style={[type.text, { flex: 1, color: c.ink }]}>{item.name}</Text>
        </View>)}
        {more > 0 && <Text style={[muted, { textDecorationLine: 'underline' }]}>& {more} more</Text>}
      </View>
    </Pressable>
    <View style={{ margin: 14, marginTop: 12, paddingTop: 12, gap: 10, borderTopWidth: 1, borderColor: c.line }}>
      {delivered && (reorder || canRate || rated) ? (
        <View style={row}>
          {reorder && <View style={{ flex: 1 }}>
            <Pressable accessibilityRole="button" accessibilityLabel={'Reorder order ' + order.number} onPress={reorder}
              style={{ minHeight: 44, borderRadius: 999, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center',
                backgroundColor: c.dark ? c.paper : accent + '14', borderWidth: c.dark ? 1 : 0, borderColor: c.line }}>
              <Text numberOfLines={1} style={[type.text, { fontSize: 15, fontWeight: '700', color: accent }]}>Reorder</Text>
            </Pressable>
          </View>}
          {rated ? (
            <View accessible accessibilityLabel={'You rated ' + order.rating + ' out of 5'}
              style={{ flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', gap: 2 }}>
              <View style={{ flexDirection: 'row', gap: 2 }}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star key={n} size={14} color={n <= order.rating! ? accent : c.muted} fill={n <= order.rating! ? accent : 'none'} strokeWidth={1.75} />
                ))}
              </View>
              <Text style={[muted, { fontSize: 12 }]}>You rated {order.rating}</Text>
            </View>
          ) : canRate ? (
            <View style={{ flex: 1 }}>
              <Pressable accessibilityRole="button" accessibilityLabel={'Rate order ' + order.number} onPress={rate}
                style={{ minHeight: 44, borderRadius: 999, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
                  borderWidth: 1, borderColor: c.line }}>
                <Star size={16} color={c.ink} strokeWidth={2} />
                <Text numberOfLines={1} style={[type.text, { fontSize: 15, fontWeight: '700', color: c.ink }]}>Rate order</Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      ) : (
        <Pressable accessibilityRole="button" accessibilityLabel={(open ? 'Track order ' : 'View order ') + order.number} onPress={onPress}
          style={{ minHeight: 44, borderRadius: 999, alignItems: 'center', justifyContent: 'center', backgroundColor: open ? accent : c.dark ? c.paper : accent + '14', borderWidth: c.dark && !open ? 1 : 0, borderColor: c.line }}>
          <Text style={[type.text, { fontWeight: '700', color: open ? (c.dark ? '#000' : '#fff') : accent }]}>{open ? 'Track order' : 'View details'}</Text>
        </Pressable>
      )}
      {!open && (
        <>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={'Share receipt for order ' + order.number}
            accessibilityState={{ busy: sharing, disabled: sharing }}
            disabled={sharing}
            onPress={() => void onShareReceipt()}
            style={{
              minHeight: 44,
              borderRadius: 999,
              paddingHorizontal: 14,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              borderWidth: 1,
              borderColor: c.line,
              opacity: sharing ? 0.7 : 1,
            }}
          >
            {sharing ? (
              <ActivityIndicator size="small" color={c.ink} />
            ) : (
              <Download size={16} color={c.ink} strokeWidth={2} />
            )}
            <Text numberOfLines={1} style={[type.text, { fontSize: 15, fontWeight: '700', color: c.ink }]}>
              PDF receipt
            </Text>
          </Pressable>
          <Notice text={receiptError} />
        </>
      )}
      <Text style={[muted, { textAlign: 'center' }]}>Ordered {rib.timestamp(order.created_at)} · Bill total{' '}
        <Text style={[type.mono, { color: c.ink, fontWeight: '700' }]}>{rib.money(order.total)}</Text></Text>
    </View>
  </Card></RefreshRow></Entrance>;
}

function DetailTicket({ rib, order, token, reorder }: { rib: Portal; order: OrderSummary; token?: string; reorder?: () => void }) {
  const c = useTheme();
  const [error, setError] = useState('');
  const accent = c.dark ? rib.config.tint : rib.config.accent;
  const cancelled = order.status === 'cancelled';
  const mutedText = [type.text, { color: c.muted }];
  const itemsTotal = order.items.reduce((n, item) => n + item.line_total, 0);
  const hasBreakdown = order.subtotal !== undefined || order.discount !== undefined || order.tax !== undefined;
  const charges = Math.round((order.total - itemsTotal) * 100) / 100;
  const count = order.items.reduce((n, item) => n + item.qty, 0);
  // Cards on the sheet, like a delivery app's cart: status, items, note, bill.
  return <Entrance><RefreshRow revision={order}><View style={{ gap: 12 }}>
    <Card style={{ gap: 12 }}>
      <View style={{ gap: 2 }}>
        <Text style={[type.label, { color: c.muted }]}>{[rib.profile.business, order.outlet].filter(Boolean).join(' · ')}</Text>
        <Text accessibilityRole="header" style={{ fontSize: 30, lineHeight: 36, fontWeight: '700', letterSpacing: -0.8, color: c.ink }}>Order #{order.number}</Text>
        <Text style={mutedText}>{rib.money(order.total)} · {rib.timestamp(order.created_at)}</Text>
      </View>
      {order.status === 'cancelled' ? <View style={{ gap: 2 }}>
        <Text accessibilityLiveRegion="polite" style={[type.text, { fontWeight: '600', color: statusInk(order.status, c, accent) }]}>Order cancelled</Text>
        {!!order.cancel_reason && <Text style={mutedText}>{order.cancel_reason}</Text>}
      </View> : <TrackingBar status={order.status} accent={accent} />}
      {openOrder(order) && <Text style={[type.label, { textAlign: 'center', fontWeight: '400', color: c.muted }]}>{"We'll update this as your order moves along."}</Text>}
    </Card>
    <Card style={{ gap: 14 }}>
      <View style={[row, { justifyContent: 'space-between' }]}>
        <Text style={[c.heading, { color: c.ink }]}>Items</Text>
        <Text style={[type.label, { color: c.muted }]}>{count} {count === 1 ? 'item' : 'items'}</Text>
      </View>
      {order.items.map((item, i) => <View key={i} style={[row, { gap: 12, alignItems: 'flex-start' }]}>
        <View style={{ width: 52, height: 52, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c.tile, ...c.edge }}>
          {createElement(iconFor(item.name), { size: 24, color: c.muted, strokeWidth: 1.5 })}
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[type.text, { color: c.ink, fontWeight: '500' }]}>{item.name}</Text>
          {(!!item.options || item.free_qty > 0) && <Text style={[type.label, { fontWeight: '400', color: c.muted }]}>
            {[item.options, item.free_qty > 0 && `${item.free_qty} free`].filter(Boolean).join(' · ')}</Text>}
        </View>
        <View style={{ alignItems: 'flex-end', gap: 2 }}>
          <Text style={[type.label, type.mono, { color: c.ink, fontWeight: '600' }]}>{rib.money(item.line_total)}</Text>
          <Text style={[type.label, { fontWeight: '400', color: c.muted }]}>× {item.qty}</Text>
        </View>
      </View>)}
    </Card>
    {!!order.note && <Card style={[row, { alignItems: 'flex-start' }]}>
      <MessageSquareText size={18} color={c.muted} />
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={[type.label, { color: c.muted }]}>Note for the kitchen</Text>
        <Text style={[type.text, { color: c.ink }]}>{order.note}</Text>
      </View>
    </Card>}
    <Card style={{ gap: 4 }}>
      <Text style={[c.heading, { color: c.ink, marginBottom: 4 }]}>Bill details</Text>
      {hasBreakdown ? (
        <>
          <Line name="Subtotal" value={rib.money(order.subtotal ?? itemsTotal)} />
          {!!order.discount && <Line name="Discount" value={'−' + rib.money(order.discount)} color={accent} />}
          {order.tax !== undefined && (order.tax !== 0 || order.subtotal !== undefined) && (
            <Line name="Tax" value={rib.money(order.tax)} />
          )}
        </>
      ) : (
        <>
          <Line name="Item total" value={rib.money(itemsTotal)} />
          {charges !== 0 && <Line name={charges > 0 ? 'Taxes and charges' : 'Discount'} value={(charges < 0 ? '−' : '') + rib.money(Math.abs(charges))}
            color={charges < 0 ? accent : undefined} />}
        </>
      )}
      <Line strong name={cancelled ? 'Total' : 'To pay'} value={rib.money(order.total)} color={cancelled ? c.muted : c.success} />
    </Card>
    {order.status === 'delivered' && reorder && <Action primary label="Reorder" onPress={reorder} />}
    {openOrder(order) && !!token && <View>
      <Action compact muted label="Follow order" onPress={() => void openWebPage('f/' + encodeURIComponent(token)).catch(() => setError('Could not open order tracking.'))} />
      <Notice text={error} />
    </View>}
  </View></RefreshRow></Entrance>;
}

function RateSheet({ rib, order, refresh, close }: { rib: Portal; order: OrderSummary; refresh: () => void; close: () => void }) {
  const c = useTheme();
  const accent = c.dark ? rib.config.tint : rib.config.accent;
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
            <Round color={c.success} icon={Check} />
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
                  borderRadius: 12,
                  borderWidth: 1.5,
                  borderColor: focused ? c.focus : c.dark ? 'transparent' : c.line,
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
  const accent = c.dark ? rib.config.tint : rib.config.accent;
  const [selected, select] = useState(initialOrder);
  const [ratingTarget, setRatingTarget] = useState<number | null>(null);
  const statementRef = useRef(false);
  const [statementBusy, setStatementBusy] = useState(false);
  const [statementError, setStatementError] = useState('');
  useEffect(() => {
    if (initialOrder !== null) consumeInitialOrder();
  }, [initialOrder, consumeInitialOrder]);
  const order = orders.find((o) => o.number === selected);
  const ratingOrder = orders.find((o) => o.number === ratingTarget);
  const clock = rib.clock();
  const monthKey = clock.day.slice(0, 7);
  const monthLabel = monthFormat.format(new Date(monthKey + '-01T00:00:00Z'));
  const monthOrders = orders.filter(
    (o) => o.status !== 'cancelled' && rib.clock(Date.parse(o.created_at)).day.slice(0, 7) === monthKey,
  );
  const monthTotal = monthOrders.reduce((sum, o) => sum + o.total, 0);
  const oldestOrderMs = orders.reduce((min, o) => Math.min(min, Date.parse(o.created_at)), Infinity);
  const statementPartial =
    orders.length >= 10 &&
    Number.isFinite(oldestOrderMs) &&
    rib.clock(oldestOrderMs).day.slice(0, 7) >= monthKey;

  async function onShareStatement() {
    if (statementRef.current || !monthOrders.length) return;
    statementRef.current = true;
    setStatementBusy(true);
    setStatementError('');
    try {
      const html = buildReceiptHtml({
        business: rib.profile.business,
        title: statementPartial ? 'Recent orders this month' : 'Monthly statement',
        number: monthLabel,
        date: rib.date(clock.day),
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
        <View style={{ gap: 8 }}>
          <View style={[row, { justifyContent: 'space-between', paddingHorizontal: 4 }]}>
            <Text style={[type.label, type.mono, { flex: 1, color: c.muted }]}>
              {statementPartial ? 'Recent orders this month' : 'This month'}:{' '}
              <Text style={{ color: c.ink, fontWeight: '600' }}>{rib.money(monthTotal)}</Text>
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={'Share statement for ' + monthLabel}
              accessibilityState={{ busy: statementBusy, disabled: statementBusy || !monthOrders.length }}
              disabled={statementBusy || !monthOrders.length}
              onPress={() => void onShareStatement()}
              style={[
                row,
                {
                  minHeight: 44,
                  paddingHorizontal: 14,
                  borderRadius: 999,
                  gap: 6,
                  backgroundColor: c.paper,
                  opacity: !monthOrders.length ? 0.5 : statementBusy ? 0.7 : 1,
                },
                { borderWidth: 1, borderColor: c.line },
              ]}
            >
              {statementBusy ? (
                <ActivityIndicator size="small" color={accent} />
              ) : (
                <Download size={15} color={accent} strokeWidth={2.2} />
              )}
              <Text style={[type.label, { color: accent, fontWeight: '600' }]}>Statement</Text>
            </Pressable>
          </View>
          <Notice text={statementError} />
        </View>
      </Entrance>
      {orders.length ? (
        // Live and finished orders first, cancelled ones after; each group keeps its newest-first order.
        [...orders].sort((x, y) => Number(x.status === 'cancelled') - Number(y.status === 'cancelled')).map((o) => (
          <HistoryCard
            key={o.number}
            rib={rib}
            order={o}
            onPress={() => select(o.number)}
            reorder={reorder ? () => reorder(o) : undefined}
            rate={o.status === 'delivered' && o.rating == null && o.track_token ? () => setRatingTarget(o.number) : undefined}
          />
        ))
      ) : (
        <EmptyState text="Your orders will appear here." action={<Action compact label="Browse menu" onPress={orderFood} />} />
      )}
      {order && (
        <DetailSheet close={() => select(null)}>
          <ListPage refresh={refresh} refreshing={refreshing}>
            <DetailTicket
              rib={rib}
              order={order}
              token={tokens[order.number] ?? order.track_token}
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
