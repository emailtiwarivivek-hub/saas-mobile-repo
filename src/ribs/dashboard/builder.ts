import type { ApiClient } from '../../lib/api';
import type { Me } from '../../lib/business';
import { summarize, type Today } from './interactor';

export function buildDashboard(api: ApiClient, business: Me['tenant']) {
  return {
    queryKey: ['analytics', business.id, 'today'],
    queryFn: () => api.request<Today>('/api/analytics/today'),
    select: (today: Today) => summarize(today, business),
  };
}
