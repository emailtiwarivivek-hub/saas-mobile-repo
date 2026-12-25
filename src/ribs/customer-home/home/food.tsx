/** Café, restaurant and hotel: Home and the Profile figures. */
import { CountUp, Entrance, EntranceGroup, RefreshRow } from '../../../motion';
import { createElement, useCallback, useState } from 'react';
import { Check, ChevronRight, Coffee, Eye, EyeOff, Star, Wifi } from 'lucide-react-native';
import { FlatList, StyleSheet, View, type ListRenderItem } from 'react-native';
import { message } from '../../../lib/api';
import type { Home, Menu, OrderSummary, StayCharge } from '../../../lib/portal';
import { Text, TextInput } from '../../../text';
import { Action, Card, Copy, DateGroupCard, DetailSheet, EmptyState, HeroFigure, IconButton, LedgerRow, ListPage, Notice, PeriodPill, Pressable, SectionLink } from '../../../ui';
import { hiddenFigure, setBalanceHidden, space, type, useBalanceHidden, useTheme } from '../../../theme';
import { SolidBed, SolidBook, SolidCalendar, SolidFood, SolidReceipt, SolidWallet } from '../../../solid-icons';
import { TableBookings } from '../../customer-booking/view';
import { RequestActions } from '../../customer-notifications/router';
import { Figures, Section } from '../view';
import type { Item } from '../../customer-menu/interactor';
import { iconFor } from '../../customer-menu/router';
import { statusFill } from '../../../verticals';
import { openOrder, shipmentLabel, type Portal } from '../interactor';
import { BusinessArt } from './art';
import { CounterPass } from './barcode';
import { Deck, DeckPill, type DeckCard } from './deck';
import { StatusPill, type ParcelIcon } from './parcels';
import { dayDiff, bounded, groupByDay } from './shared';
import { SoftBarChart } from './chart';
import { ordersThisMonth, popularDishes, spending, SpendingInsightsSheet, type SpendPeriod } from './insights';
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
  const checkOut = calendarDay(rib, stay?.check_out);
  const nights = checkOut ? dayDiff(checkOut, today) : undefined;
  return (
    <>
      <Figures items={hotel ? [
        typeof nights === 'number' && { label: 'Stay', value: nights, unit: nights === 1 ? 'night left' : 'nights left', detail: <Copy>Room {stay!.room} · Check-out {rib.date(stay!.check_out!)}</Copy> },
        stay && { label: 'Bill so far', value: hidden ? hiddenFigure : <CountUp amount={stay.bill} format={rib.shortMoney}/>, a11yValue: money(stay.bill), detail: <><Copy>Room {stay.room} · {money(stay.bill)}</Copy>{!!stay.room_total && <Copy>Room nights so far · {money(stay.room_total)}</Copy>}<Section title="Stay charges" rows={rows(home.stay_charges?.filter(charge => charge.stay_id === stay.id))} /></> },
        home.room_orders && { label: 'Room orders', value: bounded(home.room_orders.length,10), open: orderHistory },
      ] : [
        balance != null && { label: 'Wallet', value: hidden ? hiddenFigure : <CountUp amount={balance} format={rib.shortMoney}/>, a11yValue: money(balance),
          detail: <Copy>{money(balance)}{payment ? ' · ' + payment + ' at ' + (outlet?.outlet ?? rib.profile.business) : ''}</Copy> },
        home.points_balance != null && { label: 'Points', value: hidden ? hiddenFigure : home.points_balance, detail: <Copy>{hidden ? hiddenFigure : home.points_balance} points at {rib.profile.business}</Copy> },
        orders.length > 0 && { label: 'Orders this month', value: ordersThisMonth(rib, orders), open: orderHistory },
      ]} />
      {hotel && <Section title="Stay charges" rows={rows(home.stay_charges?.filter(charge => !stay || charge.stay_id !== stay.id))} />}
      {hotel && <Section title="Upcoming stays" rows={home.stays?.filter(s => s.status === 'upcoming').map(s => (
        <Copy key={s.id}>
          Room {s.room} · {rib.timestamp(s.check_in)}{s.check_out ? ' — ' + (s.check_out.length === 10 ? rib.date(s.check_out) : rib.timestamp(s.check_out)) : ''}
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
  return countdown;
}

function guideIconFor(title: string): ParcelIcon {
  if (/wi-?fi|internet|network/i.test(title)) return Wifi;
  if (/breakfast|dining|meal|restaurant|cafe|coffee|bar/i.test(title)) return Coffee;
  if (/hour|time|check-?in|check-?out|schedule/i.test(title)) return SolidCalendar;
  return SolidBook;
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

const chargeKey = (charge: StayCharge) => String(charge.number);

/** Gallery ledger leader: dotted rule running from a name to its figure. */
function Leader() {
  const c = useTheme();
  return <View accessible={false} style={[styles.leader, { borderColor: c.line }]} />;
}

function StayChargesSheet({ rib, stay, charges, close }: {
  rib: Portal; stay: Stay; charges: StayCharge[]; close: () => void;
}) {
  const c = useTheme();
  const hidden = useBalanceHidden();
  const renderCharge = useCallback<ListRenderItem<StayCharge>>(({ item }) => (
    <Entrance>
      <LedgerRow
        icon={<SolidReceipt size={18} color={c.muted} />}
        title={'Charge #' + item.number}
        meta={parseTimestamp(item.created_at) === null ? undefined : rib.timestamp(item.created_at)}
        amount={hidden ? hiddenFigure : rib.money(item.amount)}
      />
    </Entrance>
  ), [c.muted, hidden, rib]);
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
              {stay.room_total ? <Copy muted>{'Includes ' + (hidden ? hiddenFigure : rib.money(stay.room_total)) + ' for room nights so far'}</Copy> : null}
            </Card></Entrance>
          }
          ListEmptyComponent={<EmptyState text="No food charged to your room yet." />}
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
                    style={[type.text, styles.requestInput, { backgroundColor: c.tile, ...c.edge, color: c.ink, borderRadius: c.cardRadius }]}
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

function calendarDay(rib: Portal, value?: string | null) {
  if (value?.length === 10) return value;
  const at = parseTimestamp(value);
  return at === null ? undefined : rib.clock(at).day;
}

function VenueGuide({ outlet }: { outlet?: Menu['outlets'][number] }) {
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
                  <View style={[styles.squareTile, { backgroundColor: c.tile, ...c.edge }]}>
                    {createElement(guideIconFor(title), { size: 20, color: c.primary })}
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
        // Daily/monthly spend reads as bars: a line turns sparse days into cliff spikes.
        <SoftBarChart key={period} title={title} bars={bars} period={label} onPeriod={folio ? undefined : togglePeriod}
          lowerIsBetter formatChange={rib.money} />
      )}
      <Entrance><Action label="Insights ›" onPress={() => setInsights(true)} compact /></Entrance>
      {insights ? <SpendingInsightsSheet rib={rib} home={home} orders={orders} outlet={outlet} folio={folio}
        initialPeriod={period} reorder={reorder} close={() => setInsights(false)} /> : null}
    </>
  );
}

function OrderAgain({ rib, items, reorder }: { rib: Portal; items: Item[]; reorder: (item: Item) => void }) {
  const c = useTheme();
  if (!items.length) return null;
  return (
    <Entrance>
      <View style={styles.section}>
        <Copy heading>Order again</Copy>
        <Card style={styles.ledgerCard}>
          {items.map((item, index) => (
            <View key={item.id} style={index > 0 ? { borderTopWidth: 1, borderTopColor: c.line } : undefined}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={'Order ' + item.name + ' again, ' + rib.money(item.price)}
                onPress={() => reorder(item)}
                style={styles.ledgerRow}
              >
                <View style={[styles.squareTile, { backgroundColor: c.tile, ...c.edge }]}>
                  {createElement(iconFor(item.category + ' ' + item.name), { size: 20, color: c.primary })}
                </View>
                <Text numberOfLines={2} style={[type.label, styles.ledgerName, { color: c.ink }]}>{item.name}</Text>
                <Leader />
                <Text numberOfLines={1} style={[type.label, type.mono, { fontWeight: '600', color: c.ink }]}>{rib.money(item.price)}</Text>
                <Text style={[type.label, { fontWeight: '600', color: c.primary }]}>{item.groups.length ? 'Choose' : 'ADD'}</Text>
              </Pressable>
            </View>
          ))}
        </Card>
      </View>
    </Entrance>
  );
}

function RecentOrders({ rib, orders, orderHistory, orderFood, openDetail, orderLabel = 'Order food' }: {
  rib: Portal; orders: OrderSummary[]; orderHistory: () => void; orderFood: () => void; openDetail: (number: number) => void;
  orderLabel?: string;
}) {
  const c = useTheme();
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
                <LedgerRow icon={<SolidReceipt size={18} color={c.primary} />} title={'Order #' + order.number}
                  meta={[order.outlet, rib.clock(Date.parse(order.created_at)).time].filter(Boolean).join(' · ')}
                  amount={hidden ? hiddenFigure : rib.money(order.total)} chip={shipmentLabel(order.status)} chipTone={statusFill(order.status)}
                  onPress={() => openDetail(order.number)} />
              </RefreshRow>
            ))}
          </DateGroupCard>
        </Entrance>
      )) : <Entrance><EmptyState text="No orders yet." action={<Action label={orderLabel} onPress={orderFood} compact />} /></Entrance>}
    </>
  );
}

function stayCard(rib: Portal, stay: Stay, status: string, open?: () => void): DeckCard {
  const date = (value?: string | null) => {
    const day = calendarDay(rib, value);
    return day ? rib.date(day) : '—';
  };
  return {
    id: 'stay-' + stay.id,
    title: stay.room?.trim() ? 'Room ' + stay.room.trim() : stay.status === 'current' ? 'Current stay' : 'Upcoming stay',
    icon: SolidBed,
    status,
    pill: <DeckPill label={status} />,
    stops: [{ caption: 'Check-in', place: date(stay.check_in) }, { caption: 'Check-out', place: date(stay.check_out) }],
    ...(open ? { open } : {}),
    revision: stay,
  };
}

/** Hotel stay as the gallery's key card, from real stay data only: room, check-in/out and bill. No key/QR is claimed. */
function StayKeyCard({ rib, stay, hidden, open }: { rib: Portal; stay: Stay; hidden: boolean; open: () => void }) {
  const c = useTheme();
  const date = (value?: string | null) => {
    const day = calendarDay(rib, value);
    return day ? rib.date(day) : '—';
  };
  const room = stay.room?.trim();
  const countdown = checkoutSummary(rib, stay.check_out) ?? 'Current stay';
  const bill = hidden ? hiddenFigure : rib.money(stay.bill);
  const ledger = (label: string, value: string, strong = false) => (
    <View style={styles.keyLedgerRow}>
      <Text style={[type.label, { fontWeight: '400', color: c.muted }]}>{label}</Text>
      <Leader />
      <Text numberOfLines={1} style={[type.label, type.mono, { fontWeight: strong ? '600' : '500', color: c.ink }]}>{value}</Text>
    </View>
  );
  return (
    <Entrance>
      <View style={[styles.row, { minHeight: 44, marginBottom: space.sm }]}>
        <Text accessibilityRole="header" style={[c.heading, styles.fill, { color: c.ink }]}>My stay</Text>
        <BalanceEye hidden={hidden} />
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={[room ? 'Room ' + room : 'Current stay', countdown, 'Check-in ' + date(stay.check_in),
          'Check-out ' + date(stay.check_out), 'Bill so far ' + bill, 'View stay charges'].join(', ')}
        onPress={open}
      >
        <Card style={styles.keyCard}>
          {/* The Blade cut on the focal card, page-coloured so it reads in both modes. */}
          <View pointerEvents="none" accessible={false} style={[styles.bladeCut, { backgroundColor: c.page }]} />
          <View style={[styles.row, { justifyContent: 'flex-end' }]}>
            <View style={[styles.keyPill, { borderColor: c.line }]}>
              <View style={[styles.keyDot, { backgroundColor: c.success }]} />
              <Text numberOfLines={1} style={[type.label, { fontWeight: '500', color: c.ink }]}>{countdown}</Text>
            </View>
          </View>
          <View style={styles.keyRoomRow}>
            <View style={[styles.squareTile, { backgroundColor: c.tile, ...c.edge }]}>
              <SolidBed size={20} color={c.primary} />
            </View>
            <View style={styles.fill}>
              <Text style={[type.label, { fontWeight: '400', color: c.muted }]}>{room ? 'Room' : 'Stay'}</Text>
              <Text numberOfLines={1} style={[type.mono, styles.keyRoom, { color: c.ink }]}>{room || 'Current stay'}</Text>
            </View>
          </View>
          <View style={[styles.keyLedger, { borderTopColor: c.line }]}>
            {ledger('Check-in', date(stay.check_in))}
            {ledger('Check-out', date(stay.check_out))}
            {ledger('Bill so far', bill, true)}
          </View>
          <Text style={[type.label, { fontWeight: '600', color: c.primary }]}>View stay charges ›</Text>
        </Card>
      </Pressable>
    </Entrance>
  );
}

export function FoodHome({
  rib,
  home,
  orders,
  outlet,
  orderFood,
  orderHistory,
  openDetail,
  openPass,
  hotel,
  reorder,
  shopCategory,
  outlets,
  shopOutlet,
}: {
  rib: Portal;
  home: Home;
  orders: OrderSummary[];
  outlet?: Menu['outlets'][number];
  outlets: Menu['outlets'];
  shopOutlet: (id: string) => void;
  orderFood: () => void;
  orderHistory: () => void;
  shopCategory: (category: string) => void;
  openDetail: (number: number) => void;
  openPass: () => void;
  hotel: boolean;
  reorder: (item: Item) => void;
}) {
  const c = useTheme();
  const hidden = useBalanceHidden();
  const [activity, setActivity] = useState<ActivityTab | null>(null);
  const [staySheet, setStaySheet] = useState<'charges' | 'housekeeping' | null>(null);
  const viewCharges = () => setStaySheet('charges');
  const walletActivity = () => setActivity('wallet');
  const live = orders.filter(openOrder);
  const favorites = popularDishes(rib, orders, outlet).map(([item]) => item);
  const today = rib.clock().day;
  const month = today.slice(0, 7);
  const mealPlan = !!(home.plan_starts_on || home.plan_ends_on)
    && (!home.plan_starts_on || today >= home.plan_starts_on)
    && (!home.plan_ends_on || today <= home.plan_ends_on);
  const stay = hotel ? home.stays?.find(s => s.status === 'current') : undefined;
  const upcoming = hotel ? (home.stays ?? []).filter(s => s.status === 'upcoming')
    .sort((a, b) => (parseTimestamp(a.check_in) ?? Infinity) - (parseTimestamp(b.check_in) ?? Infinity)) : [];
  const charges = stay ? (home.stay_charges ?? []).filter(charge => charge.stay_id === stay.id)
    .sort((a, b) => (parseTimestamp(b.created_at) ?? 0) - (parseTimestamp(a.created_at) ?? 0)) : [];
  const checkOut = calendarDay(rib, stay?.check_out);
  const balance = home.wallet_balance;
  const figure = balance ?? home.spend_by_month?.find(entry => entry.month === month)?.amount;
  const points = home.points_balance;
  const pointsLabel = points == null ? undefined : hidden ? hiddenFigure : points + ' pts';
  const payment = outlet ? outlet.payment_mode === 'account' ? 'Charged to account' : 'Pay at counter' : undefined;
  const hasWalletCard = !hotel && (live.length > 0 || figure != null || points != null);
  const cards: DeckCard[] = live.slice(0, 3).map(order => {
    const status = shipmentLabel(order.status);
    const placed = parseTimestamp(order.created_at);
    const at = placed === null ? undefined : rib.clock(placed);
    const count = (order.items ?? []).reduce((sum, item) => sum + item.qty, 0);
    return {
      id: 'order-' + order.number,
      title: 'Order #' + order.number,
      icon: SolidReceipt,
      status,
      pill: <StatusPill status={order.status} variant="outline" />,
      stops: [
        { caption: order.outlet || undefined, place: !at ? '—' : at.day === today ? at.time : rib.date(at.day) },
        { caption: count + (count === 1 ? ' item' : ' items'), place: hidden ? hiddenFigure : rib.money(order.total) },
      ],
      open: () => openDetail(order.number),
      revision: order,
    };
  });
  cards.push(...upcoming.map(s => stayCard(rib, s, 'Upcoming')));
  if (hasWalletCard) cards.push({
    id: 'wallet',
    title: balance == null ? 'Spending this month' : 'Wallet balance',
    icon: SolidWallet,
    status: pointsLabel,
    pill: pointsLabel ? <DeckPill label={pointsLabel} /> : undefined,
    stops: [
      { caption: payment, place: figure == null ? '—' : hidden ? hiddenFigure : rib.shortMoney(figure) },
      { caption: 'Loyalty points', place: pointsLabel ?? '—' },
    ],
    plain: true,
    open: walletActivity,
  });
  // Several outlets are the shelves; with one outlet its categories are.
  const shelves = outlets.length > 1
    ? outlets.map(o => ({ key: o.outlet_id, label: o.outlet, icon: o.outlet + ' ' + (o.items[0]?.category ?? ''), count: o.items.length, press: () => shopOutlet(o.outlet_id) }))
    : [...new Set(outlet?.items.map(i => i.category))].map(x => ({ key: x, label: x, icon: x, count: outlet?.items.filter(i => i.category === x).length ?? 0, press: () => shopCategory(x) }));
  const restaurant = rib.profile.vertical === 'restaurant';
  const cafeteria = rib.profile.vertical === 'cafeteria';
  const orderLabel = hotel ? 'Room service' : restaurant ? 'Order from menu' : 'Order food';
  // Real secondary data for the shortcut tiles: the selected outlet and whether it is
  // open, and the wallet balance/points (masked whole when balances are hidden).
  const orderDetail = outlet ? outlet.outlet + ' · ' + (outlet.open ? 'Open' : 'Closed') : undefined;
  const walletDetail = hidden
    ? balance != null || points != null ? hiddenFigure : undefined
    : [balance != null ? rib.shortMoney(balance) : null, pointsLabel].filter(Boolean).join(' · ') || undefined;
  const requestActions = (
    <RequestActions rib={rib} first={[
      { label: orderLabel, detail: orderDetail, icon: SolidFood, onPress: orderFood },
      ...(stay ? [{ label: 'Towels & cleaning', icon: SolidBed, onPress: () => setStaySheet('housekeeping') }] : []),
      ...(hotel ? [] : [{ label: 'Wallet activity', detail: walletDetail, icon: SolidWallet, onPress: walletActivity }]),
    ]} />
  );
  // A restaurant leads with its table booking, right after live orders/shortcuts and
  // before the pass, figures and spending; a café keeps booking below the figures and
  // instead leads with order-ahead (order again + categories) after the pass.
  const tableBookings = !hotel && rib.profile.vertical !== 'hotel' ? <TableBookings rib={rib} home={home} /> : null;
  const orderAgain = <OrderAgain rib={rib} items={favorites} reorder={reorder} />;
  const shelvesSection = shelves.length ? <Entrance><View style={styles.section}><Copy heading>{hotel ? 'Room service categories' : 'Shop by category'}</Copy>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {shelves.map(shelf => (
        <View key={shelf.key} style={styles.shelf}><Pressable accessibilityRole="button"
          accessibilityLabel={'Shop ' + shelf.label + ', ' + shelf.count + (shelf.count === 1 ? ' item' : ' items')} onPress={shelf.press}
          style={[styles.shelfCard, { borderRadius: c.cardRadius, backgroundColor: c.paper, ...c.edge }]}>
          <View style={[styles.squareTile, { backgroundColor: c.tile, ...c.edge }]}>
            {createElement(iconFor(shelf.icon), { size: 22, color: c.primary })}
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text numberOfLines={2} style={{ fontSize: 14, lineHeight: 18, fontWeight: '600', color: c.ink }}>{shelf.label}</Text>
            <Text style={[type.mono, { fontSize: 12, lineHeight: 16, color: c.muted }]}>{shelf.count} {shelf.count === 1 ? 'item' : 'items'}</Text>
          </View>
        </Pressable></View>
      ))}
    </View>
  </View></Entrance> : null;
  // The stay key card already leads for a current stay, so an empty deck adds nothing then.
  const deckSection = hotel && stay && !cards.length ? null : (
    <Entrance>
      <View style={[styles.row, { minHeight: 44, marginBottom: space.sm }]}>
        <Text accessibilityRole="header" style={[c.heading, styles.fill, { color: c.ink }]}>
          {live.length ? `Active orders (${live.length})` : hotel ? stay ? 'Upcoming stay' : 'My stay' : 'My wallet'}
        </Text>
        {live.length ? <SectionLink label="View all" onPress={orderHistory} /> : null}
        {!stay && (!hotel || live.length > 0) ? <BalanceEye hidden={hidden} /> : null}
      </View>
      {cards.length ? <Deck layout={rib.config.layout} noun={hotel ? 'stay or order' : 'order or wallet card'} cards={cards} /> : (
        <Card style={styles.row}>
          <BusinessArt layout={rib.config.layout} width={96} />
          <View style={styles.fill}>
            <Copy heading>{hotel ? 'No stay or order in progress' : 'Spending this month'}</Copy>
            <Copy muted>{hotel ? outlet?.outlet || rib.profile.business : 'No wallet activity yet.'}</Copy>
          </View>
        </Card>
      )}
    </Entrance>
  );
  // Gallery order: a live order (or the stay key card) leads; shortcuts follow. Otherwise shortcuts lead as before.
  const leadsWithStatus = live.length > 0 || !!stay;
  return (
    <>
      {stay ? <StayKeyCard rib={rib} stay={stay} hidden={hidden} open={viewCharges} /> : null}
      {leadsWithStatus ? <>{deckSection}{requestActions}</> : <>{requestActions}{deckSection}</>}
      {restaurant ? tableBookings : null}
      <CounterPass code={home.personal_info?.code} open={openPass} />
      {cafeteria ? <>{orderAgain}{shelvesSection}</> : null}
      {hotel ? stay && (
        <>
          <Figures items={[
            { label: 'Nights left', value: checkOut ? dayDiff(checkOut, today) : '—', icon: SolidBed },
            { label: 'Bill so far', value: hidden ? hiddenFigure : <CountUp amount={stay.bill} format={rib.shortMoney} />,
              a11yValue: hidden ? hiddenFigure : rib.money(stay.bill), caption: 'Settle at front desk at check-out.',
              icon: SolidReceipt, open: viewCharges },
          ]} />
          <Entrance><Card>
            <LedgerRow title="Stay charges" icon={<SolidReceipt size={18} color={c.primary} />}
              meta={outlet?.site || outlet?.outlet || rib.profile.business} amount={String(charges.length)} onPress={viewCharges} />
          </Card></Entrance>
          <HomeSpending rib={rib} home={home} orders={orders} outlet={outlet} reorder={reorder}
            folio={{ charges, startsOn: calendarDay(rib, stay.check_in) ?? '' }} />
          {staySheet === 'charges' ? <StayChargesSheet rib={rib} stay={stay} charges={charges} close={() => setStaySheet(null)} /> : null}
        </>
      ) : (
        <>
          {!hasWalletCard && payment ? <Entrance><Card><Copy muted>{payment}</Copy></Card></Entrance> : null}
          <Figures items={[
            mealPlan ? { label: 'Meals today', value: home.plan_meals?.length ?? 0, icon: SolidFood }
              : { label: 'Orders this month', value: ordersThisMonth(rib, orders), open: orderHistory },
            { label: 'Loyalty points', value: points == null ? '—' : hidden ? hiddenFigure : points, icon: Star,
              open: () => setActivity('points') },
          ]} />
          {restaurant ? null : tableBookings}
          <HomeSpending rib={rib} home={home} orders={orders} outlet={outlet} reorder={reorder} />
          {activity ? <WalletActivitySheet rib={rib} home={home} orders={orders} initialTab={activity} close={() => setActivity(null)} /> : null}
        </>
      )}
      {staySheet === 'housekeeping' ? <HousekeepingSheet rib={rib} close={() => setStaySheet(null)} /> : null}
      {cafeteria ? null : <>{orderAgain}{shelvesSection}</>}
      {hotel ? <VenueGuide outlet={outlet} /> : (
        <RecentOrders rib={rib} orders={orders} orderHistory={orderHistory} orderFood={orderFood} openDetail={openDetail} orderLabel={orderLabel} />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  fill: { flex: 1, gap: space.xs },
  flexText: { flexShrink: 1 },
  section: { gap: space.md },
  list: { paddingHorizontal: space.lg, paddingTop: space.md, paddingBottom: space.xl, gap: space.md },
  requestInput: { minHeight: 96, padding: space.md, textAlignVertical: 'top', borderCurve: 'continuous' },
  leader: { flex: 1, minWidth: space.md, borderBottomWidth: 1, borderStyle: 'dotted', alignSelf: 'flex-end', marginBottom: 5 },
  ledgerCard: { gap: 0, paddingVertical: space.xs },
  ledgerRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56, paddingVertical: space.sm },
  ledgerName: { flexShrink: 1, fontWeight: '600' },
  keyCard: { overflow: 'hidden', gap: space.md },
  bladeCut: { position: 'absolute', top: -21, right: -21, width: 42, height: 42, transform: [{ rotate: '45deg' }] },
  keyPill: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1, minHeight: 32, paddingHorizontal: space.md, borderWidth: 0, borderRadius: 999 },
  keyDot: { width: 8, height: 8, borderRadius: 4 },
  keyRoomRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  keyRoom: { fontSize: 40, lineHeight: 44, fontWeight: '600', letterSpacing: -0.8 },
  keyLedger: { gap: space.xs, borderTopWidth: 1, borderStyle: 'dashed', paddingTop: space.md },
  keyLedgerRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 28 },
  shelf: { flexBasis: '45%', flexGrow: 1 },
  shelfCard: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 72, padding: space.md, borderCurve: 'continuous' },
  squareTile: { width: 44, height: 44, borderRadius: 8, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center' },
});
