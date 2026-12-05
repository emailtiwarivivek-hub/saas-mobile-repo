import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, BackHandler, View } from 'react-native';
import { Text } from '../../text';
import { useQuery } from '@tanstack/react-query';
import { Action, EmptyState, SuccessMoment, VerticalMark, Card, Copy, ListPage, Notice, PillTabBar, Skeleton } from '../../ui';
import { BusinessStyle, type, useTheme } from '../../theme';
import { EntranceGroup, Entrance, TabContent } from '../../motion';
import { message } from '../../lib/api';
import { openWebPage } from '../../lib/web';
import { tabLabel, type Tab } from '../../verticals';
import { useAppActive, useStore } from '../core';
import { CustomerProfileRouter } from '../customer-profile/router';
import { CustomerMenuRouter } from '../customer-menu/router';
import type { Item, MenuInteractor } from '../customer-menu/interactor';
import { CustomerOrdersRouter } from '../customer-orders/router';
import { CustomerClassesRouter } from '../customer-classes/router';
import type { buildCustomerHome } from './builder';
import { openOrder, ordersOf, shipmentLabel } from './interactor';
import {
  FeesRouter,
  FoodFigures,
  FoodHome,
  orderedNames,
  GymHome,
  HospitalHome,
  SchoolHome,
  ShipmentsHome,
  TimetableRouter,
} from './sections';

/** The conversational Home headline per business; the last words are highlighted. */
const prompts: Record<string, [string, string]> = {
  food: ['What are you craving', 'today?'],
  hotel: ['How can we make your stay', 'better?'],
  gym: ['Ready to move', 'today?'],
  school: ["What's happening", 'today?'],
  hospital: ['How are you feeling', 'today?'],
  logistics: ['Where are your parcels', 'today?'],
};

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
  const [requestedItem, requestItem] = useState<Item | null>(null);
  const [requestedCategory, requestCategory] = useState<string | null>(null);
  const [requestedOrder, requestOrder] = useState<number | null>(null);
  const [receipt, setReceipt] = useState<number | null>(null);
  const [trackingError, setTrackingError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const active = useAppActive();
  const c = useTheme();
  const { config, profile } = rib;
  const food = config.tabs.includes('Order');
  const day = rib.clock().day;
  const home = useQuery({
    queryKey: ['portal', profile.person_id, 'home'],
    queryFn: rib.home,
    enabled: active,
    refetchInterval: (query) => {
      if (!active) return false;
      if (config.layout === 'logistics' && tab === 'Home') return 30000;
      return food && (pending || ordersOf(query.state.data).some(openOrder)) ? 10000 : false;
    },
  });
  const menu = useQuery({
    queryKey: ['portal', profile.person_id, 'menu'],
    queryFn: rib.menu,
    enabled: active && food && (tab === 'Home' || tab === 'Order'),
  });
  const [minute, setMinute] = useState(() => Math.floor(Date.now() / 60000));
  useEffect(() => {
    if (!active || (!food && !['school', 'hospital', 'gym'].includes(config.layout))) return;
    const delay = food ? rib.nextMidnight(day) - Date.now() : 60000 - (Date.now() % 60000);
    const timer = setTimeout(() => setMinute(Math.floor(Date.now() / 60000)), delay);
    return () => clearTimeout(timer);
  }, [minute, config.layout, active, food, rib, day]);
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
        food && (tab === 'Order' || tab === 'Home') && menu.refetch(),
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
  const data = home.data;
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
    body = <CustomerProfileRouter rib={rib} busy={busy} orderHistory={config.tabs.includes('Orders') ? () => select('Orders') : undefined} figures={(config.layout === 'food' || config.layout === 'hotel') && <>
      {home.error && <View>
        <Notice text={message(home.error)} />
        <Action compact label="Retry" loading={refreshing} onPress={refresh} />
      </View>}
      {data ? <FoodFigures rib={rib} home={data} orders={orders} outlet={selectedOutlet} hotel={config.layout === 'hotel'} orderHistory={() => select('Orders')} />
        : !home.error && <Skeleton />}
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
    body = <TimetableRouter home={data} />;
  } else {
    switch (config.layout) {
      case 'food':
      case 'hotel':
        body = (
          <FoodHome
            rib={rib}
            orders={orders}
            outlet={selectedOutlet}
            orderFood={() => select('Order')}
            orderHistory={() => select('Orders')}
            shopCategory={category => { requestCategory(category); select('Order'); }}
            outlets={menu.data?.outlets ?? []}
            shopOutlet={id => { if (flow.snapshot().busy) return; flow.outlet(id); select('Order'); }}
            reorder={item => {
              if (!selectedOutlet || flow.snapshot().busy) return;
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
        body = <ShipmentsHome rib={rib} home={data} />;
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
      <Action label="Retry" onPress={refresh} />
    </View>
  );
  const guardian = profile.relation === 'guardian';
  const title = tab === 'Home' ? profile.business : tabLabel(tab);
  const subtitle = tab === 'Home' ? ['Hi ' + profile.name.split(/\s+/)[0], data?.class_name, guardian && 'Parent view'].filter(Boolean).join(' · ') : profile.business;
  const prompt = prompts[config.layout];
  return (
    <BusinessStyle.Provider value={config}>
      <View style={{ flex: 1, backgroundColor: c.dark ? config.darkPage : config.page }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
            paddingHorizontal: 12,
            paddingTop: 10,
            paddingBottom: 2,
          }}
        >
          <VerticalMark config={config} />
          <View style={{ flex: 1 }}>
            <Text accessibilityRole="header" style={[type.heading, config.display, { color: c.ink }]}>
              {title}
            </Text>
            <Copy muted>{subtitle}</Copy>
          </View>
        </View>
        {tab === 'Home' && prompt && <Text accessibilityRole="header" style={{ paddingHorizontal: 12, paddingTop: 2, paddingBottom: 6, fontSize: 24, lineHeight: 30,
          fontWeight: '700', letterSpacing: -0.5, color: c.ink }}>{prompt[0] + ' '}<Text style={{ color: c.dark ? config.tint : config.accent,
          backgroundColor: c.dark ? config.accent + '33' : config.tint }}>{prompt[1]}</Text></Text>}
        <TabContent active={tab}>
          {tab === 'Order' && menu.data ? (
            <>
              {errors}
              <EntranceGroup>{body}</EntranceGroup>
            </>
          ) : (
            <ListPage refresh={refresh} refreshing={refreshing}>
              {errors}
              {tab === 'Home' && receipt !== null ? <SuccessMoment title={'Order #' + receipt + ' placed'} detail="We will show its progress here" accent={c.dark ? config.tint : config.accent} done={() => setReceipt(null)} /> :
              <EntranceGroup key={data ? 'content' : 'loading'}>
              {tab === 'Home' && pendingCard}
              {body}
              </EntranceGroup>}
            </ListPage>
          )}
        </TabContent>
        <PillTabBar tabs={config.tabs} active={tab} select={select} />
      </View>
    </BusinessStyle.Provider>
  );
}
