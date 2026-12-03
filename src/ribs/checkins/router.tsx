import { useQuery } from '@tanstack/react-query';
import { message } from '../../lib/api';
import type { CheckinsInteractor } from './interactor';
import { CheckinsView } from './view';
import { useAppActive } from '../core';

export function CheckinsRouter({ checkins }: { checkins: CheckinsInteractor }) {
  const query = useQuery({ queryKey: checkins.queryKey, queryFn: checkins.load, enabled: useAppActive(), refetchInterval: 30000 });
  return <CheckinsView rows={query.data ?? []} loading={query.isPending} refreshing={query.isRefetching}
    error={query.error ? message(query.error) : ''} refresh={() => void query.refetch()} />;
}
