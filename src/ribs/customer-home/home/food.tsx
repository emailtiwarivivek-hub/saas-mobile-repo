/** Café, restaurant and hotel: Home and the Profile figures. */
import { CountUp, Entrance, EntranceGroup, RefreshRow } from '../../../motion';
import { createElement, useCallback, useState } from 'react';
import { BedDouble, BookOpen, Check, ChevronRight, Clock, Coffee, Eye, EyeOff, Receipt, Star, Wifi } from 'lucide-react-native';
import { FlatList, StyleSheet, View, type ListRenderItem } from 'react-native';
import { message } from '../../../lib/api';
import type { Home, Menu, OrderSummary, StayCharge } from '../../../lib/portal';
import { Text, TextInput } from '../../../text';
import { Action, Card, Copy, DateGroupCard, DetailSheet, EmptyState, HeroFigure, IconButton, LedgerRow, ListPage, Notice, PeriodPill, Pressable, SectionLink, Skeleton } from '../../../ui';
import { hiddenFigure, setBalanceHidden, shadow, space, type, useBalanceHidden, useTheme } from '../../../theme';
import { Ticket } from '../../customer-orders/router';
import { TableBookings } from '../../customer-booking/view';
import { RequestActions } from '../../customer-notifications/router';
import { Figures, Hero, Section } from '../view';
import type { Item } from '../../customer-menu/interactor';
import { iconFor } from '../../customer-menu/router';
import { pastels } from '../../../verticals';
import { openOrder, shipmentLabel, type Portal } from '../interactor';
import { dayDiff, bounded, groupByDay } from './shared';
import { TrendAreaChart } from './chart';
import { popularDishes, spending, SpendingInsightsSheet, type SpendPeriod } from './insights';
import { WalletActivitySheet, type ActivityTab } from './wallet';

/** Food and hotel figures, upcoming stays and meal plan details for Profile. */
export function FoodFigures({ rib, home, orders, outlet, hotel, orderHistory }: {
  rib: Portal; home: Home; orders: OrderSummary[]; outlet?: Menu['outlets'][number]; hotel: boolean; orderHistory: () => void;
}) {
  const stay = home.stays?.find((s) => s.status === 'current');
  const balance = home.wallet_balance;
  const hidden = useBalanceHidden();
  const money = (amount: number) => hidden ? hiddenFigure : rib.money(amount);
  const rows = (charges?: StayCharge[]) => charges?.map(charge => (
    <Copy key={charge.number}>#{charge.number} · {money(charge.amount)} · {rib.timestamp(charge.created_at)}</Copy>
  ));
  const payment = outlet ? outlet.payment_mode === 'account' ? 'Charge to account' : 'Pay at the counter' : undefined;
  const today = rib.clock().day;
  const month = orders.filter(o => calendarDay(rib, o.created_at)?.slice(0, 7) === today.slice(0, 7)).length;
  const checkOut = calendarDay(rib, stay?.check_out);
  const nights = checkOut ? dayDiff(checkOut, today) : undefined;
  return (
    <>
      <Figures items={hotel ? [
        typeof nights === 'number' && { label: 'Stay', value: nights, unit: nights === 1 ? 'night left' : 'nights left', detail: <Copy>Room {stay!.room} · Check-out {rib.date(stay!.check_out!)}</Copy> },
        stay && { label: 'Bill so far', value: hidden ? hiddenFigure : <CountUp amount={stay.bill} format={rib.shortMoney}/>, a11yValue: money(stay.bill), detail: <><Copy>Room {stay.room} · {money(stay.bill)}</Copy><Section title="Stay charges" rows={rows(home.stay_charges?.filter(charge => charge.stay_id === stay.id))} /></> },
        home.room_orders && { label: 'Room orders', value: bounded(home.room_orders.length,10), open: orderHistory },
      ] : [
        balance != null && { label: 'Wallet', value: hidden ? hiddenFigure : <CountUp amount={balance} format={rib.shortMoney}/>, a11yValue: money(balance),
          detail: <Copy>{money(balance)}{payment ? ' · ' + payment + ' at ' + (outlet?.outlet ?? rib.profile.business) : ''}</Copy> },
        home.points_balance != null && { label: 'Points', value: hidden ? hiddenFigure : home.points_balance, detail: <Copy>{hidden ? hiddenFigure : home.points_balance} points at {rib.profile.business}</Copy> },
        orders.length > 0 && { label: 'Orders this month', value: bounded(month,10), open: orderHistory },
      ]} />
      {hotel && <Section title="Stay charges" rows={rows(home.stay_charges?.filter(charge => !stay || charge.stay_id !== stay.id))} />}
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
type Stay = NonNullable<Home['stays']>[number];
type VenuePage = Menu['outlets'][number]['pages'][number];

function parseTimestamp(value?: string | null) {
  if (!value) return null;
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? ms : null;
}

function checkoutSummary(rib: Portal, checkOut: string | null | undefined) {
  const outMs = parseTimestamp(checkOut);
  if (outMs === null || !checkOut) return null;
  const nowMs = Date.now();
  const now = rib.clock(nowMs);
  const dateOnly = checkOut.length === 10;
  const out = dateOnly ? { day: checkOut, time: '' } : rib.clock(outMs);
  const days = Math.round((Date.parse(out.day) - Date.parse(now.day)) / 86400000);
  const date = rib.date(checkOut);
  const passed = dateOnly ? days < 0 : nowMs >= outMs;
  const time = out.time ? ' at ' + out.time : '';
  let countdown: string;
  if (passed) countdown = `Check-out passed · ${date}`;
  else if (days > 1) countdown = `Check-out in ${days} days`;
  else if (days === 1) countdown = `Check-out tomorrow${time}`;
  else countdown = `Check-out today${time}`;
  return { countdown };
}

function guideIconFor(title: string) {
  if (/wi-?fi|internet|network/i.test(title)) return Wifi;
  if (/breakfast|dining|meal|restaurant|cafe|coffee|bar/i.test(title)) return Coffee;
  if (/hour|time|check-?in|check-?out|schedule/i.test(title)) return Clock;
  return BookOpen;
}

function BalanceEye({ hidden }: { hidden: boolean }) {
  const c = useTheme();
  const Icon = hidden ? EyeOff : Eye;
  return (
    <IconButton label={hidden ? 'Show balances' : 'Hide balances'} onPress={() => setBalanceHidden(!hidden)}>
      <Icon size={20} color={c.ink} />
    </IconButton>
  );
}

function StayBandBody({ place, rib, stay, orderFood, viewCharges, housekeeping }: {
  place: string; rib: Portal; stay: Stay; orderFood: () => void; viewCharges: () => void; housekeeping: () => void;
}) {
  const c = useTheme();
  const hidden = useBalanceHidden();
  const checkout = checkoutSummary(rib, stay.check_out);
  return (
    <>
      <View style={styles.row}>
        <View style={styles.fill}>
          <Copy muted>{place}</Copy>
          <Copy heading>{stay.room?.trim() ? 'Room ' + stay.room?.trim() : 'Current stay'}</Copy>
        </View>
        <BalanceEye hidden={hidden} />
      </View>
      {checkout ? (
        <View style={[styles.badge, { backgroundColor: c.tile, borderRadius: c.buttonRadius }]}>
          <Clock size={16} color={c.ink} />
          <Text style={[type.label, styles.flexText, { color: c.ink }]}>{checkout.countdown}</Text>
        </View>
      ) : null}
      <Copy muted>Live folio</Copy>
      <HeroFigure hidden={hidden} value={hidden ? null : <CountUp amount={stay.bill} format={rib.money} />} />
      <Copy muted>Settle at front desk at check-out.</Copy>
      <Action label="Room service menu" onPress={orderFood} primary />
      <View style={styles.actions}>
        <Action label="View charges" onPress={viewCharges} compact />
        <Action label="Housekeeping" onPress={housekeeping} compact />
      </View>
    </>
  );
}

const chargeKey = (charge: StayCharge) => String(charge.number);

function StayChargesSheet({ rib, stay, charges, close }: {
  rib: Portal; stay: Stay; charges: StayCharge[]; close: () => void;
}) {
  const c = useTheme();
  const hidden = useBalanceHidden();
  const renderCharge = useCallback<ListRenderItem<StayCharge>>(({ item }) => (
    <Entrance>
      <LedgerRow
        icon={Receipt}
        title={'Charge #' + item.number}
        meta={parseTimestamp(item.created_at) === null ? undefined : rib.timestamp(item.created_at)}
        amount={hidden ? hiddenFigure : rib.money(item.amount)}
      />
    </Entrance>
  ), [hidden, rib]);
  return (
    <DetailSheet close={close}>
      <EntranceGroup>
        <FlatList
          data={charges}
          keyExtractor={chargeKey}
          renderItem={renderCharge}
          style={{ backgroundColor: c.page }}
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            <Entrance><Card>
              <Copy heading>Stay charges</Copy>
              {stay.room ? <Copy muted>Room {stay.room}</Copy> : null}
              <HeroFigure hidden={hidden} value={hidden ? null : <CountUp amount={stay.bill} format={rib.money} />} />
            </Card></Entrance>
          }
          ListEmptyComponent={<EmptyState text="No charges posted yet." />}
        />
      </EntranceGroup>
    </DetailSheet>
  );
}

function HousekeepingSheet({ rib, close }: { rib: Portal; close: () => void }) {
  const c = useTheme();
  const [body, setBody] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState('');
  const sending = status === 'sending';
  const submit = async () => {
    if (sending || !body.trim()) return;
    setStatus('sending');
    setError('');
    try {
      await rib.sendRequest({
        category: 'housekeeping', subject: 'Housekeeping', body: body.trim(),
      });
      await rib.deps.queries.cancelQueries({ queryKey: rib.requestsKey });
      void rib.deps.queries.invalidateQueries({ queryKey: rib.requestsKey });
      setStatus('sent');
    } catch (err) {
      setError(message(err));
      setStatus('idle');
    }
  };
  return (
    <DetailSheet close={close} locked={sending}>
      <ListPage>
        <EntranceGroup>
          <Entrance>
            <Card>
              <Copy heading>Housekeeping</Copy>
              {status === 'sent' ? (
                <View style={styles.row}>
                  <Check size={20} color={c.success} />
                  <Text accessibilityLiveRegion="polite" style={[type.text, styles.flexText, { color: c.ink }]}>Request sent to the front desk.</Text>
                </View>
              ) : (
                <>
                  <Copy muted>What do you need in your room?</Copy>
                  <TextInput
                    accessibilityLabel="Housekeeping request"
                    placeholder="For example, extra towels"
                    placeholderTextColor={c.muted}
                    value={body}
                    onChangeText={setBody}
                    editable={!sending}
                    multiline
                    maxLength={2000}
                    style={[type.text, styles.requestInput, { backgroundColor: c.tile, color: c.ink, borderRadius: c.cardRadius }]}
                  />
                  {error ? <Notice text={error} /> : null}
                  <Action label="Send request" primary disabled={!body.trim()} loading={sending} onPress={() => void submit()} />
                </>
              )}
            </Card>
          </Entrance>
        </EntranceGroup>
      </ListPage>
    </DetailSheet>
  );
}

function StayHub({ rib, home, outlet, orders, orderFood, reorder }: {
  rib: Portal; home: Home; outlet?: Menu['outlets'][number]; orders: OrderSummary[]; orderFood: () => void; reorder: (item: Item) => void;
}) {
  const [sheet, setSheet] = useState<'charges' | 'housekeeping' | null>(null);
  const stays = home.stays ?? [];
  const stay = stays.find(s => s.status === 'current');
  if (!stay) {
    const upcoming = stays.filter(s => s.status === 'upcoming')
      .sort((a, b) => (parseTimestamp(a.check_in) ?? Infinity) - (parseTimestamp(b.check_in) ?? Infinity));
    const next = upcoming[0];
    const line = next ? [
      'Upcoming stay', next.room?.trim() ? 'Room ' + next.room?.trim() : null,
      parseTimestamp(next.check_in) === null ? null : rib.date(next.check_in),
      upcoming.length > 1 ? '+' + (upcoming.length - 1) + ' more' : null,
    ].filter(Boolean).join(' · ') : null;
    return <Hero rib={rib} title="Room service" detail={line ?? outlet?.outlet} action="Room service menu" onPress={orderFood} />;
  }

  const charges = (home.stay_charges ?? []).filter(charge => charge.stay_id === stay.id)
    .sort((a, b) => (parseTimestamp(b.created_at) ?? 0) - (parseTimestamp(a.created_at) ?? 0));
  const checkOut = calendarDay(rib, stay.check_out);
  return (
    <>
      <Entrance>
        <Card band style={styles.section}>
          <StayBandBody place={outlet?.site || outlet?.outlet || rib.profile.business} rib={rib} stay={stay} orderFood={orderFood} viewCharges={() => setSheet('charges')} housekeeping={() => setSheet('housekeeping')} />
        </Card>
      </Entrance>
      <Figures items={[
        { label: 'Nights left', value: checkOut ? dayDiff(checkOut, rib.clock().day) : '—', icon: BedDouble },
        { label: 'Stay charges', value: charges.length, icon: Receipt, open: () => setSheet('charges') },
      ]} />
      <HomeSpending rib={rib} home={home} orders={orders} outlet={outlet} reorder={reorder}
        folio={{ charges, startsOn: calendarDay(rib, stay.check_in) ?? '' }} />
      {sheet === 'charges' ? <StayChargesSheet rib={rib} stay={stay} charges={charges} close={() => setSheet(null)} /> : null}
      {sheet === 'housekeeping' ? <HousekeepingSheet rib={rib} close={() => setSheet(null)} /> : null}
    </>
  );
}

function calendarDay(rib: Portal, value?: string | null) {
  if (value?.length === 10) return value;
  const at = parseTimestamp(value);
  return at === null ? undefined : rib.clock(at).day;
}

function VenueGuide({ rib, outlet }: { rib: Portal; outlet?: Menu['outlets'][number] }) {
  const c = useTheme();
  const [selectedPageId, setSelectedPageId] = useState<string | null>(null);
  const guidePages = (outlet?.pages ?? [])
    .filter((p) => !p.is_terms && Boolean(p.title?.trim() || p.body?.trim()))
    .map((page, index) => ({
      page,
      key: page.id || (page.title?.trim() || 'guide') + '-' + index,
    }));
  const activePage: VenuePage | undefined =
    selectedPageId !== null ? guidePages.find((entry) => entry.key === selectedPageId)?.page : undefined;

  if (!guidePages.length) return null;

  return (
    <>
      <Entrance>
        <Card style={{ gap: 0, paddingVertical: space.md }}>
          <View style={{ paddingBottom: space.xs }}>
            <Copy heading>Venue guide</Copy>
          </View>
          {guidePages.map(({ page, key }, index) => {
            const title = page.title?.trim() || 'Guide';
            return (
              <View key={key} style={index > 0 ? { borderTopWidth: 1, borderTopColor: c.line } : undefined}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={title}
                  onPress={() => setSelectedPageId(key)}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 44, paddingVertical: space.sm }}
                >
                  <View style={{ width: 32, height: 32, borderRadius: 10, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center', backgroundColor: c.tile, ...c.edge }}>
                    {createElement(guideIconFor(title), { size: 16, color: c.dark ? rib.config.tint : rib.config.accent, strokeWidth: 2 })}
                  </View>
                  <Text numberOfLines={1} style={{ flex: 1, fontSize: 15, lineHeight: 20, fontWeight: '500', color: c.ink }}>
                    {title}
                  </Text>
                  <ChevronRight size={18} color={c.muted} />
                </Pressable>
              </View>
            );
          })}
        </Card>
      </Entrance>
      {activePage ? (
        <DetailSheet close={() => setSelectedPageId(null)}>
          <ListPage>
            <Copy heading>{activePage.title?.trim() || 'Guide'}</Copy>
            <Card>
              {activePage.body?.trim() ? (
                <Copy>{activePage.body.trim()}</Copy>
              ) : (
                <Copy muted>No details available.</Copy>
              )}
            </Card>
          </ListPage>
        </DetailSheet>
      ) : null}
    </>
  );
}

function WalletHero({ rib, home, outlet, orderFood, openActivity }: {
  rib: Portal; home: Home; outlet?: Menu['outlets'][number]; orderFood: () => void; openActivity: (tab: ActivityTab) => void;
}) {
  const c = useTheme();
  const hidden = useBalanceHidden();
  const month = rib.clock().day.slice(0, 7);
  const balance = home.wallet_balance;
  const figure = balance ?? home.spend_by_month?.find(entry => entry.month === month)?.amount;
  const points = home.points_balance;
  return (
    <>
      <View style={styles.row}>
        <View style={styles.fill}><Copy muted>{balance == null ? 'Spending this month' : 'Wallet balance'}</Copy></View>
        {points != null ? (
          <View style={[styles.badge, { backgroundColor: c.tile, borderRadius: c.buttonRadius }]}>
            <Star size={16} color={c.ink} />
            <Text style={[type.label, type.mono, { color: c.ink }]}>{hidden ? hiddenFigure : points + ' pts'}</Text>
          </View>
        ) : null}
        <BalanceEye hidden={hidden} />
      </View>
      <HeroFigure hidden={hidden && figure != null} value={figure == null ? '—' : hidden ? null : <CountUp amount={figure} format={rib.money} />} />
      {outlet ? <Copy muted>{outlet.payment_mode === 'account' ? 'Charged to account' : 'Pay at counter'}</Copy> : null}
      <Action label="Order food" onPress={orderFood} primary />
      <Action label="Wallet activity" onPress={() => openActivity('wallet')} />
    </>
  );
}

function HomeSpending({ rib, home, orders, outlet, reorder, folio }: {
  rib: Portal; home: Home; orders: OrderSummary[]; outlet?: Menu['outlets'][number]; reorder: (item: Item) => void;
  folio?: { charges: StayCharge[]; startsOn: string };
}) {
  const hidden = useBalanceHidden();
  const [period, setPeriod] = useState<SpendPeriod>('weekly');
  const [insights, setInsights] = useState(false);
  const title = folio ? 'Daily folio spend' : 'Your spending';
  const label = period === 'weekly' ? 'Weekly' : 'Monthly';
  const togglePeriod = () => setPeriod(period === 'weekly' ? 'monthly' : 'weekly');
  const { bars } = spending(rib, home, orders, period, folio);
  return (
    <>
      {hidden || !bars.some(bar => bar.value > 0) ? (
        <Entrance>
          <Card>
            <View style={styles.row}>
              <View style={styles.fill}><Copy heading>{title}</Copy></View>
              {!folio ? <PeriodPill label={label} onPress={togglePeriod} /> : null}
            </View>
            <Copy muted>{hidden ? 'Spending amounts are hidden.' : 'No spending for this period yet.'}</Copy>
          </Card>
        </Entrance>
      ) : (
        <TrendAreaChart key={period} title={title} points={bars} period={label} onPeriod={folio ? undefined : togglePeriod}
          followSelection lowerIsBetter formatValue={rib.money} />
      )}
      <Entrance><Action label="Insights ›" onPress={() => setInsights(true)} compact /></Entrance>
      {insights ? <SpendingInsightsSheet rib={rib} home={home} orders={orders} outlet={outlet} folio={folio}
        initialPeriod={period} reorder={reorder} close={() => setInsights(false)} /> : null}
    </>
  );
}

const menuItemKey = (item: Item) => item.id;

function OrderAgain({ rib, items, reorder }: { rib: Portal; items: Item[]; reorder: (item: Item) => void }) {
  const c = useTheme();
  const accent = c.dark ? rib.config.tint : rib.config.accent;
  const renderItem = useCallback<ListRenderItem<Item>>(({ item }) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={'Order ' + item.name + ' again, ' + rib.money(item.price)}
      onPress={() => reorder(item)}
      style={[styles.product, { borderRadius: c.cardRadius, backgroundColor: c.paper }, { borderWidth: 1, borderColor: c.line }, !c.dark && shadow]}
    >
      <View style={[styles.productIcon, { backgroundColor: c.tile }]}>
        {createElement(iconFor(item.category + ' ' + item.name), { size: 32, color: c.muted, strokeWidth: 1.5 })}
      </View>
      <Text numberOfLines={2} style={[type.label, styles.productName, { color: c.ink }]}>{item.name}</Text>
      <View style={styles.row}>
        <Text numberOfLines={1} style={[type.label, type.mono, styles.flexText, { color: c.ink }]}>{rib.money(item.price)}</Text>
        <Text style={[type.label, { fontWeight: '700', color: accent }]}>{item.groups.length ? 'Choose' : 'ADD'}</Text>
      </View>
    </Pressable>
  ), [accent, c.cardRadius, c.dark, c.ink, c.line, c.muted, c.paper, c.tile, reorder, rib]);

  if (!items.length) return null;
  return (
    <Entrance>
      <Copy heading>Order again</Copy>
      <FlatList horizontal data={items} keyExtractor={menuItemKey} renderItem={renderItem} showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.products} />
    </Entrance>
  );
}

function RecentOrders({ rib, orders, orderHistory, orderFood, openDetail }: {
  rib: Portal; orders: OrderSummary[]; orderHistory: () => void; orderFood: () => void; openDetail: (number: number) => void;
}) {
  const hidden = useBalanceHidden();
  const groups = groupByDay(orders.filter(order => !openOrder(order)).slice(0, 3), order => order.created_at, rib);
  if (!groups.length && orders.length) return null;
  return (
    <>
      <Entrance>
        <View style={styles.row}>
          <View style={styles.fill}><Copy heading>Recent orders</Copy></View>
          {groups.length ? <SectionLink label="See all" onPress={orderHistory} /> : null}
        </View>
      </Entrance>
      {groups.length ? groups.map(group => (
        <Entrance key={group.day}>
          <DateGroupCard date={rib.date(group.day)} total={hidden ? hiddenFigure : rib.money(group.items.reduce(
            (total, order) => total + (order.status === 'cancelled' ? 0 : order.total), 0,
          ))}>
            {group.items.map(order => (
              <RefreshRow key={order.number} revision={order}>
                <LedgerRow icon={Receipt} title={'Order #' + order.number}
                  meta={[order.outlet, rib.clock(Date.parse(order.created_at)).time].filter(Boolean).join(' · ')}
                  amount={hidden ? hiddenFigure : rib.money(order.total)} chip={shipmentLabel(order.status)}
                  onPress={() => openDetail(order.number)} />
              </RefreshRow>
            ))}
          </DateGroupCard>
        </Entrance>
      )) : <Entrance><EmptyState text="No orders yet." action={<Action label="Order food" onPress={orderFood} compact />} /></Entrance>}
    </>
  );
}

/** Café and hotel Home: the newest live order, how many more are on the way, an invitation to order and Order again. */
export function FoodHome({
  rib,
  home,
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
  home?: Home;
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
  const hidden = useBalanceHidden();
  const [activity, setActivity] = useState<ActivityTab | null>(null);
  const live = orders.filter(openOrder);
  const newest = live[0];
  const moreCount = live.length - 1;
  const favorites = popularDishes(rib, orders, outlet).map(([item]) => item);
  const today = rib.clock().day;
  const month = today.slice(0, 7);
  const ordersThisMonth = orders.filter(order => calendarDay(rib, order.created_at)?.slice(0, 7) === month).length;
  const mealPlan = !!(home?.plan_starts_on || home?.plan_ends_on)
    && (!home?.plan_starts_on || today >= home.plan_starts_on)
    && (!home?.plan_ends_on || today <= home.plan_ends_on);
  // Several outlets are the shelves; with one outlet its categories are.
  const shelves = outlets.length > 1
    ? outlets.map(o => ({ key: o.outlet_id, label: o.outlet, icon: o.outlet + ' ' + (o.items[0]?.category ?? ''), count: o.items.length, press: () => shopOutlet(o.outlet_id) }))
    : [...new Set(outlet?.items.map(i => i.category))].map(x => ({ key: x, label: x, icon: x, count: outlet?.items.filter(i => i.category === x).length ?? 0, press: () => shopCategory(x) }));
  return (
    <>
      {newest ? (
        <View style={styles.section}>
          <View style={styles.row}>
            <View style={styles.fill}><Copy heading>{newest.outlet || (hotel ? 'Room service' : 'Live order')}</Copy></View>
            <Action label="Track order" compact onPress={() => openDetail(newest.number)} />
          </View>
          <Ticket key={newest.number} rib={rib} order={newest} summary onPress={() => openDetail(newest.number)} />
        </View>
      ) : null}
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
      {home ? (
        hotel ? (
          <>
            <StayHub rib={rib} home={home} outlet={outlet} orders={orders} orderFood={orderFood} reorder={reorder} />
            <RequestActions rib={rib} />
          </>
        ) : (
          <>
            <Entrance>
              <Card band style={styles.section}>
                <WalletHero rib={rib} home={home} outlet={outlet} orderFood={orderFood} openActivity={setActivity} />
              </Card>
            </Entrance>
            <Figures items={[
              mealPlan ? { label: 'Meals today', value: home.plan_meals?.length ?? 0, icon: Coffee }
                : { label: 'Orders this month', value: bounded(ordersThisMonth, 10), open: orderHistory },
              { label: 'Loyalty points', value: home.points_balance == null ? '—' : hidden ? hiddenFigure : home.points_balance, icon: Star,
                open: () => setActivity('points') },
            ]} />
            {rib.profile.vertical !== 'hotel' ? <TableBookings rib={rib} home={home} /> : null}
            <HomeSpending rib={rib} home={home} orders={orders} outlet={outlet} reorder={reorder} />
            {activity ? <WalletActivitySheet rib={rib} home={home} orders={orders} initialTab={activity} close={() => setActivity(null)} /> : null}
          </>
        )
      ) : (
        <>
          <Hero rib={rib} title={hotel ? 'Room service' : 'Order food'} detail={outlet?.outlet}
            action={hotel ? 'Room service menu' : 'Order food'} onPress={orderFood} />
          <Skeleton />
        </>
      )}
      <OrderAgain rib={rib} items={favorites} reorder={reorder} />
      {shelves.length ? <Entrance><View style={styles.section}><Copy heading>{hotel ? 'Room service categories' : 'Shop by category'}</Copy>
        {/* Two to a row, like the rest of the cards: a white card with the shelf's icon on its own soft colour, its name and size. */}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {shelves.map((shelf, n) => {
            const tone = pastels[c.dark ? 'dark' : 'light'];
            return <View key={shelf.key} style={styles.shelf}><Pressable accessibilityRole="button"
              accessibilityLabel={'Shop ' + shelf.label + ', ' + shelf.count + (shelf.count === 1 ? ' item' : ' items')} onPress={shelf.press}
              style={[styles.shelfCard, { borderRadius: c.cardRadius, backgroundColor: c.paper },
                { borderWidth: 1, borderColor: c.line }, !c.dark && { ...shadow, ...c.edge }]}>
              <View style={[styles.shelfIcon, { backgroundColor: tone.fill[n % 6] }]}>
                {createElement(iconFor(shelf.icon), { size: 22, color: tone.ink[n % 6], strokeWidth: 2 })}
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text numberOfLines={2} style={{ fontSize: 14, lineHeight: 18, fontWeight: '600', color: c.ink }}>{shelf.label}</Text>
                <Text style={{ fontSize: 12, lineHeight: 16, color: c.muted }}>{shelf.count} {shelf.count === 1 ? 'item' : 'items'}</Text>
              </View>
            </Pressable></View>;
          })}
        </View>
      </View></Entrance> : null}
      {hotel ? <VenueGuide rib={rib} outlet={outlet} /> : home ? (
        <RecentOrders rib={rib} orders={orders} orderHistory={orderHistory} orderFood={orderFood} openDetail={openDetail} />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  fill: { flex: 1, gap: space.xs },
  flexText: { flexShrink: 1 },
  section: { gap: space.md },
  badge: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: space.xs, padding: space.sm },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  list: { paddingHorizontal: space.lg, paddingTop: space.md, paddingBottom: space.xl, gap: space.md },
  requestInput: { minHeight: 96, padding: space.md, textAlignVertical: 'top', borderCurve: 'continuous' },
  products: { gap: space.sm, paddingVertical: space.sm },
  product: { width: 136, gap: space.xs, padding: space.sm, borderCurve: 'continuous' },
  productIcon: { height: 88, borderRadius: space.md, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center' },
  productName: { minHeight: type.label.lineHeight * 2, fontWeight: '600' },
  shelf: { flexBasis: '45%', flexGrow: 1 },
  shelfCard: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 72, padding: space.md, borderCurve: 'continuous' },
  shelfIcon: { width: 44, height: 44, borderRadius: space.md, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center' },
});
