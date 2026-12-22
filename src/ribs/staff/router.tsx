import { useEffect, useState } from 'react';
import { BackHandler } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, message } from '../../lib/api';
import { isManager, seesInbox, staffTabs, tabFor, type StaffMe, type StaffNotifications } from '../../lib/staff';
import { EntranceGroup, TabContent } from '../../motion';
import { BusinessStyle } from '../../theme';
import { showToast } from '../../toast';
import { ListPage, PillTabBar, Skeleton } from '../../ui';
import { verticalConfig, type StaffTab } from '../../verticals';
import { useAppActive, useStore } from '../core';
import { AccountTab } from './account';
import { AlertsTab } from './alerts';
import type { buildStaff } from './builder';
import { OrdersTab, StockTab } from './lists';
import { TodayTab } from './today';
import { LoadError, StaffFrame, StaffStart } from './view';

export function StaffRouter({ build }: { build: () => ReturnType<typeof buildStaff> }) {
  const [rib] = useState(build);
  const { me, busy, error } = useStore(rib);
  useEffect(() => { void rib.load(); }, [rib]);
  if (!me) return <StaffStart busy={busy} error={error} retry={rib.load} logout={rib.logout} />;
  return <StaffHome key={me.tenant.id} rib={rib} me={me} busy={busy} error={error} />;
}

function StaffHome({ rib, me, busy, error }: { rib: ReturnType<typeof buildStaff>; me: StaffMe; busy: boolean; error: string }) {
  const config = verticalConfig(me.tenant.vertical);
  const tabs = staffTabs(me);
  const [tab, select] = useState<StaffTab>('Today');
  const [refreshing, setRefreshing] = useState(false);
  const active = useAppActive();
  const queries = useQueryClient();
  const key = (name: string) => ['staff', me.tenant.id, name] as const;
  const every = (seconds: number) => active ? seconds * 1000 : false;

  const inbox = useQuery({ queryKey: key('inbox'), queryFn: rib.inbox, enabled: seesInbox(me), refetchInterval: every(60) });
  // A custom role may not be allowed to decide anything; the server says so and the card stays away.
  const approvals = useQuery({ queryKey: key('approvals'), queryFn: rib.approvals, enabled: isManager(me), refetchInterval: every(30) });
  const orders = useQuery({ queryKey: key('orders'), queryFn: rib.orders, enabled: tabs.includes('Open orders'), refetchInterval: every(15) });
  const stock = useQuery({ queryKey: key('stock'), queryFn: () => rib.stock(me), enabled: tabs.includes('Stock'), refetchInterval: every(120) });
  const notifications = useQuery({ queryKey: key('notifications'), queryFn: rib.notifications, refetchInterval: every(30) });

  const decide = useMutation({
    mutationFn: ({ id, approve }: { id: string; approve: boolean }) => rib.decide(id, approve),
    onSuccess: (_, { approve }) => showToast(approve ? 'Approved' : 'Rejected'),
    onSettled: () => queries.invalidateQueries({ queryKey: ['staff', me.tenant.id] }),
  });
  const markRead = useMutation({
    mutationFn: (id: string | null) => id ? rib.read(id) : rib.readAll(),
    onMutate: id => queries.setQueryData<StaffNotifications>(key('notifications'), old => old && ({
      unread: id ? Math.max(0, old.unread - Number(old.rows.some(row => row.id === id && !row.read))) : 0,
      rows: old.rows.map(row => !id || row.id === id ? { ...row, read: true } : row),
    })),
    onError: e => showToast(message(e), true),
    onSettled: () => queries.invalidateQueries({ queryKey: key('notifications') }),
  });

  useEffect(() => {
    if (tab === 'Today') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { select('Today'); return true; });
    return () => sub.remove();
  }, [tab]);
  const refresh = async () => {
    setRefreshing(true);
    try { await queries.refetchQueries({ queryKey: ['staff', me.tenant.id], type: 'active' }); } finally { setRefreshing(false); }
  };
  const open = (link: string | null) => { const target = tabFor(link, tabs); if (target) select(target); };
  const refused = approvals.error instanceof ApiError && approvals.error.status === 403;

  // Today leans on whichever lists this person can see; the other tabs each wait for their own.
  const shown = tab === 'Today' ? [seesInbox(me) ? inbox : null, tabs.includes('Stock') ? stock : null, tabs.includes('Open orders') ? orders : null, refused || !isManager(me) ? null : approvals]
    : tab === 'Stock' ? [stock] : tab === 'Open orders' ? [orders] : tab === 'Alerts' ? [notifications] : [];
  const failed = shown.find(query => query?.error)?.error;
  const loading = shown.some(query => query?.isPending);

  return <BusinessStyle.Provider value={config}>
    <StatusBar style="light" />
    <StaffFrame me={me} title={tab} unread={(notifications.data?.unread ?? 0) > 0} alerts={() => select('Alerts')}>
      <TabContent active={tab}>
        <ListPage refresh={() => { void refresh(); }} refreshing={refreshing}>
          {failed ? <LoadError text={message(failed)} retry={() => { void refresh(); }} loading={refreshing} /> : null}
          {loading ? <Skeleton /> : <EntranceGroup key={tab}>
            {tab === 'Today' ? <TodayTab me={me} inbox={inbox.data} approvals={refused ? undefined : approvals.data} orders={orders.data} stock={stock.data}
              tabs={tabs} select={select} open={open} decide={(id, approve) => decide.mutateAsync({ id, approve })} /> : null}
            {tab === 'Stock' && stock.data ? <StockTab lines={stock.data} /> : null}
            {tab === 'Open orders' && orders.data ? <OrdersTab me={me} orders={orders.data} /> : null}
            {tab === 'Alerts' && notifications.data ? <AlertsTab me={me} data={notifications.data} readAll={() => markRead.mutate(null)}
              opens={link => !!tabFor(link, tabs)} press={row => { if (!row.read) markRead.mutate(row.id); open(row.link); }} /> : null}
            {tab === 'Account' ? <AccountTab me={me} busy={busy} error={error} switchBusiness={rib.switchBusiness} logout={rib.logout} /> : null}
          </EntranceGroup>}
        </ListPage>
      </TabContent>
      <PillTabBar tabs={tabs} active={tab} select={select} badge={(notifications.data?.unread ?? 0) > 0 ? 'Alerts' : undefined} />
    </StaffFrame>
  </BusinessStyle.Provider>;
}
