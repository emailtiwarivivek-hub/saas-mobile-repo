/** Café, restaurant and hotel: Home and the Profile figures. */
import { Entrance, CountUp } from '../../../motion';
import { createElement, useState } from 'react';
import { BedDouble, BookOpen, CalendarClock, ChevronRight, Clock, Coffee, Receipt, Wifi } from 'lucide-react-native';
import { ScrollView, View } from 'react-native';
import { Text } from '../../../text';
import type { Home, Menu, OrderSummary, StayCharge } from '../../../lib/portal';
import { Pressable, Card, Copy, DetailSheet, ListPage } from '../../../ui';
import { shadow, space, type, useTheme } from '../../../theme';
import { Ticket } from '../../customer-orders/router';
import { Figures, Hero, Section } from '../view';
import type { Item } from '../../customer-menu/interactor';
import { iconFor } from '../../customer-menu/router';
import { pastels } from '../../../verticals';
import { openOrder, type Portal } from '../interactor';
import { dayDiff, bounded, chargeRows } from './shared';
import { SpendChart } from './chart';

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
  const out = rib.clock(outMs);
  const days = Math.round((Date.parse(out.day) - Date.parse(now.day)) / 86400000);
  const date = rib.date(checkOut);
  const passed = nowMs >= outMs;
  let countdown: string;
  if (passed) countdown = `Check-out passed · ${date}`;
  else if (days > 1) countdown = `Check-out in ${days} days`;
  else if (days === 1) countdown = `Check-out tomorrow at ${out.time}`;
  else countdown = `Check-out today at ${out.time}`;
  return { date, days, passed, countdown };
}

function guideIconFor(title: string) {
  if (/wi-?fi|internet|network/i.test(title)) return Wifi;
  if (/breakfast|dining|meal|restaurant|cafe|coffee|bar/i.test(title)) return Coffee;
  if (/hour|time|check-?in|check-?out|schedule/i.test(title)) return Clock;
  return BookOpen;
}

function StayBandBody({
  rib,
  stay,
  place,
  folio,
  chargeCount,
  onViewCharges,
}: {
  rib: Portal;
  stay: Stay;
  place: string;
  folio: number;
  chargeCount: number;
  onViewCharges: () => void;
}) {
  const c = useTheme();
  const roomTitle = stay.room?.trim() ? 'Room ' + stay.room.trim() : 'Current stay';
  const checkout = checkoutSummary(rib, stay.check_out);
  const checkInDate = parseTimestamp(stay.check_in) !== null ? rib.date(stay.check_in) : null;
  const folioLabel = chargeCount > 0 ? `Live folio · ${chargeCount} ${chargeCount === 1 ? 'charge' : 'charges'}` : 'Live folio';
  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <View style={{ width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c.tile, ...c.edge }}>
          <BedDouble size={20} color={c.ink} strokeWidth={1.75} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text numberOfLines={1} style={[type.label, { color: c.muted }]}>{place}</Text>
          <Text accessibilityRole="header" numberOfLines={1} style={{ fontSize: 22, lineHeight: 28, fontWeight: '600', letterSpacing: -0.4, color: c.ink }}>
            {roomTitle}
          </Text>
        </View>
      </View>
      {checkout ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: space.sm, paddingHorizontal: space.md, paddingVertical: space.sm, borderRadius: 12, backgroundColor: c.tile, ...c.edge }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, flexShrink: 1 }}>
            <Clock size={15} color={c.ink} strokeWidth={2} />
            <Text style={[type.label, type.mono, { color: c.ink, fontWeight: '600', flexShrink: 1 }]}>
              {checkout.countdown}
            </Text>
          </View>
          {!checkout.passed ? (
            <Text style={[type.label, type.mono, { color: c.muted }]}>{checkout.date}</Text>
          ) : null}
        </View>
      ) : checkInDate ? (
        <Text style={[type.label, { color: c.muted }]}>Checked in {checkInDate}</Text>
      ) : null}
      <View style={{ height: 1, backgroundColor: c.line, marginVertical: space.xs }} />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${folioLabel}, ${rib.money(folio)}. View charges`}
        onPress={onViewCharges}
        style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md, minHeight: 44 }}
      >
        <View style={{ flex: 1, gap: 2 }}>
          <Text numberOfLines={1} style={[type.label, { color: c.muted }]}>{folioLabel}</Text>
          <Text numberOfLines={1} adjustsFontSizeToFit style={[type.mono, { fontSize: 22, lineHeight: 28, fontWeight: '700', letterSpacing: -0.3, color: c.ink }]}>
            <CountUp amount={folio} format={rib.money} />
          </Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs, paddingHorizontal: space.md, paddingVertical: space.sm, borderRadius: 999, backgroundColor: c.tile, ...c.edge }}>
          <Receipt size={15} color={c.ink} strokeWidth={2} />
          <Text style={[type.label, { color: c.ink, fontWeight: '600' }]}>View charges</Text>
          <ChevronRight size={16} color={c.ink} />
        </View>
      </Pressable>
    </>
  );
}

function StayHub({ rib, home, outlet }: { rib: Portal; home: Home; outlet?: Menu['outlets'][number] }) {
  const c = useTheme();
  const [chargesOpen, setChargesOpen] = useState(false);
  const stays = home.stays ?? [];
  const currentStay = stays.find((s) => s.status === 'current');
  const upcomingStays = stays
    .filter((s) => s.status === 'upcoming')
    .sort((a, b) => (parseTimestamp(a.check_in) ?? Infinity) - (parseTimestamp(b.check_in) ?? Infinity));
  const stayCharges: StayCharge[] = currentStay
    ? (home.stay_charges ?? [])
        .filter((ch) => ch.stay_id === currentStay.id)
        .sort((a, b) => (parseTimestamp(b.created_at) ?? 0) - (parseTimestamp(a.created_at) ?? 0))
    : [];
  // The server's running bill for the stay (account orders since check-in, or the settled amount).
  const folio = currentStay?.bill ?? 0;
  const place =
    [outlet?.site, outlet?.outlet]
      .map((part) => part?.trim())
      .filter((part, i, arr): part is string => !!part && arr.indexOf(part) === i)
      .join(' · ') || rib.profile.business;
  const nextUpcoming = upcomingStays[0];
  const upcomingDate = nextUpcoming && parseTimestamp(nextUpcoming.check_in) !== null ? rib.date(nextUpcoming.check_in) : null;
  const upcomingLine = nextUpcoming
    ? [
        'Upcoming stay',
        nextUpcoming.room?.trim() ? 'Room ' + nextUpcoming.room.trim() : null,
        upcomingDate,
      ]
        .filter(Boolean)
        .join(' · ') + (upcomingStays.length > 1 ? ` (+${upcomingStays.length - 1} more)` : '')
    : null;

  if (!currentStay && !upcomingLine) return null;

  return (
    <>
      {currentStay ? (
        <Entrance>
          <Card style={{ gap: space.md }}>
            <StayBandBody
              rib={rib}
              stay={currentStay}
              place={place}
              folio={folio}
              chargeCount={stayCharges.length}
              onViewCharges={() => setChargesOpen(true)}
            />
          </Card>
        </Entrance>
      ) : null}
      {!currentStay && upcomingLine ? (
        <Entrance>
          <Card style={{ paddingVertical: space.md }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <View style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: c.dark ? rib.config.accent : rib.config.tint }}>
                <CalendarClock size={16} color={c.dark ? rib.config.tint : rib.config.accent} strokeWidth={2} />
              </View>
              <Text numberOfLines={1} style={[type.label, type.mono, { flex: 1, fontSize: 14, color: c.ink }]}>
                {upcomingLine}
              </Text>
            </View>
          </Card>
        </Entrance>
      ) : null}
      {chargesOpen && currentStay ? (
        <DetailSheet close={() => setChargesOpen(false)}>
          <ListPage>
            <Copy heading>Stay charges</Copy>
            <Copy muted>
              {[
                currentStay.room?.trim() ? 'Room ' + currentStay.room.trim() : 'Current stay',
                rib.money(folio),
              ].join(' · ')}
            </Copy>
            <Card style={{ gap: 0, paddingVertical: space.sm }}>
              {stayCharges.length > 0 ? (
                stayCharges.map((charge, i) => {
                  const amount = typeof charge.amount === 'number' && Number.isFinite(charge.amount) ? charge.amount : 0;
                  const dateLabel = parseTimestamp(charge.created_at) !== null ? rib.timestamp(charge.created_at) : null;
                  return (
                    <View
                      key={`${charge.stay_id}-${charge.number}-${i}`}
                      style={[
                        { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md, paddingVertical: space.sm, minHeight: 44 },
                        i > 0 ? { borderTopWidth: 1, borderTopColor: c.line } : undefined,
                      ]}
                    >
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text style={[type.mono, { fontSize: 15, lineHeight: 20, fontWeight: '600', color: c.ink }]}>
                          #{charge.number}
                        </Text>
                        {dateLabel ? (
                          <Text style={[type.label, type.mono, { color: c.muted }]}>{dateLabel}</Text>
                        ) : null}
                      </View>
                      <Text style={[type.mono, { fontSize: 15, lineHeight: 20, fontWeight: '600', color: c.ink }]}>
                        {rib.money(amount)}
                      </Text>
                    </View>
                  );
                })
              ) : (
                <View style={{ paddingVertical: space.sm }}>
                  <Copy muted>No charges posted yet.</Copy>
                </View>
              )}
            </Card>
          </ListPage>
        </DetailSheet>
      ) : null}
    </>
  );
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
                  <View style={{ width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: c.tile, ...c.edge }}>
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
      {hotel && home ? <StayHub rib={rib} home={home} outlet={outlet} /> : null}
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
      {hotel ? <VenueGuide rib={rib} outlet={outlet} /> : null}
      {!!favorites.length && <Entrance><Text style={[sectionTitle, { color: c.ink }]}>Order again</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 8 }}>
          {favorites.map(item => <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={'Order ' + item.name + ' again, ' + rib.money(item.price)} onPress={() => reorder(item)}
            style={{ width: 128, gap: 4, padding: 8, borderRadius: 16, borderWidth: 1, borderColor: c.line, backgroundColor: c.paper, ...(c.dark ? null : shadow) }}>
            <View style={{ height: 88, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c.tile, ...c.edge }}>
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
      {!hotel && <SpendChart rib={rib} months={home?.spend_by_month} />}
      {!!shelves.length && <Entrance><Text style={[sectionTitle, { color: c.ink, marginBottom: 8 }]}>Shop by category</Text>
        {/* Two to a row, like the rest of the cards: a white card with the shelf's icon on its own soft colour, its name and size. */}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {shelves.map((shelf, n) => {
            const tone = pastels[c.dark ? 'dark' : 'light'];
            return <View key={shelf.label} style={{ flexBasis: '45%', flexGrow: 1 }}><Pressable accessibilityRole="button"
              accessibilityLabel={'Shop ' + shelf.label + ', ' + shelf.count + (shelf.count === 1 ? ' item' : ' items')} onPress={shelf.press}
              style={[{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 72, padding: 12, borderRadius: c.cardRadius, backgroundColor: c.paper },
                c.dark ? { borderWidth: 1, borderColor: c.line } : { ...shadow, ...c.edge }]}>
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
