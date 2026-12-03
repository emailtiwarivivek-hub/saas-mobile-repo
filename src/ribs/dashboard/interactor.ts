import type { Me } from '../../lib/business';

type Hour = { hour: number; revenue: number; orders: number; prev_revenue?: number; prev_orders?: number };
export type Today = { date: string; now: string; prev_date: string; hours: Hour[] };

export function summarize(today: Today, business: Me['tenant']) {
  const hours = today.hours.filter(row => row.hour <= Number(today.now.slice(0, 2)));
  const sales = hours.reduce((sum, row) => sum + Number(row.revenue), 0);
  const orders = hours.reduce((sum, row) => sum + Number(row.orders), 0);

  const money = new Intl.NumberFormat('en-IN', { style: 'currency', currency: business.currency, maximumFractionDigits: 2 });
  const count = new Intl.NumberFormat('en-IN');
  let comparison = '';
  if (today.prev_date && hours.every(row => row.prev_revenue != null)) {
    const previous = hours.reduce((sum, row) => sum + Number(row.prev_revenue), 0);
    const delta = sales - previous;
    const change = money.format(Math.abs(delta));
    comparison = delta === 0 ? 'Unchanged' : change + (delta > 0 ? ' more' : ' less');
    comparison += delta === 0 ? ' from last week through this hour' : ' than last week through this hour';
  }
  const stats = [{ label: 'Orders', value: count.format(orders) }];
  if (orders) stats.push({ label: 'Average order', value: money.format(sales / orders) });
  return { value: money.format(sales), comparison, stats };
}
