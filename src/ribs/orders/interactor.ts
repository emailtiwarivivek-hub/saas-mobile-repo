import { message } from '../../lib/api';
import type { Dependencies } from '../root/builder';
import { Store } from '../core';

export const filters = ['active', 'scheduled', 'recent'] as const;
export type Filter = typeof filters[number];
export type Order = {
  id: string; number: number; status: string; outlet: string; location: string | null;
  person: string | null; customer_name: string | null; total: number; created_at: string; scheduled_for?: string | null;
  items: { name: string; qty: number; free_qty: number; options: string | null; line_total?: number }[] | null;
};
const flow = new Map([
  ['placed', { action: 'Start preparing', next: 'preparing' }],
  ['preparing', { action: 'Mark ready', next: 'ready' }],
  ['ready', { action: 'Mark delivered', next: 'delivered' }],
]);

function age(iso: string) {
  const minutes = Math.floor((Date.now() - Date.parse(iso)) / 60000);
  if (minutes < 0) return 'Due in ' + -minutes + ' min';
  if (minutes < 60) return minutes + ' min ago';
  if (minutes < 1440) return Math.floor(minutes / 60) + ' h ago';
  return Math.floor(minutes / 1440) + ' d ago';
}

export class OrdersInteractor extends Store<{ pending: Record<string, boolean>; errors: Record<string, string> }> {
  readonly queryKey: string[];
  private currency: Intl.NumberFormat;
  constructor(private deps: Dependencies, tenant: string, currency: string, private mayMove: boolean) {
    super({ pending: {}, errors: {} });
    this.queryKey = ['orders', tenant];
    this.currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency });
  }
  load = (view: Filter) => this.deps.api.request<Order[]>('/api/orders?view=' + view);
  loadDetail = (id: string) => this.deps.api.request<Order>('/api/orders/' + encodeURIComponent(id));
  ticket = (order: Order) => ({
    id: order.id, number: '#' + order.number, title: order.person || order.customer_name || order.location || 'Walk-in',
    place: [order.location || 'Counter', order.outlet].filter(Boolean).join(' · '),
    age: age(order.scheduled_for ?? order.created_at), stage: order.status,
    status: order.status === 'placed' ? 'New' : order.status.charAt(0).toUpperCase() + order.status.slice(1),
    total: this.currency.format(order.total), action: this.mayMove ? flow.get(order.status)?.action : undefined,
    sending: !!this.state.pending[order.id], error: this.state.errors[order.id] || '',
    items: (order.items ?? []).map(item => ({ ...item, amount: item.line_total == null ? undefined : this.currency.format(item.line_total) })),
  });
  advance = async (id: string, stage: string) => {
    const step = flow.get(stage);
    if (!step || !this.mayMove || this.state.pending[id]) return;
    this.update({ pending: { ...this.state.pending, [id]: true }, errors: { ...this.state.errors, [id]: '' } });
    try {
      await this.deps.api.request('/api/orders/' + encodeURIComponent(id) + '/status', 'PATCH', { status: step.next });
    } catch (error) {
      this.update({ errors: { ...this.state.errors, [id]: message(error) } });
    } finally {
      await this.deps.queries.invalidateQueries({ queryKey: this.queryKey });
      this.update({ pending: { ...this.state.pending, [id]: false } });
    }
  };
}
export type Ticket = ReturnType<OrdersInteractor['ticket']>;
