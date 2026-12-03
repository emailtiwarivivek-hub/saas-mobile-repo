import type { OrdersInteractor } from '../orders/interactor';
import { OrderDetailInteractor } from './interactor';

export const buildOrderDetail = (orders: OrdersInteractor, id: string) => new OrderDetailInteractor(orders, id);
