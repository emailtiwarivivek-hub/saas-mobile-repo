import { useEffect, useRef, useState } from 'react';
import { Animated, Platform, Pressable, Text, View } from 'react-native';
import { Action, Card, Copy, DetailSheet, ListPage, Notice, Pill } from '../../ui';
import { animate, useReducedMotion } from '../../motion';
import { type, useTheme } from '../../theme';
import type { OrderSummary } from '../../lib/portal';
import { openWebPage } from '../../lib/web';
import { openOrder, type Portal } from '../customer-home/interactor';

const stages = ['placed', 'preparing', 'ready', 'delivered'] as const;
const descriptions = {
  placed: 'Your order has been placed',
  preparing: 'The kitchen is preparing it',
  ready: 'Ready to collect',
  delivered: 'Delivered',
  cancelled: 'This order was cancelled',
};
const label = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
function Stepper({ status, accent }: { status: OrderSummary['status']; accent: string }) {
  const c = useTheme(),
    reduced = useReducedMotion();
  const progress = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (reduced === false) {
      progress.setValue(0);
      animate(progress, 1, 220);
    } else progress.setValue(1);
    return () => progress.stopAnimation();
  }, [status, reduced, progress]);
  const current = status === 'cancelled' ? -1 : stages.indexOf(status);
  return (
    <View
      accessible
      accessibilityLiveRegion={Platform.OS === 'web' ? 'polite' : undefined}
      accessibilityLabel={
        current < 0 ? descriptions.cancelled : label(status) + ', step ' + (current + 1) + ' of 4'
      }
      style={{ gap: 8 }}
    >
      <View style={{ flexDirection: 'row', gap: 4 }}>
        {stages.map((stage, i) => (
          <View key={stage} style={{ flex: 1, gap: 4 }}>
            <Animated.View
              style={{
                height: 6,
                borderRadius: 3,
                backgroundColor: i === current ? accent : i < current ? c.ink : c.tile,
                opacity: i === current ? progress : 1,
              }}
            />
            <Text
              style={{
                color: i === current ? c.ink : c.muted,
                fontSize: 12,
                fontWeight: i === current ? '700' : '400',
              }}
            >
              {label(stage)}
            </Text>
          </View>
        ))}
      </View>
      <Copy>{descriptions[status]}</Copy>
    </View>
  );
}
export function Ticket({
  rib,
  order,
  token,
  live = false,
  detailed = false,
  onPress,
}: {
  rib: Portal;
  order: OrderSummary;
  token?: string;
  live?: boolean;
  detailed?: boolean;
  onPress?: () => void;
}) {
  const c = useTheme(),
    [error, setError] = useState('');
  const open = openOrder(order);
  const ticketPaper = open && rib.config.ticketPaper;
  const card = (
    <Card style={[
      { borderRadius: rib.config.radius, gap: 12 },
      ticketPaper && {
        backgroundColor: c.dark ? ticketPaper.dark : ticketPaper.light,
        borderStyle: 'dashed',
        borderColor: c.dark ? rib.config.tint : rib.config.accent,
      },
    ]}>
      {live && <Copy muted>Your order</Copy>}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 8,
        }}
      >
        <Text
          style={[type.heading, { color: c.ink, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' }]}
        >
          #{order.number}
        </Text>
        <Pill text={label(order.status)} accent={rib.config.accent} />
      </View>
      {open && <Stepper status={order.status} accent={c.dark ? rib.config.tint : rib.config.accent} />}
      <View style={{ borderTopWidth: 1, borderStyle: 'dashed', borderColor: c.line, paddingTop: 8, gap: 4 }}>
        {(live || detailed) &&
          order.items.map((item, i) => (
            <Copy key={i}>
              {item.qty} × {item.name}
              {item.options ? ' · ' + item.options : ''}
              {item.free_qty ? ' · ' + item.free_qty + ' free' : ''} · {rib.money(item.line_total)}
            </Copy>
          ))}
        <Copy heading>{rib.money(order.total)}</Copy>
        <Copy muted>{rib.timestamp(order.created_at)}</Copy>
      </View>
      {token && (
        <Action
          label="Follow order"
          onPress={() =>
            void openWebPage('f/' + encodeURIComponent(token)).catch(() =>
              setError('Could not open order tracking.'),
            )
          }
        />
      )}
      <Notice text={error} />
    </Card>
  );
  return onPress ? (
    <Pressable accessibilityRole="button" accessibilityLabel={'View order ' + order.number} onPress={onPress}>
      {card}
    </Pressable>
  ) : (
    card
  );
}
export function CustomerOrdersRouter({
  rib,
  orders,
  tokens,
  refresh,
  refreshing,
  error,
}: {
  rib: Portal;
  orders: OrderSummary[];
  tokens: Record<number, string>;
  refresh: () => void;
  refreshing: boolean;
  error: string;
}) {
  const [selected, select] = useState<number | null>(null);
  const order = orders.find((o) => o.number === selected);
  return (
    <>
      {orders.length ? (
        orders.map((o) => <Ticket key={o.number} rib={rib} order={o} onPress={() => select(o.number)} />)
      ) : (
        <Copy muted>No orders yet.</Copy>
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
          </ListPage>
        </DetailSheet>
      )}
    </>
  );
}
