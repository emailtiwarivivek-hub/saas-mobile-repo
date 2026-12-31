import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, BackHandler, StyleSheet, useWindowDimensions, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '../../text';
import { useQuery } from '@tanstack/react-query';
import { QrCode } from '../../icons';
import { Action, BadgeIconButton, EmptyState, Pressable, SuccessMoment, Card, Copy, ListPage, Notice, PillTabBar, Skeleton } from '../../ui';
import { SolidBell } from '../../solid-icons';
import { BusinessStyle, hiddenFigure, space, useBalanceHidden, useTheme } from '../../theme';
import { EntranceGroup, Entrance, TabContent, useTransition } from '../../motion';
import { message } from '../../lib/api';
import type { OrderSummary } from '../../lib/portal';
import { useTab } from '../../lib/tab';
import { openWebPage } from '../../lib/web';
import { showToast } from '../../toast';
import { tabLabel, type Tab } from '../../verticals';
import { useAppActive, useStore } from '../core';
import { CustomerProfileRouter } from '../customer-profile/router';
import { CustomerNotificationsSheet, useCustomerNotifications, type NotificationsTab } from '../customer-notifications/router';
import { CustomerMenuRouter } from '../customer-menu/router';
import { isItemInPeriod, resolveMealPeriod, type Item, type MenuInteractor } from '../customer-menu/interactor';
import { CustomerOrdersRouter } from '../customer-orders/router';
import { CustomerPassSheet } from '../customer-pass/router';
import { CustomerClassesRouter } from '../customer-classes/router';
import { NoticesCard } from '../customer-notices/view';
import { BusinessArt } from './home/art';
import Svg, { Circle, Ellipse } from 'react-native-svg';
import { ReminderSync } from '../customer-reminders/sync';
import type { buildCustomerHome } from './builder';
import { openOrder, ordersOf, shipmentLabel } from './interactor';
import { usePaymentLink } from './home/pay';
import { FoodFigures, FoodHome, orderedNames } from './home/food';
import { GymHome } from './home/gym';
import { FeesRouter, SchoolHome, TimetableRouter } from './home/school';
import { HospitalHome } from './home/hospital';
import { ParcelsPage, ShipmentDetail, ShipmentsHome } from './home/logistics';
import type { ParcelFilter, Shipment } from './home/parcels';


export function CustomerHomeRouter({
  build,
  busy,
}: {
  build: () => { rib: ReturnType<typeof buildCustomerHome>; flow: MenuInteractor };
  busy: boolean;
}) {
  const [{ rib, flow }] = useState(build);
  const { outlet, tokens, pending } = useStore(flow);
  const hidden = useBalanceHidden();
  const [lessonDay, setLessonDay] = useState<number | null>(null);
  const [timetableVisit, setTimetableVisit] = useState(0);
  const [notificationsTab, selectNotifications] = useState<NotificationsTab | null>(null);
  const [scrolledAway, setScrolledAway] = useState(false);
  const [passOpen, setPassOpen] = useState(false);
  const [requestedItem, requestItem] = useState<Item | null>(null);
  const [requestedCategory, requestCategory] = useState<string | null>(null);
  const [requestedOrder, requestOrder] = useState<number | null>(null);
  const [requestedParcel, setRequestedParcel] = useState<Shipment | null>(null);
  const [parcelFilter, setParcelFilter] = useState<ParcelFilter>('All');
  const [receipt, setReceipt] = useState<number | null>(null);
  const [trackingError, setTrackingError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const active = useAppActive();
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const { fontScale } = useWindowDimensions();
  const { config, profile } = rib;
  const [tab, select] = useTab(config.tabs);
  const food = config.tabs.includes('Order');
  const { day } = rib.clock();
  const home = useQuery({
    queryKey: ['portal', profile.person_id, 'home'],
    queryFn: rib.home,
    enabled: active,
    refetchInterval: (query) => {
      if (!active) return false;
      if (config.refreshMs && (tab === 'Home' || tab === 'Parcels')) return config.refreshMs;
      return food && (pending || ordersOf(query.state.data).some(openOrder)) ? 10000 : false;
    },
  });
  const menu = useQuery({
    queryKey: ['portal', profile.person_id, 'menu'],
    queryFn: rib.menu,
    enabled: active && food && (tab === 'Home' || tab === 'Order' || tab === 'Orders'),
  });
  const notifications = useCustomerNotifications(rib, home.data, home.dataUpdatedAt, active, notificationsTab);
  const [minute, setMinute] = useState(() => Math.floor(Date.now() / 60000));
  useEffect(() => {
    if (!active) return;
    const needsMinute = config.liveClock || tab === 'Home' || notificationsTab !== null;
    const now = Date.now();
    const delay = needsMinute ? 60000 - (now % 60000) : rib.nextMidnight(day) - now;
    const timer = setTimeout(() => setMinute(Math.floor(Date.now() / 60000)), Math.max(1, delay));
    return () => clearTimeout(timer);
  }, [minute, config.liveClock, active, tab, notificationsTab, rib, day]);
  const previousDay = useRef(day);
  const refetchHome = home.refetch;
  useEffect(() => {
    if (active && previousDay.current !== day) {
      previousDay.current = day;
      void refetchHome();
    }
  }, [active, day, refetchHome]);
  const orders = ordersOf(home.data);
  const previous = useRef(new Map<number, string>());
  const shipmentStatuses = useRef(new Map<string, string>());
  useEffect(() => {
    if (!home.data) return;
    const latest = ordersOf(home.data);
    const shipments = home.data.shipments ?? [];
    for (const shipment of shipments) {
      const old = shipmentStatuses.current.get(shipment.track_token);
      if (old && old !== shipment.status)
        AccessibilityInfo.announceForAccessibility('Shipment ' + shipment.number + ' is ' + shipmentLabel(shipment.status));
    }
    shipmentStatuses.current = new Map(shipments.map((s) => [s.track_token, s.status]));
    for (const order of latest) {
      const status = previous.current.get(order.number);
      if (status && status !== order.status) {
        AccessibilityInfo.announceForAccessibility('Order ' + order.number + ' is ' + order.status);
      }
    }
    previous.current = new Map(latest.map((order) => [order.number, order.status]));
    if (pending && latest.some((order) => order.number === pending.number)) flow.clearPending();
  }, [home.data, pending, flow]);
  useEffect(() => {
    if (tab === 'Home') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      select('Home');
      return true;
    });
    return () => sub.remove();
  }, [tab, select]);
  const refresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        tab !== 'Order' && home.refetch(),
        food && (tab === 'Order' || tab === 'Home' || tab === 'Orders') && menu.refetch(),
        notifications.requests.refetch(),
      ]);
    } finally {
      setRefreshing(false);
    }
  };
  const payment = usePaymentLink();
  const placed = (order: { number: number; token: string }, payOnline: boolean) => {
    setReceipt(order.number);
    setTrackingError('');
    select('Home');
    void home.refetch();
    if (payOnline) void payment.open(() => rib.payOrder(order.token)).then((opened) => {
      if (!opened) showToast('Order placed, but the payment page didn’t open. Open the order to pay, or pay at the counter.', true);
    });
  };
  const selectedOutlet = menu.data?.outlets.find((o) => o.outlet_id === outlet) ?? menu.data?.outlets[0];
  const reorderOrder = (order: OrderSummary) => {
    if (flow.snapshot().busy) return;
    if (!menu.data) {
      showToast('Menu is still loading, try again in a moment', true);
      return;
    }
    const target = order.outlet
      ? menu.data.outlets.find((o) => o.outlet === order.outlet)
      : selectedOutlet;
    if (!target) {
      if (order.outlet) showToast('That outlet is no longer taking orders', true);
      return;
    }
    flow.outlet(target.outlet_id);
    const byId = new Map(target.items.map((item) => [item.id, item]));
    const period = resolveMealPeriod(target.periods, rib.clock());
    let skipped = 0;
    for (const line of order.items) {
      const item = target.open && line.item_id ? byId.get(line.item_id) : undefined;
      if (!item?.available || !isItemInPeriod(item, period)) {
        skipped++;
        continue;
      }
      const requested = [...new Set(line.option_ids ?? [])];
      const valid = new Set(item.groups.flatMap((g) => g.options.map((o) => o.id)));
      const ids = requested.filter((id) => valid.has(id));
      // Options the item now needs, or old options that can't all be mapped, make the line unorderable, so it's left out.
      const choices = (g: Item['groups'][number]) => g.options.filter((o) => ids.includes(o.id)).length;
      if (
        (!!line.options?.trim() && !requested.length) ||
        ids.length < requested.length ||
        item.groups.some((g) => (g.required && !choices(g)) || (!g.multiple && choices(g) > 1))
      ) {
        skipped++;
        continue;
      }
      const lines = flow.snapshot().cart.lines;
      const existing = lines.some((l) => l.item.id === item.id && l.ids.length === ids.length && l.ids.every((id) => ids.includes(id)));
      if (!existing && lines.length >= 50) {
        skipped++;
        continue;
      }
      if (!flow.add({ item, ids, qty: line.qty })) skipped++;
    }
    select('Order');
    if (skipped) showToast(skipped === 1 ? "1 item isn't available right now" : `${skipped} items aren't available right now`, true);
  };
  const data = home.data;
  // A refresh may push the open parcel out of the latest 20: keep showing what we last knew, so a typed request isn't lost.
  const parcel = data?.shipments?.find(item => item.number === requestedParcel?.number) ?? requestedParcel;
  const requestParcel = (number: number) => setRequestedParcel(data?.shipments?.find(item => item.number === number) ?? null);
  const showParcels = (filter: ParcelFilter) => { setParcelFilter(filter); select('Parcels'); };
  const followParcel = (number: number) => {
    selectNotifications(null);
    showParcels('All');
    requestParcel(number);
  };
  const openReminder = (id: string) => {
    const next = ({ due: 'Fees', lesson: 'Timetable', class: 'Classes' } as Partial<Record<string, Tab>>)[id];
    selectNotifications(null);
    // Also from the Timetable itself, where another day may be picked.
    setLessonDay(null);
    setTimetableVisit(visit => visit + 1);
    select(next && config.tabs.includes(next) ? next : 'Home');
  };
  const pendingCard = pending && !orders.some((o) => o.number === pending.number) && (
    <Entrance><Card>
      <Copy muted>Your order</Copy>
      <Copy heading>#{pending.number}</Copy>
      <Copy>{hidden ? hiddenFigure : rib.money(pending.total)}</Copy>
      <Copy muted>Getting order status…</Copy>
      <Action
        label="Follow order"
        onPress={() =>
          void openWebPage('f/' + encodeURIComponent(pending.token)).catch(() =>
            setTrackingError('Could not open order tracking.'),
          )
        }
      />
      <Notice text={trackingError} />
    </Card></Entrance>
  );
  let body: ReactNode;
  if (tab === 'Profile') {
    body = <CustomerProfileRouter rib={rib} busy={busy} home={data} className={data?.class_name}
      openRequests={() => selectNotifications('requests')} orderHistory={config.tabs.includes('Orders') ? () => select('Orders') : undefined} figures={<>
      {home.error ? <View>
        <Notice text={message(home.error)} />
        <Action compact label="Retry" loading={refreshing} onPress={refresh} />
      </View> : null}
      {data && food ? <FoodFigures rib={rib} home={data} orders={orders} outlet={selectedOutlet} hotel={config.layout === 'hotel'} orderHistory={() => select('Orders')} />
        : !data && !home.error ? <Skeleton /> : null}
    </>} />;
  } else if (tab === 'Order') {
    body = menu.data ? (
      <CustomerMenuRouter
        rib={rib}
        flow={flow}
        menu={menu.data}
        wallet={data?.wallet_balance ?? 0}
        online={!!data?.online_payment_available}
        initialItem={requestedItem}
        initialCategory={requestedCategory}
        consumeInitialItem={() => { requestItem(null); requestCategory(null); }}
        placed={placed}
        refresh={refresh}
        refreshing={refreshing}
        buyAgain={orderedNames(orders)}
      />
    ) : (
      !menu.error && <Skeleton />
    );
  } else if (!data) {
    body = !home.error && <Skeleton />;
  } else if (tab === 'Orders') {
    body = (
      <CustomerOrdersRouter
        rib={rib}
        orders={orders}
        online={!!data.online_payment_available}
        initialOrder={requestedOrder}
        consumeInitialOrder={() => requestOrder(null)}
        orderFood={() => select('Order')}
        reorder={food ? reorderOrder : undefined}
        tokens={tokens}
        refresh={refresh}
        refreshing={refreshing}
        error={home.error ? message(home.error) : ''}
      />
    );
  } else if (tab === 'Classes') {
    body = <CustomerClassesRouter rib={rib} home={data} refresh={home.refetch} />;
  } else if (tab === 'Fees') {
    body = <FeesRouter rib={rib} home={data} />;
  } else if (tab === 'Timetable') {
    body = <TimetableRouter key={timetableVisit} rib={rib} home={data} day={lessonDay} />;
  } else if (tab === 'Parcels') {
    body = null;
  } else {
    switch (config.layout) {
      case 'food':
      case 'hotel':
        body = (
          <FoodHome
            rib={rib}
            home={data}
            orders={orders}
            outlet={selectedOutlet}
            orderFood={() => select('Order')}
            orderHistory={() => select('Orders')}
            shopCategory={category => { requestCategory(category); select('Order'); }}
            outlets={menu.data?.outlets ?? []}
            shopOutlet={id => { if (flow.snapshot().busy) return; flow.outlet(id); select('Order'); }}
            reorder={item => {
              if (!selectedOutlet || flow.snapshot().busy) return;
              const period = resolveMealPeriod(selectedOutlet.periods, rib.clock());
              if (!selectedOutlet.open || !item.available || !isItemInPeriod(item, period)) {
                showToast('This item is currently unavailable', true);
                return;
              }
              flow.outlet(selectedOutlet.outlet_id);
              if (flow.snapshot().cart.lines.length >= 50) {
                select('Order');
                return;
              }
              if (item.groups.length) requestItem(item);
              else flow.add({ item, qty: 1, ids: [] });
              select('Order');
            }}
            openDetail={number => {
              requestOrder(number);
              select('Orders');
            }}
            hotel={config.layout === 'hotel'}
          />
        );
        break;
      case 'gym':
        body = <GymHome rib={rib} home={data} refresh={home.refetch} classes={() => select('Classes')} />;
        break;
      case 'school':
        body = <SchoolHome rib={rib} home={data} fees={() => select('Fees')} timetable={day => { setLessonDay(day ?? null); select('Timetable'); }} />;
        break;
      case 'hospital':
        body = <HospitalHome rib={rib} home={data} />;
        break;
      case 'logistics':
        body = <ShipmentsHome rib={rib} home={data} openParcel={requestParcel} showParcels={showParcels} openPass={() => setPassOpen(true)} code={data.personal_info?.code} />;
        break;
      default:
        body = <EmptyState text="No activity yet." />;
    }
  }
  const error =
    (tab !== 'Order' && tab !== 'Profile' && home.error) ||
    ((tab === 'Order' || tab === 'Home') && menu.error);
  const firstName = profile.name.trim().split(/\s+/).filter(Boolean)[0] ?? '';
  const hour = Number(rib.clock().time.slice(0, 2));
  const guardian = profile.relation === 'guardian';
  const greetingWord = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  // Split greeting and name onto their own lines so the name gets the full
  // title-column width instead of sharing a line (and truncating) after
  // "Good evening,".
  // A guardian isn't the child: greet them without a name, and say whose page it is below.
  const greeting = firstName && !guardian ? greetingWord + ',\n' + firstName : greetingWord;
  const isHome = tab === 'Home';
  if (!isHome && scrolledAway) setScrolledAway(false); // Home opens at its top again
  // Scrolling Home folds the greeting away and leaves the profile, pass and bell row.
  const unfolded = useTransition(scrolledAway ? 0 : 1, false);
  const greetingHeight = guardian || !firstName ? 48 : 76;
  const initials = profile.name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map(word => word[0]!.toUpperCase()).join('') || '·';
  const errors = error && (
    <View style={{ paddingHorizontal: 16 }}>
      <Notice text={message(error)} />
      <Action label="Retry" loading={refreshing} onPress={refresh} />
    </View>
  );
  const avatar = (
    <Pressable accessibilityRole="button" accessibilityLabel="Profile" onPress={() => select('Profile')}
      style={{ width: 44, height: 44, borderRadius: 14, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center', backgroundColor: '#ff6b3d' }}>
      <Text style={{ fontSize: 16, lineHeight: 21, fontWeight: '700', color: '#111111' }}>{initials}</Text>
    </Pressable>
  );
  const headerButtons = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, zIndex: 2 }}>
      {config.layout !== 'empty' ? <BadgeIconButton outlined dark icon={QrCode} accessibilityLabel="My pass"
        onPress={() => setPassOpen(true)} /> : null}
      <BadgeIconButton
        outlined
        dark
        icon={SolidBell}
        badge={notifications.unread}
        accessibilityLabel={notifications.unread ? 'Notifications, unread updates' : 'Notifications'}
        onPress={() => selectNotifications('updates')}
      />
    </View>
  );
  const business = profile.business ? (
    <Text numberOfLines={1} style={{ fontSize: 13, lineHeight: 18, color: c.dark ? '#b3b3b3' : '#d4d4d4' }}>{guardian ? firstName + ' · ' + profile.business : profile.business}</Text>
  ) : null;
  return (
    <BusinessStyle.Provider value={config}>
      <ReminderSync rib={rib} home={data} />
      <View style={{ flex: 1, backgroundColor: c.dark ? config.darkPage : config.page }}>
        <StatusBar style="light" />
        {/* Every tab: charcoal illustrated header (black in dark mode, Spotify-like),
            page-colour sheet overlapping
            it by 28. Home is taller (utility row, then full-width greeting and
            the business object); other tabs are one compact row, blobs only.
            paddingBottom always exceeds the 28 overlap, so the sheet covers
            only empty charcoal and never clips title, buttons or first content
            (ListPage/Order/Parcels keep their own top padding inside it). */}
        <View
          style={{
            paddingTop: insets.top + space.md,
            paddingBottom: 40,
            paddingHorizontal: 20,
            backgroundColor: c.dark ? '#181818' : '#212121',
          }}
        >
          {/* The blobs reach past the edge. Only this layer clips them: a browser can scroll a clipping box sideways, avatar and all. */}
          <View aria-hidden style={[StyleSheet.absoluteFill, { overflow: 'hidden', pointerEvents: 'none' }]}>
            <Svg pointerEvents="none" aria-hidden style={{ position: 'absolute', right: -30, top: -20 }} width={230} height={isHome ? 190 : 130} viewBox={isHome ? '0 0 230 190' : '0 0 230 130'}>
              <Ellipse cx={165} cy={isHome ? 55 : 35} rx={95} ry={70} fill={c.dark ? '#222222' : '#2c2c2c'} />
              <Circle cx={205} cy={isHome ? 130 : 95} r={42} fill="#ffffff" opacity={c.dark ? 0.08 : 0.12} />
              {isHome ? <Ellipse cx={40} cy={165} rx={70} ry={34} fill={c.dark ? '#222222' : '#2c2c2c'} opacity={0.7} /> : null}
            </Svg>
          </View>
          {isHome ? <>
            {/* Object sits wholly in the charcoal, above the sheet edge (sheet top
                is 28 above the header's bottom edge, object base 34 above it),
                below the pass/bell row, beside the greeting. The greeting
                column reserves its width via paddingRight. */}
            <Animated.View aria-hidden style={{ pointerEvents: 'none', position: 'absolute', right: 20, bottom: 34, opacity: unfolded }}>
              <BusinessArt layout={config.layout} width={56} />
            </Animated.View>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              {avatar}
              {headerButtons}
            </View>
            <Animated.View style={{ height: unfolded.interpolate({ inputRange: [0, 1], outputRange: [0, (greetingHeight + space.sm) * fontScale] }), opacity: unfolded, paddingTop: space.sm, paddingRight: 78, gap: 2, overflow: 'hidden' }}>
              <Text accessibilityRole="header" numberOfLines={guardian ? 1 : 2}
                style={{ fontSize: 22, lineHeight: 28, fontWeight: '700', letterSpacing: -0.3, color: '#ffffff' }}>{greeting}</Text>
              {business}
            </Animated.View>
          </> : (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
              {avatar}
              <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                <Text accessibilityRole="header" numberOfLines={1}
                  style={{ fontSize: 22, lineHeight: 28, fontWeight: '700', letterSpacing: -0.3, color: '#ffffff' }}>{tabLabel(tab)}</Text>
                {business}
              </View>
              {headerButtons}
            </View>
          )}
        </View>
        <View style={{ flex: 1, marginTop: -28, borderTopLeftRadius: 28, borderTopRightRadius: 28, overflow: 'hidden',
          backgroundColor: c.dark ? config.darkPage : config.page }}>
          <TabContent active={tab}>
            {tab === 'Order' && menu.data ? (
              <View style={{ flex: 1, paddingTop: space.md }}>
                {errors}
                <EntranceGroup>{body}</EntranceGroup>
              </View>
            ) : tab === 'Parcels' && data ? (
              <ParcelsPage rib={rib} home={data} filter={parcelFilter} setFilter={setParcelFilter} openParcel={requestParcel}
                refresh={refresh} refreshing={refreshing} errors={errors} />
            ) : (
              <ListPage refresh={refresh} refreshing={refreshing} scrolled={isHome ? setScrolledAway : undefined}>
                {errors}
                {tab === 'Home' && receipt !== null ? <SuccessMoment title={'Order #' + receipt + ' placed'} detail="We will show its progress here" accent={c.dark ? config.tint : config.accent} done={() => setReceipt(null)} /> :
                <EntranceGroup key={data ? 'content' : 'loading'}>
                {tab === 'Home' && pendingCard}
                {body}
                {tab === 'Home' && data ? <NoticesCard rib={rib} notices={data.notices} /> : null}
                </EntranceGroup>}
              </ListPage>
            )}
          </TabContent>
          <PillTabBar tabs={config.tabs} active={tab} select={next => { setLessonDay(null); select(next); }} />
        </View>
        {passOpen ? <CustomerPassSheet rib={rib} code={data?.personal_info?.code} close={() => setPassOpen(false)} /> : null}
        {notificationsTab !== null ? <CustomerNotificationsSheet rib={rib} tab={notificationsTab} change={selectNotifications}
          close={() => selectNotifications(null)} notifications={notifications} refreshHome={home.refetch}
          openParcel={config.tabs.includes('Parcels') ? followParcel : undefined} openReminder={openReminder}
          homeLoading={home.isPending} homeError={home.error ? message(home.error) : ''} /> : null}
        {parcel ? <ShipmentDetail key={parcel.number} shipment={parcel} rib={rib} close={() => setRequestedParcel(null)}
          deliveryChange={notifications.requests.data?.categories?.includes('delivery_change') ?? false} /> : null}
      </View>
    </BusinessStyle.Provider>
  );
}
