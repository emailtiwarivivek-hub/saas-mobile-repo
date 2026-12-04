import { useEffect, useState } from 'react';
import { BackHandler, Platform, View } from 'react-native';
import { useStore } from '../core';
import { DashboardRouter } from '../dashboard/router';
import { OrderDetailRouter } from '../order-detail/router';
import type { CardOrigin } from '../orders/view';
import { OrdersRouter } from '../orders/router';
import { CheckinsRouter } from '../checkins/router';
import { ProfileRouter } from '../profile/router';
import type { TileSpec } from '../../verticals';
import type { Tab } from '../../ui';
import type { buildHome } from './builder';
import { HomeView } from './view';

export function HomeRouter({ build }: { build: () => ReturnType<typeof buildHome> }) {
  const [home] = useState(build);
  const { search, orderNumber, linkError } = useStore(home.interactor);
  const { config, me, interactor } = home;
  const [active, select] = useState<Tab>('Home');
  const [detail, setDetail] = useState<{ id: string; origin: CardOrigin } | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  useEffect(() => {
    if (Platform.OS !== 'android' || active === 'Home') return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      if (detail) setDetail(null);
      else select('Home');
      return true;
    });
    return () => back.remove();
  }, [active, detail]);
  const openTile = (tile: TileSpec) => {
    if (tile.route === 'orders' && home.orders) { interactor.search(''); select('Orders'); }
    else if (tile.route === 'checkins' && home.checkins) select('Check-ins');
    else void interactor.openWeb(tile.route);
  };
  const orderInSearch = interactor.orderInSearch();
  return <HomeView config={config} name={me.tenant.name} search={() => { setSearchOpen(!searchOpen); interactor.search(''); }} active={active} select={select} picker={home.openPicker} error={linkError}>
    {active === 'Home' && <DashboardRouter dashboard={home.dashboard} checkins={home.checkins} searchOpen={searchOpen} bannerAction={() => config.live ? select(config.live) : void interactor.openWeb('reports')} config={config} tiles={interactor.tiles()} search={search}
        change={interactor.search} openTile={openTile} reports={() => void interactor.openWeb('reports')}
        findOrder={home.orders && orderInSearch ? () => { interactor.setOrderNumber(orderInSearch); select('Orders'); } : undefined} />}
    {active === 'Orders' && home.orders && <View style={{ flex: 1 }} pointerEvents={detail ? 'none' : 'auto'}
      aria-hidden={!!detail} accessibilityElementsHidden={!!detail} importantForAccessibility={detail ? 'no-hide-descendants' : 'auto'}>
      <OrdersRouter open={(id, origin) => setDetail({ id, origin })} orders={home.orders} search={orderNumber} change={interactor.setOrderNumber} accent={config.accent} />
    </View>}
    {active === 'Check-ins' && home.checkins && <CheckinsRouter checkins={home.checkins} />}
    {active === 'Profile' && <ProfileRouter profile={home.profile} />}
    {detail && home.orderDetail && <OrderDetailRouter build={() => home.orderDetail!(detail.id)} origin={detail.origin} accent={config.accent} close={() => setDetail(null)} />}
  </HomeView>;
}
