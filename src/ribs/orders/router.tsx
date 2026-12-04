import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { message } from '../../lib/api';
import { useAppActive, useStore } from '../core';
import type { Filter, OrdersInteractor } from './interactor';
import { OrdersView, type OpenOrder } from './view';

export function OrdersRouter({ orders, search, ...props }: {
  orders: OrdersInteractor; search: string; change: (value: string) => void; accent: string; open: OpenOrder;
}) {
  const [filter, setFilter] = useState<Filter>('active');
  useStore(orders);
  const query = useQuery({ queryKey: [...orders.queryKey, filter], queryFn: () => orders.load(filter),
    enabled: useAppActive(), refetchInterval: 15000 });
  const tickets = (query.data ?? []).filter(order => ('#' + order.number).includes(search.trim())).map(orders.ticket);
  return <OrdersView {...props} tickets={tickets} search={search} filter={filter} select={setFilter}
    loading={query.isPending} refreshing={query.isRefetching} refresh={() => void query.refetch()}
    error={query.error ? message(query.error) : ''} advance={orders.advance} />;
}
