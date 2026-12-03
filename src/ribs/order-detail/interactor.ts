import type { OrdersInteractor } from '../orders/interactor';

export class OrderDetailInteractor {
  constructor(readonly orders: OrdersInteractor, readonly id: string) {}
  get queryKey() { return [...this.orders.queryKey, 'detail', this.id]; }
  load = () => this.orders.loadDetail(this.id);
  advance = (stage: string) => this.orders.advance(this.id, stage);
}
