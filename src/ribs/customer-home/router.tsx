import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, BackHandler, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useQuery } from '@tanstack/react-query';
import { Action, Card, Copy, ListPage, Notice, PillTabBar, Skeleton } from '../../ui';
import { BusinessStyle, type, useTheme } from '../../theme';
import { TabContent } from '../../motion';
import { message } from '../../lib/api';
import { openWebPage } from '../../lib/web';
import type { PlaceOrderResponse } from '../../lib/portal';
import type { Tab } from '../../verticals';
import { useAppActive, useStore } from '../core';
import { CustomerProfileRouter } from '../customer-profile/router';
import { CustomerMenuRouter } from '../customer-menu/router';
import { MenuInteractor } from '../customer-menu/interactor';
import { CustomerOrdersRouter } from '../customer-orders/router';
import { CustomerClassesRouter } from '../customer-classes/router';
import type { buildCustomerHome } from './builder';
import { openOrder, ordersOf, shipmentLabel } from './interactor';
import {
  FeesRouter,
  FoodHome,
  GymHome,
  HospitalHome,
  SchoolHome,
  ShipmentsHome,
  TimetableRouter,
} from './sections';

export function CustomerHomeRouter({
  build,
  busy,
}: {
  build: () => ReturnType<typeof buildCustomerHome>;
  busy: boolean;
}) {
  const [rib] = useState(build);
  const [flow] = useState(() => new MenuInteractor(rib));
  const { outlet } = useStore(flow);
  const [tab, select] = useState<Tab>('Home');
  const [tokens, setTokens] = useState<Record<number, string>>({});
  const [pending, setPending] = useState<PlaceOrderResponse | null>(null);
  const [trackingError, setTrackingError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const active = useAppActive();
  const c = useTheme();
  const { config, profile } = rib;
  const food = config.tabs.includes('Order');
  const day = rib.clock().day;
  const home = useQuery({
    queryKey: ['portal', profile.person_id, 'home', ...(food ? [day] : [])],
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
    if (active && !food && previousDay.current !== day) {
      previousDay.current = day;
      void refetchHome();
    }
  }, [active, food, day, refetchHome]);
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
    if (pending && latest.some((order) => order.number === pending.number)) setPending(null);
  }, [home.data, pending]);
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
  const placed = (receipt: PlaceOrderResponse) => {
    setTokens((current) => ({ ...current, [receipt.number]: receipt.token }));
    setPending(receipt);
    setTrackingError('');
    select('Home');
    void home.refetch();
  };
  const selectedOutlet = menu.data?.outlets.find((o) => o.outlet_id === outlet) ?? menu.data?.outlets[0];
  const data = home.data;
  let body: ReactNode;
  if (tab === 'Profile') {
    body = <CustomerProfileRouter rib={rib} busy={busy} />;
  } else if (tab === 'Order') {
    body = menu.data ? (
      <CustomerMenuRouter
        rib={rib}
        flow={flow}
        menu={menu.data}
        placed={placed}
        refresh={refresh}
        refreshing={refreshing}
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
            home={data}
            orders={orders}
            cash={selectedOutlet?.payment_mode === 'cash'}
            orderFood={() => select('Order')}
            tokens={tokens}
            hotel={config.layout === 'hotel'}
            prioritizeOrder={!!orders.find((o) => tokens[o.number] && openOrder(o))}
          />
        );
        break;
      case 'gym':
        body = <GymHome rib={rib} home={data} />;
        break;
      case 'school':
        body = <SchoolHome rib={rib} home={data} />;
        break;
      case 'hospital':
        body = <HospitalHome rib={rib} home={data} />;
        break;
      case 'logistics':
        body = <ShipmentsHome rib={rib} home={data} />;
        break;
      default:
        body = <Copy muted>No activity yet.</Copy>;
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
  const title = tab === 'Home' ? (guardian ? profile.name : profile.business) : tab;
  return (
    <BusinessStyle.Provider value={config}>
      <View style={{ flex: 1, backgroundColor: c.dark ? config.darkPage : config.page }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 16,
            paddingHorizontal: 16,
            paddingTop: 16,
            paddingBottom: 8,
          }}
        >
          <View style={{ flex: 1 }}>
            <Text accessibilityRole="header" style={[type.heading, config.display, { color: c.ink }]}>
              {title}
            </Text>
            <Copy muted>{guardian ? 'Parent view' : tab === 'Home' ? profile.name : profile.business}</Copy>
          </View>
          {(tab === 'Order' || config.layout === 'logistics' || config.layout === 'school') && (
            <Svg accessible={false} width={42} height={42} viewBox="0 0 48 48">
              <Path
                d={config.art}
                fill="none"
                stroke={c.dark ? config.tint : config.accent}
                strokeWidth={2}
                strokeDasharray={config.layout === 'logistics' ? '3 3' : undefined}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
          )}
        </View>
        <TabContent active={tab}>
          {tab === 'Order' && menu.data ? (
            <>
              {errors}
              {body}
            </>
          ) : (
            <ListPage refresh={refresh} refreshing={refreshing}>
              {errors}
              {tab === 'Home' && pending && !orders.some((o) => o.number === pending.number) && (
                <Card>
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
                </Card>
              )}
              {body}
            </ListPage>
          )}
        </TabContent>
        <PillTabBar tabs={config.tabs} active={tab} select={select} />
      </View>
    </BusinessStyle.Provider>
  );
}
