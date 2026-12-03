import type { ApiClient } from '../../lib/api';

type Visit = { id: string; at: string; name: string; code: string | null; plan: string | null; site: string | null };
type Today = { date: string; checkins: Visit[] };

export class CheckinsInteractor {
  readonly queryKey: string[];
  private clock: Intl.DateTimeFormat;
  constructor(private api: ApiClient, tenant: string, timezone: string) {
    this.queryKey = ['checkins', tenant, 'today'];
    this.clock = new Intl.DateTimeFormat(undefined, { timeZone: timezone, hour: 'numeric', minute: '2-digit' });
  }
  load = async () => {
    const today = await this.api.request<Today>('/api/checkins');
    return today.checkins.map(v => ({ id: v.id, name: v.name, detail: [v.code, v.plan, v.site].filter(Boolean).join(' · '),
      time: this.clock.format(new Date(v.at)) }));
  };
}
