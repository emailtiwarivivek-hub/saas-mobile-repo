import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { Home, Menu, OrderSummary, StayCharge } from '../../../lib/portal';
import { CountUp, Entrance, EntranceGroup } from '../../../motion';
import { Text } from '../../../text';
import { hiddenFigure, space, type, useBalanceHidden, useTheme } from '../../../theme';
import { Action, Card, changeTrend, Copy, DetailSheet, EmptyState, LedgerRow, ListPage, Segmented } from '../../../ui';
import { isItemInPeriod, resolveMealPeriod, type Item } from '../../customer-menu/interactor';
import { Figures } from '../view';
import type { Portal } from '../interactor';
import { formatPercentChange, SoftBarChart, TrendAreaChart, type SoftBarItem } from './chart';
import { groupByDay } from './shared';

const dayMs = 86_400_000;
const weekday = new Intl.DateTimeFormat('en', { timeZone: 'UTC', weekday: 'narrow' });
const monthName = new Intl.DateTimeFormat(undefined, { timeZone: 'UTC', month: 'short' });
export type SpendPeriod = 'weekly' | 'monthly';
type ChartType = 'trend' | 'bars';
const periods: { label: string; value: SpendPeriod }[] = [{ label: '7 Days', value: 'weekly' }, { label: '6 Months', value: 'monthly' }];
const chartTypes: { label: string; value: ChartType }[] = [{ label: 'Trend', value: 'trend' }, { label: 'Bars', value: 'bars' }];

export function popularDishes(rib: Portal, orders: readonly OrderSummary[], outlet?: Menu['outlets'][number]) {
  if (!outlet?.open) return [];
  const period = resolveMealPeriod(outlet.periods, rib.clock());
  const byId = new Map(outlet.items.map(item => [item.id, item]));
  const byName = new Map<string, Item | null>();
  for (const item of outlet.items) byName.set(item.name, byName.has(item.name) ? null : item);
  const counts = new Map<Item, number>();
  for (const order of orders) {
    if (order.status === 'cancelled') continue;
    for (const line of order.items ?? []) {
      const item = line.item_id ? byId.get(line.item_id) : byName.get(line.name);
      if (item?.available && isItemInPeriod(item, period)) counts.set(item, (counts.get(item) ?? 0) + line.qty);
    }
  }
  return [...counts].sort((a, b) => b[1] - a[1]);
}

/** This month's orders without cancelled ones. The app holds the latest 10, so a month that fills them may have more: "8+". */
export function ordersThisMonth(rib: Portal, orders: readonly OrderSummary[]) {
  const month = rib.clock().day.slice(0, 7);
  const recent = groupByDay(orders, order => order.created_at, rib).filter(group => group.day.slice(0, 7) === month).flatMap(group => group.items);
  const count = recent.filter(order => order.status !== 'cancelled').length;
  return recent.length >= 10 ? count + '+' : count;
}

/** Calendar arithmetic happens on date-only keys after the business clock sets the day. */
export function spending(rib: Portal, home: Home, orders: readonly OrderSummary[], period: SpendPeriod, folio?: {
  charges: readonly StayCharge[]; startsOn: string;
}) {
  const today = rib.clock().day;
  const start = new Date(today);
  start.setUTCDate(1);
  start.setUTCMonth(start.getUTCMonth() - 5);
  const dayKeys = Array.from({ length: 7 }, (_, i) => new Date(Date.parse(today) - (6 - i) * dayMs).toISOString().slice(0, 10));
  const monthKeys = Array.from({ length: 6 }, (_, i) =>
    new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + i, 1)).toISOString().slice(0, 7));
  const keys = period === 'weekly' ? dayKeys : monthKeys;
  const availableKeys = folio ? keys.filter(key => key >= folio.startsOn.slice(0, key.length)) : keys;
  const orderGroups = groupByDay(orders.filter(order => order.status !== 'cancelled'), order => order.created_at, rib);
  const fallback = folio
    ? groupByDay(folio.charges, charge => charge.created_at, rib).map(group => ({
        day: group.day, amount: group.items.reduce((sum, charge) => sum + charge.amount, 0),
      }))
    : orderGroups.map(group => ({ day: group.day, amount: group.items.reduce((sum, order) => sum + order.total, 0) }));
  const source = folio
    ? fallback
    : period === 'weekly'
      ? home.spend_by_day ?? fallback
      : home.spend_by_month?.map(month => ({ day: month.month, amount: month.amount })) ?? fallback;
  const amounts = new Map<string, number>();
  for (const entry of source) {
    const key = entry.day.slice(0, period === 'weekly' ? 10 : 7);
    amounts.set(key, (amounts.get(key) ?? 0) + entry.amount);
  }
  const first = availableKeys[0];
  const recentOrders = first ? orderGroups.filter(group => group.day.slice(0, first.length) >= first && group.day <= today)
    .flatMap(group => group.items) : [];
  const bars: SoftBarItem[] = availableKeys.map(key => {
    const date = key.length === 7 ? key + '-01' : key;
    const label = period === 'weekly' ? weekday.format(new Date(date)) : monthName.format(new Date(date));
    const caption = period === 'weekly' ? rib.date(date) : label;
    const value = amounts.get(key) ?? 0;
    const figure = rib.money(value);
    return { key, label, tagLabel: caption, caption, value, figure, accessibilityLabel: caption + ', ' + figure };
  });
  return { bars, recentOrders };
}

function OutletSpend({ name, amount, total, rib }: { name: string; amount: number; total: number; rib: Portal }) {
  const c = useTheme();
  const share = total > 0 ? Math.max(0, Math.min(1, amount / total)) : 0;
  return (
    <View style={styles.gap}>
      <View style={styles.row}>
        <Text style={[type.label, styles.label, { color: c.ink }]}>{name}</Text>
        <Text style={[type.label, type.mono, { color: c.ink }]}>{rib.money(amount)}</Text>
      </View>
      <View style={[styles.track, { backgroundColor: c.line }]}>
        <View style={[styles.track, { width: `${share * 100}%`, backgroundColor: c.dark ? rib.config.tint : rib.config.accent }]} />
      </View>
    </View>
  );
}

export function SpendingInsightsSheet({ rib, home, orders, outlet, folio, initialPeriod, reorder, close }: {
  rib: Portal;
  home: Home;
  orders: OrderSummary[];
  outlet?: Menu['outlets'][number];
  folio?: { charges: readonly StayCharge[]; startsOn: string };
  initialPeriod: SpendPeriod;
  reorder: (item: Item) => void;
  close: () => void;
}) {
  const hidden = useBalanceHidden();
  const [period, setPeriod] = useState<SpendPeriod>(initialPeriod);
  const [chart, setChart] = useState<ChartType>('trend');
  const { bars, recentOrders } = spending(rib, home, orders, period, folio);
  const monthly = period === 'monthly' ? bars : spending(rib, home, orders, 'monthly', folio).bars;
  const current = monthly.at(-1);
  const previous = monthly.at(-2);
  const monthlyDifference = current && previous ? current.value - previous.value : undefined;
  const monthOverMonthText = monthlyDifference === undefined
    ? '—'
    : hidden
      ? hiddenFigure
      : monthlyDifference === 0
        ? rib.shortMoney(0)
        : (monthlyDifference < 0 ? '−' : '+') + rib.shortMoney(Math.abs(monthlyDifference));
  const trend = !hidden && monthlyDifference !== undefined ? changeTrend(monthlyDifference, true) : undefined;
  const change = trend && previous?.value && monthlyDifference !== undefined
    ? formatPercentChange(monthlyDifference / Math.abs(previous.value))
    : undefined;
  const outlets = new Map<string, number>();
  let total = 0;
  for (const order of recentOrders) {
    const name = order.outlet?.trim() || 'Other orders';
    outlets.set(name, (outlets.get(name) ?? 0) + order.total);
    total += order.total;
  }
  const favorites = popularDishes(rib, recentOrders, outlet).slice(0, 5);
  const title = folio ? 'Folio spending' : 'Spending';
  return (
    <DetailSheet close={close}>
      <ListPage>
        <EntranceGroup>
          <Entrance><Copy heading>Spending insights</Copy></Entrance>
          <Entrance><Segmented options={periods} value={period} change={setPeriod} label="Spending period" /></Entrance>
          {hidden ? (
            <Entrance><Card><Copy muted>Spending amounts are hidden.</Copy></Card></Entrance>
          ) : (
            <>
              <Entrance><Segmented options={chartTypes} value={chart} change={setChart} label="Chart type" /></Entrance>
              {!bars.some(bar => bar.value > 0) ? <EmptyState text="No spending for this period yet." /> : chart === 'trend' ? (
                <TrendAreaChart key={period} title={title} points={bars} formatValue={rib.money} lowerIsBetter />
              ) : (
                <SoftBarChart key={period} title={title} bars={bars} lowerIsBetter formatChange={rib.money} />
              )}
            </>
          )}
          <Figures items={[
            {
              label: 'Month-over-month',
              value: monthOverMonthText,
              trend,
              change,
              a11yValue: monthOverMonthText,
              caption: previous ? 'This month vs. ' + previous.label : 'No prior month',
            },
            {
              label: 'Average order',
              value: recentOrders.length === 0 ? '—' : hidden ? hiddenFigure : <CountUp amount={total / recentOrders.length} format={rib.shortMoney} />,
              caption: 'From recent orders',
            },
          ]} />
          {!hidden && outlets.size > 0 ? (
            <Entrance>
              <Card style={styles.section}>
                <Copy heading>Spend by outlet</Copy>
                <Copy muted>Based on recent orders</Copy>
                {[...outlets].sort((a, b) => b[1] - a[1]).map(([name, amount]) => (
                  <OutletSpend key={name} name={name} amount={amount} total={total} rib={rib} />
                ))}
              </Card>
            </Entrance>
          ) : null}
          <Entrance>
            <Card>
              <Copy heading>Top ordered dishes</Copy>
              {favorites.length === 0 ? <Copy muted>Dishes from your orders in this period show here while they’re being served.</Copy> : favorites.map(([item, count]) => (
                <View key={item.id} style={styles.row}>
                  <View style={styles.label}><LedgerRow title={item.name} meta={count + ' ordered'} /></View>
                  <Action label="Reorder" compact onPress={() => { close(); reorder(item); }} />
                </View>
              ))}
            </Card>
          </Entrance>
        </EntranceGroup>
      </ListPage>
    </DetailSheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  label: { flex: 1 },
  gap: { gap: space.xs },
  section: { gap: space.lg },
  track: { height: space.sm, borderRadius: space.xs, borderCurve: 'continuous' },
});
