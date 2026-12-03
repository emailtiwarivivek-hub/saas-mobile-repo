import { useQuery } from '@tanstack/react-query';
import type { CheckinsInteractor } from '../checkins/interactor';
import type { summarize } from './interactor';
import { message } from '../../lib/api';
import type { buildDashboard } from './builder';
import { DashboardView, type DashboardActions } from './view';

export function DashboardRouter({ dashboard, checkins, ...props }: DashboardActions & {
  dashboard: ReturnType<typeof buildDashboard> | null; checkins: CheckinsInteractor | null;
}) {
  if (dashboard) return <MetricsDashboard {...props} options={dashboard} />;
  if (checkins) return <MetricsDashboard {...props} options={{
    queryKey: checkins.queryKey, queryFn: checkins.load,
    select: visits => {
      const value = visits.length.toLocaleString('en-IN');
      return { value, comparison: '', stats: [{ label: 'Check-ins', value }] };
    },
  }} />;
  return <DashboardView {...props} />;
}

function MetricsDashboard<T>({ options, ...props }: DashboardActions & {
  options: { queryKey: string[]; queryFn: () => Promise<T>; select: (data: T) => ReturnType<typeof summarize> };
}) {
  const query = useQuery(options);
  return <DashboardView {...props} summary={query.data} loading={query.isPending} error={query.error ? message(query.error) : ''}
    refreshing={query.isRefetching} refresh={() => void query.refetch()} />;
}
