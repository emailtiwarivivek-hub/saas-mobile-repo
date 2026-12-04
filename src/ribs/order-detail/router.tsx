import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { message } from '../../lib/api';
import { useAppActive, useStore } from '../core';
import type { buildOrderDetail } from './builder';
import type { CardOrigin } from '../orders/view';
import { OrderDetailView } from './view';

export function OrderDetailRouter({ build, accent, close, origin }: { build: () => ReturnType<typeof buildOrderDetail>; accent: string; origin: CardOrigin; close: () => void }) {
  const [detail] = useState(build);
  useStore(detail.orders);
  const query = useQuery({ queryKey: detail.queryKey, queryFn: detail.load, enabled: useAppActive(), refetchInterval: 5000 });
  return <OrderDetailView origin={origin} ticket={query.data && detail.orders.ticket(query.data)} accent={accent} close={close} advance={detail.advance}
    refresh={() => void query.refetch()} error={query.error ? message(query.error) : ''} />;
}
