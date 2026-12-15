import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, BackHandler, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '../../text';
import { useQuery } from '@tanstack/react-query';
import { Bell, QrCode } from 'lucide-react-native';
import { Action, BadgeIconButton, EmptyState, Pressable, SuccessMoment, Card, Copy, ListPage, Notice, PillTabBar, Skeleton, VerticalMark } from '../../ui';
import { SolidBell } from '../../solid-icons';
import { BusinessStyle, space, type, useTheme } from '../../theme';
import { EntranceGroup, Entrance, TabContent } from '../../motion';
import { message } from '../../lib/api';
import type { OrderSummary } from '../../lib/portal';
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
import { ReminderSync } from '../customer-reminders/sync';
import type { buildCustomerHome } from './builder';
import { openOrder, ordersOf, shipmentLabel } from './interactor';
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
  const [tab, select] = useState<Tab>('Home');
  const [notificationsTab, selectNotifications] = useState<NotificationsTab | null>(null);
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
  const { config, profile } = rib;
  const food = config.tabs.includes('Order');
  const { day, time } = rib.clock();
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
  }, [tab]);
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
  const placed = (order: { number: number }) => {
    setReceipt(order.number);
    setTrackingError('');
    select('Home');
    void home.refetch();
  };
  const selectedOutlet = menu.data?.outlets.find((o) => o.outlet_id === outlet) ?? menu.data?.outlets[0];
  const reorderOrder = (order: OrderSummary) => {
    if (flow.snapshot().busy) return;
    if (!menu.data) {
      showToast('Menu is still loading, try again in a moment');
      return;
    }
    const target = order.outlet
      ? menu.data.outlets.find((o) => o.outlet === order.outlet)
      : selectedOutlet;
    if (!target) {
      if (order.outlet) showToast('That outlet is no longer taking orders');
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
    if (skipped) showToast(skipped === 1 ? "1 item isn't available right now" : `${skipped} items aren't available right now`);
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
  const pendingCard = pending && !orders.some((o) => o.number === pending.number) && (
    <Entrance><Card>
      <Copy muted>Your order</Copy>
      <Copy heading>#{pending.number}</Copy>
      <Copy>{rib.money(pending.total)}</Copy>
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
    body = <TimetableRouter rib={rib} home={data} />;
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
                showToast('This item is currently unavailable');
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
        body = <SchoolHome rib={rib} home={data} fees={() => select('Fees')} timetable={() => select('Timetable')} />;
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
  const errors = error && (
    <View style={{ paddingHorizontal: 16 }}>
      <Notice text={message(error)} />
      <Action label="Retry" loading={refreshing} onPress={refresh} />
    </View>
  );
  const firstName = profile.name.trim().split(/\s+/)[0] ?? '';
  const greeting = time < '12:00' ? 'Good morning' : time < '17:00' ? 'Good afternoon' : 'Good evening';
  const initials = profile.name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('');
  const hasProfile = config.tabs.includes('Profile');
  const prompt = config.prompt;
  const avatarStyle = {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderCurve: 'continuous' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor: config.tint,
  };
  const avatarText = (
    <Text style={[type.label, { fontWeight: '600', color: config.accent }]}>
      {initials || '·'}
    </Text>
  );
  return (
    <BusinessStyle.Provider value={config}>
      <ReminderSync rib={rib} home={data} />
      <View style={{ flex: 1, backgroundColor: config.largeTitle ? config.darkPage : '#0b0b0c' }}>
        <StatusBar style="light" />
        <View
          style={{
            paddingTop: insets.top + space.md,
            paddingBottom: space.lg,
            paddingHorizontal: space.lg,
            flexDirection: 'row',
            alignItems: 'center',
            gap: space.md,
          }}
        >
          {config.largeTitle ? (
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text numberOfLines={1} style={{ fontSize: 12, lineHeight: 16, color: '#a3a3a3' }}>{profile.business}</Text>
              <Text accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit
                style={{ fontSize: 32, lineHeight: 40, fontWeight: '600', letterSpacing: -0.3, color: '#ffffff' }}>{tabLabel(tab)}</Text>
            </View>
          ) : <VerticalMark config={config} dark />}
          {config.largeTitle ? null : tab === 'Home' ? (
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text
                accessibilityRole="header"
                numberOfLines={1}
                style={[type.text, { fontSize: 17, lineHeight: 22, fontWeight: '600', letterSpacing: -0.2, color: '#ffffff' }]}
              >
                {profile.business}
              </Text>
              <Text numberOfLines={1} style={[type.label, { fontSize: 12, lineHeight: 16, color: 'rgba(255,255,255,0.75)' }]}>
                {firstName ? greeting + ', ' + firstName : greeting}
              </Text>
            </View>
          ) : (
            <Text accessibilityRole="header" numberOfLines={1} style={[c.heading, { flex: 1, color: '#ffffff' }]}>
              {tabLabel(tab)}
            </Text>
          )}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            {config.layout !== 'empty' ? <BadgeIconButton dark outlined={config.largeTitle} icon={QrCode} accessibilityLabel="My pass"
              onPress={() => setPassOpen(true)} /> : null}
            <BadgeIconButton
              dark
              outlined={config.largeTitle}
              icon={config.largeTitle ? SolidBell : Bell}
              badge={notifications.unread}
              accessibilityLabel={notifications.unread ? 'Notifications, unread updates' : 'Notifications'}
              onPress={() => selectNotifications('updates')}
            />
            {config.largeTitle ? null : hasProfile ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Profile"
                hitSlop={4}
                onPress={() => select('Profile')}
                style={avatarStyle}
              >
                {avatarText}
              </Pressable>
            ) : (
              <View accessible={false} style={avatarStyle}>
                {avatarText}
              </View>
            )}
          </View>
        </View>
        <View
          style={{
            flex: 1,
            backgroundColor: c.dark ? config.darkPage : config.page,
            borderTopLeftRadius: config.largeTitle && c.dark ? 0 : 24,
            borderTopRightRadius: config.largeTitle && c.dark ? 0 : 24,
            borderCurve: 'continuous',
            overflow: 'hidden',
          }}
        >
          {tab === 'Home' && prompt ? (
            <View style={{ paddingHorizontal: space.lg, paddingTop: space.lg, paddingBottom: space.xs }}>
              <Text accessibilityRole="header" style={[c.heading, { color: c.ink }]}>
                {prompt[0] + ' '}
                <Text style={{ color: c.dark ? config.tint : config.accent }}>{prompt[1]}</Text>
              </Text>
            </View>
          ) : null}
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
              <ListPage refresh={refresh} refreshing={refreshing}>
                {errors}
                {tab === 'Home' && receipt !== null ? <SuccessMoment title={'Order #' + receipt + ' placed'} detail="We will show its progress here" accent={c.dark ? config.tint : config.accent} done={() => setReceipt(null)} /> :
                <EntranceGroup key={data ? 'content' : 'loading'}>
                {tab === 'Home' && pendingCard}
                {tab === 'Home' && data && !config.homeNoticesLast ? <NoticesCard rib={rib} notices={data.notices} /> : null}
                {body}
                {tab === 'Home' && data && config.homeNoticesLast ? <NoticesCard rib={rib} notices={data.notices} /> : null}
                </EntranceGroup>}
              </ListPage>
            )}
          </TabContent>
          <PillTabBar tabs={config.tabs} active={tab} select={select} />
        </View>
        {passOpen ? <CustomerPassSheet rib={rib} code={data?.personal_info?.code} close={() => setPassOpen(false)} /> : null}
        {notificationsTab !== null ? <CustomerNotificationsSheet rib={rib} tab={notificationsTab} change={selectNotifications}
          close={() => selectNotifications(null)} notifications={notifications} refreshHome={home.refetch}
          openParcel={config.tabs.includes('Parcels') ? followParcel : undefined}
          homeLoading={home.isPending} homeError={home.error ? message(home.error) : ''} /> : null}
        {parcel ? <ShipmentDetail key={parcel.number} shipment={parcel} rib={rib} close={() => setRequestedParcel(null)}
          deliveryChange={notifications.requests.data?.categories?.includes('delivery_change') ?? false} /> : null}
      </View>
    </BusinessStyle.Provider>
  );
}
