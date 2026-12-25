/** Small helpers used by more than one business Home. */
import type { Due, Home } from '../../../lib/portal';
import { Copy } from '../../../ui';
import { type Portal } from '../interactor';

/** The weekday's lessons. `timetable_today` is what the server called today, so a copy kept past midnight must not count. */
export const lessonsOn = (home: Home, weekday: number) => {
  const today = home.timetable_today?.filter(lesson => lesson.weekday === weekday);
  return today?.length ? today : (home.timetable_week ?? []).filter(lesson => lesson.weekday === weekday);
};
export const dayDiff = (later: string, earlier: string) => Math.max(0, (Date.parse(later) - Date.parse(earlier)) / 86400000);
/** Day and month for chart labels, e.g. 14 Dec. */
export const shortDay = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' });
export const bounded = (count: number, limit: number) => count === limit ? count + '+' : count;
/** "Due today" stands out from a plain date. */
export const dueText = (rib: Portal, day: string) => 'Due ' + (day === rib.clock().day ? 'today' : rib.date(day));
export const total = (dues: Due[]) => dues.reduce((sum, d) => sum + d.amount, 0);
export const dueRows = (rib: Portal, dues?: Due[]) =>
  dues?.map((d) => (
    <>
      <Copy>
        {d.title} · {rib.money(d.amount)}
      </Copy>
      <Copy muted>
        #{d.number} · {dueText(rib, d.due_on)}
      </Copy>
    </>
  ));
export const chargeRows = (rib: Portal, charges: Home['stay_charges']) =>
  charges?.map((c) => (
    <Copy key={c.number}>
      #{c.number} · {rib.money(c.amount)} · {rib.timestamp(c.created_at)}
    </Copy>
  ));

export type DayGroup<T> = { day: string; items: T[] };
export type ClockDay = ((at: number) => string | { day: string }) | Pick<Portal, 'clock'>;

/** Group items by the business's calendar day (YYYY-MM-DD) using rib.clock, never the phone's local day. */
export function groupByDay<T>(
  items: readonly T[],
  getTime: (item: T) => string | number,
  clockDay: ClockDay,
): DayGroup<T>[] {
  const dayOf = (ms: number): string => {
    if (typeof clockDay === 'function') {
      const res = clockDay(ms);
      return typeof res === 'string' ? res : res.day;
    }
    return clockDay.clock(ms).day;
  };
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const raw = getTime(item);
    let day: string;
    if (typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw)) {
      day = raw;
    } else {
      const ms = typeof raw === 'number' ? raw : Date.parse(raw);
      if (!Number.isFinite(ms)) continue;
      day = dayOf(ms);
    }
    const list = groups.get(day);
    if (list) list.push(item);
    else groups.set(day, [item]);
  }
  return [...groups.entries()].map(([day, list]) => ({ day, items: list }));
}
