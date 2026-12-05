/** Small helpers used by more than one business Home. */
import type { Due, Home } from '../../../lib/portal';
import { Copy } from '../../../ui';
import { type Portal } from '../interactor';

export const dayDiff = (later: string, earlier: string) => Math.max(0, (Date.parse(later) - Date.parse(earlier)) / 86400000);
export const bounded = (count: number, limit: number) => count === limit ? count + '+' : count;
export const total = (dues: Due[]) => dues.reduce((sum, d) => sum + d.amount, 0);
export const dueRows = (rib: Portal, dues?: Due[]) =>
  dues?.map((d) => (
    <>
      <Copy>
        {d.title} · {rib.money(d.amount)}
      </Copy>
      <Copy muted>
        #{d.number} · Due {rib.date(d.due_on)}
      </Copy>
    </>
  ));
export const chargeRows = (rib: Portal, charges: Home['stay_charges']) =>
  charges?.map((c) => (
    <Copy key={c.number}>
      #{c.number} · {rib.money(c.amount)} · {rib.timestamp(c.created_at)}
    </Copy>
  ));
