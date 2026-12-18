import { useCallback, useMemo, useState } from 'react';
import { Star } from 'lucide-react-native';
import { SolidWallet } from '../../../solid-icons';
import { FlatList, StyleSheet, View, type ListRenderItem } from 'react-native';
import type { Home, OrderSummary } from '../../../lib/portal';
import { CountUp, Entrance, EntranceGroup } from '../../../motion';
import { hiddenFigure, space, useBalanceHidden, useTheme } from '../../../theme';
import { Card, changeTrend, Copy, DateGroupCard, DetailSheet, EmptyState, HeroFigure, LedgerRow, Segmented } from '../../../ui';
import { shipmentLabel, type Portal } from '../interactor';
import { TopUp } from './pay';
import { groupByDay, type DayGroup } from './shared';

export type ActivityTab = 'wallet' | 'points';
const tabs = [{ value: 'wallet', label: 'Wallet' }, { value: 'points', label: 'Points' }] satisfies { value: ActivityTab; label: string }[];
const pointsNumber = new Intl.NumberFormat();
type Entry = { id: string; title: string; note?: string | null; amount: number; createdAt: string };
const dayKey = (group: DayGroup<Entry>) => group.day;

function activity(home: Home, orders: OrderSummary[], tab: ActivityTab): Entry[] {
  if (tab === 'points') {
    return (home.points_transactions ?? []).map(tx => ({
      id: tx.id, title: shipmentLabel(tx.kind) || 'Points activity', note: tx.note, amount: tx.points, createdAt: tx.created_at,
    }));
  }
  return home.wallet_transactions?.map(tx => ({
    id: tx.id,
    title: tx.kind === 'topup' || tx.kind === 'top_up' ? 'Top-up' : shipmentLabel(tx.kind) || 'Wallet activity',
    note: tx.note,
    amount: tx.amount,
    createdAt: tx.created_at,
  })) ?? orders.filter(order => order.payment_mode === 'wallet' && order.status !== 'cancelled').map(order => ({
    id: String(order.number), title: 'Order #' + order.number, note: order.outlet, amount: -order.total, createdAt: order.created_at,
  }));
}

export function WalletActivitySheet({ rib, home, orders, initialTab, close }: {
  rib: Portal; home: Home; orders: OrderSummary[]; initialTab: ActivityTab; close: () => void;
}) {
  const c = useTheme();
  const hidden = useBalanceHidden();
  const [tab, setTab] = useState(initialTab);
  const wallet = tab === 'wallet';
  const balance = wallet ? home.wallet_balance : home.points_balance;
  const format = wallet ? rib.money : pointsNumber.format;
  const groups = useMemo(() => {
    const entries = activity(home, orders, tab).sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
    return groupByDay(entries, entry => entry.createdAt, rib);
  }, [home, orders, rib, tab]);
  const renderGroup = useCallback<ListRenderItem<DayGroup<Entry>>>(({ item }) => {
    const signed = (amount: number) => hidden ? hiddenFigure : (amount > 0 ? '+' : '') + format(amount);
    return (
      <Entrance>
        <DateGroupCard date={rib.date(item.day)} total={signed(item.items.reduce((sum, entry) => sum + entry.amount, 0))}>
          {item.items.map(entry => (
            <LedgerRow
              key={entry.id}
              icon={wallet ? <SolidWallet size={18} color={c.muted} /> : Star}
              title={entry.title}
              meta={[rib.clock(Date.parse(entry.createdAt)).time, entry.note].filter(Boolean).join(' · ')}
              amount={signed(entry.amount)}
              amountTone={!hidden && entry.amount > 0 ? 'positive' : 'default'}
              trend={hidden ? undefined : changeTrend(entry.amount)}
            />
          ))}
        </DateGroupCard>
      </Entrance>
    );
  }, [c.muted, format, hidden, rib, wallet]);
  return (
    <DetailSheet close={close}>
      <EntranceGroup>
        <FlatList
          key={tab}
          data={groups}
          keyExtractor={dayKey}
          renderItem={renderGroup}
          style={{ backgroundColor: c.page }}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            <View style={styles.header}>
              <Entrance><Copy heading>Wallet and points</Copy></Entrance>
              <Entrance><Segmented options={tabs} value={tab} change={setTab} label="Activity type" /></Entrance>
              <Entrance>
                <Card>
                  <Copy muted>{wallet ? 'Wallet balance' : 'Loyalty points'}</Copy>
                  <HeroFigure
                    value={balance == null ? '—' : hidden ? null : <CountUp amount={balance} format={format} />}
                    unit={!wallet && balance != null ? 'pts' : undefined}
                    hidden={hidden && balance != null}
                  />
                  {!wallet ? null : home.online_payment_available ? <TopUp rib={rib} /> : <Copy muted>Top up at the front desk.</Copy>}
                </Card>
              </Entrance>
            </View>
          }
          ListEmptyComponent={<EmptyState text={wallet ? 'No wallet activity yet.' : 'No points activity yet.'} />}
        />
      </EntranceGroup>
    </DetailSheet>
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: space.lg, paddingTop: space.md, paddingBottom: space.xl, gap: space.md },
  header: { gap: space.md },
});
