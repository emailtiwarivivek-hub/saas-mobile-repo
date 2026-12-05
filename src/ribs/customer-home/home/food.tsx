/** Café, restaurant and hotel: Home and the Profile figures. */
import { Entrance, CountUp } from '../../../motion';
import { createElement } from 'react';
import { ChevronRight } from 'lucide-react-native';
import { ScrollView, View } from 'react-native';
import { Text } from '../../../text';
import type { Home, Menu, OrderSummary } from '../../../lib/portal';
import { Pressable, Card, Copy } from '../../../ui';
import { shadow, useTheme } from '../../../theme';
import { Ticket } from '../../customer-orders/router';
import { Figures, Hero, Section } from '../view';
import type { Item } from '../../customer-menu/interactor';
import { iconFor } from '../../customer-menu/router';
import { pastels } from '../../../verticals';
import { openOrder, type Portal } from '../interactor';
import { dayDiff, bounded, chargeRows } from './shared';

/** Food and hotel figures, upcoming stays and meal plan details for Profile. */
export function FoodFigures({ rib, home, orders, outlet, hotel, orderHistory }: {
  rib: Portal; home: Home; orders: OrderSummary[]; outlet?: Menu['outlets'][number]; hotel: boolean; orderHistory: () => void;
}) {
  const stay = home.stays?.find((s) => s.status === 'current');
  const balance = home.wallet_balance;
  const payment = outlet ? outlet.payment_mode === 'account' ? 'Charge to account' : 'Pay at the counter' : undefined;
  const today = rib.clock().day;
  const month = orders.filter(o => rib.clock(Date.parse(o.created_at)).day.slice(0, 7) === today.slice(0, 7)).length;
  const nights = stay?.check_out && dayDiff(rib.clock(Date.parse(stay.check_out)).day, today);
  return (
    <>
      <Figures items={hotel ? [
        typeof nights === 'number' && { label: 'Stay', value: nights, unit: nights === 1 ? 'night left' : 'nights left', detail: <Copy>Room {stay!.room} · Check-out {rib.timestamp(stay!.check_out!)}</Copy> },
        stay && { label: 'Bill so far', value: <CountUp amount={stay.bill} format={rib.shortMoney}/>, a11yValue: rib.money(stay.bill), detail: <><Copy>Room {stay.room} · {rib.money(stay.bill)}</Copy><Section title="Stay charges" rows={chargeRows(rib, home.stay_charges?.filter(charge => charge.stay_id === stay.id))} /></> },
        home.room_orders && { label: 'Room orders', value: bounded(home.room_orders.length,10), open: orderHistory },
      ] : [
        balance !== undefined && { label: 'Wallet', value: <CountUp amount={balance} format={rib.shortMoney}/>, a11yValue: rib.money(balance),
          detail: <Copy>{rib.money(balance)}{payment ? ' · ' + payment + ' at ' + (outlet?.outlet ?? rib.profile.business) : ''}</Copy> },
        home.points_balance !== undefined && { label: 'Points', value: home.points_balance, detail: <Copy>{home.points_balance} points at {rib.profile.business}</Copy> },
        orders.length > 0 && { label: 'Orders this month', value: bounded(month,10), open: orderHistory },
      ]} />
      {hotel && <Section title="Stay charges" rows={chargeRows(rib, home.stay_charges?.filter(charge => !stay || charge.stay_id !== stay.id))} />}
      {hotel && <Section title="Upcoming stays" rows={home.stays?.filter(s => s.status === 'upcoming').map(s => (
        <Copy key={s.id}>
          Room {s.room} · {rib.timestamp(s.check_in)}{s.check_out ? ' — ' + rib.timestamp(s.check_out) : ''}
        </Copy>
      ))} />}
      <Section title="Today’s meals" rows={home.plan_meals?.map(meal => (
        <Copy key={meal.number}>{meal.period} · {meal.outlet} · {rib.timestamp(meal.created_at)}</Copy>
      ))} />
      {(home.plan_starts_on || home.plan_ends_on) && (
        <Entrance><Card>
          <Copy heading>Meal plan</Copy>
          <Copy>{[
            home.plan_starts_on && 'Starts ' + rib.date(home.plan_starts_on),
            home.plan_ends_on && 'Ends ' + rib.date(home.plan_ends_on),
          ].filter(Boolean).join(' · ')}</Copy>
        </Card></Entrance>
      )}
    </>
  );
}
/** Names of dishes in the customer's past orders (cancelled ones left out), for "Buy again" in the shop grid. */
export const orderedNames = (orders: OrderSummary[]) =>
  new Set(orders.filter(o => o.status !== 'cancelled').flatMap(o => (o.items ?? []).map(i => i.name)));
/** Café and hotel Home: the newest live order, how many more are on the way, an invitation to order and Order again. */
export function FoodHome({
  rib,
  orders,
  outlet,
  orderFood,
  orderHistory,
  openDetail,
  hotel,
  reorder,
  shopCategory,
  outlets,
  shopOutlet,
}: {
  rib: Portal;
  orders: OrderSummary[];
  outlet?: Menu['outlets'][number];
  outlets: Menu['outlets'];
  shopOutlet: (id: string) => void;
  orderFood: () => void;
  orderHistory: () => void;
  shopCategory: (category: string) => void;
  openDetail: (number: number) => void;
  hotel: boolean;
  reorder: (item: Item) => void;
}) {
  const c = useTheme();
  const live = orders.filter(openOrder);
  const newest = live[0];
  const moreCount = live.length - 1;
  const account = outlet?.payment_mode === 'account';
  const payment = outlet ? account ? 'Charge to account' : 'Pay at the counter' : undefined;
  const frequencies = new Map<string, number>();
  for (const order of orders) {
    if (order.status === 'cancelled') continue;
    for (const item of order.items ?? []) frequencies.set(item.name, (frequencies.get(item.name) ?? 0) + item.qty);
  }
  const favorites = outlet?.open ? outlet.items.filter(i => i.available && frequencies.has(i.name) &&
    outlet.items.filter(other => other.name === i.name).length === 1)
    .sort((a,b) => frequencies.get(b.name)! - frequencies.get(a.name)!) : [];
  // Several outlets are the shelves; with one outlet its categories are.
  const shelves = outlets.length > 1
    ? outlets.map(o => ({ label: o.outlet, icon: o.outlet + ' ' + (o.items[0]?.category ?? ''), count: o.items.length, press: () => shopOutlet(o.outlet_id) }))
    : [...new Set(outlet?.items.map(i => i.category))].map(x => ({ label: x, icon: x, count: outlet?.items.filter(i => i.category === x).length ?? 0, press: () => shopCategory(x) }));
  return (
    <>
      {newest && <Ticket key={newest.number} rib={rib} order={newest} summary onPress={() => openDetail(newest.number)} />}
      {moreCount > 0 && (
        <Entrance>
          <Pressable accessibilityRole="button" onPress={orderHistory}>
            <Card style={{ flexDirection: 'row', alignItems: 'center', minHeight: 48, paddingVertical: 8 }}>
              <View style={{ flex: 1 }}>
                <Copy>{moreCount} more {moreCount === 1 ? 'order' : 'orders'} in progress</Copy>
              </View>
              <ChevronRight size={20} color={c.muted} />
            </Card>
          </Pressable>
        </Entrance>
      )}
      <Hero rib={rib}
        title={hotel ? 'Need anything in your room?' : live.length ? 'Fancy something to go with it?' : 'Hungry? Let\'s fix that'}
        detail={[outlet?.outlet || rib.profile.business, payment].filter(Boolean).join(' · ')}
        action={hotel ? 'Room service menu' : 'Let\'s order'} onPress={orderFood} />
      {!!favorites.length && <Entrance><Text style={[sectionTitle, { color: c.ink }]}>Order again</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 8 }}>
          {favorites.map(item => <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={'Order ' + item.name + ' again, ' + rib.money(item.price)} onPress={() => reorder(item)}
            style={{ width: 128, gap: 4, padding: 8, borderRadius: 16, borderWidth: c.dark ? 1 : 0, borderColor: c.line, backgroundColor: c.paper, ...(c.dark ? null : shadow) }}>
            <View style={{ height: 88, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c.tile }}>
              {createElement(iconFor(item.category + ' ' + item.name), { size: 34, color: c.muted, strokeWidth: 1.5 })}
            </View>
            <Text numberOfLines={2} style={{ fontSize: 13, lineHeight: 17, fontWeight: '600', color: c.ink, minHeight: 34 }}>{item.name}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 13, lineHeight: 17, fontWeight: '700', color: c.ink, fontVariant: ['tabular-nums'] }}>{rib.money(item.price)}</Text>
              <Text style={{ fontSize: 12, fontWeight: '700', color: c.dark ? rib.config.tint : rib.config.accent }}>{item.groups.length ? 'Choose' : 'ADD'}</Text>
            </View>
          </Pressable>)}
        </ScrollView>
      </Entrance>}
      {!!shelves.length && <Entrance><Text style={[sectionTitle, { color: c.ink, marginBottom: 8 }]}>Shop by category</Text>
        {/* Two to a row, like the rest of the cards: a white card with the shelf's icon on its own soft colour, its name and size. */}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {shelves.map((shelf, n) => {
            const tone = pastels[c.dark ? 'dark' : 'light'];
            return <View key={shelf.label} style={{ flexBasis: '45%', flexGrow: 1 }}><Pressable accessibilityRole="button"
              accessibilityLabel={'Shop ' + shelf.label + ', ' + shelf.count + (shelf.count === 1 ? ' item' : ' items')} onPress={shelf.press}
              style={[{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 72, padding: 12, borderRadius: c.cardRadius, backgroundColor: c.paper },
                c.dark ? { borderWidth: 1, borderColor: c.line } : shadow]}>
              <View style={{ width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: tone.fill[n % 6] }}>
                {createElement(iconFor(shelf.icon), { size: 22, color: tone.ink[n % 6], strokeWidth: 2 })}
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text numberOfLines={2} style={{ fontSize: 14, lineHeight: 18, fontWeight: '600', color: c.ink }}>{shelf.label}</Text>
                <Text style={{ fontSize: 12, lineHeight: 16, color: c.muted }}>{shelf.count} {shelf.count === 1 ? 'item' : 'items'}</Text>
              </View>
            </Pressable></View>;
          })}
        </View>
      </Entrance>}
    </>
  );
}
const sectionTitle = { fontSize: 18, lineHeight: 23, fontWeight: '600', letterSpacing: -0.2 } as const;
