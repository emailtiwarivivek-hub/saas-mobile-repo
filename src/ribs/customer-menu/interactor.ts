import type { Menu, PlaceOrderRequest, PlaceOrderResponse } from '../../lib/portal';
import { Store } from '../core';
import { message, type ApiClient } from '../../lib/api';

export type Outlet = Menu['outlets'][number];
export type Item = Outlet['items'][number];
export type Period = Outlet['periods'][number];
export type Line = { item: Item; ids: string[]; qty: number };
export type Favourite = { outlet_id: string; item_id: string; option_ids: string[] };
export const quantityLimitError = 'You can have at most 100 of this item';
const toPaise = (amount: number) => Math.round(amount * 100);

export const unitPaise = (line: Line) =>
  toPaise(line.item.price) +
  line.item.groups
    .flatMap((g) => g.options)
    .filter((o) => line.ids.includes(o.id))
    .reduce((s, o) => s + toPaise(o.price_delta), 0);

export const linePaise = (line: Line) => unitPaise(line) * line.qty;

export const unit = (line: Line) => unitPaise(line) / 100;

export const lineTotal = (line: Line) => linePaise(line) / 100;

/** Cart subtotal, per-line rounded tax, and total computed in integer paise (prices are tax-exclusive). */
export const cartTotals = (lines: readonly Line[]) => {
  let subtotalPaise = 0;
  let taxPaise = 0;
  for (const line of lines) {
    const lp = linePaise(line);
    subtotalPaise += lp;
    const pct = Number.isFinite(line.item.tax_pct) && line.item.tax_pct > 0 ? line.item.tax_pct : 0;
    taxPaise += Math.round((lp * pct) / 100);
  }
  const totalPaise = subtotalPaise + taxPaise;
  return {
    subtotalPaise,
    taxPaise,
    totalPaise,
    subtotal: subtotalPaise / 100,
    tax: taxPaise / 100,
    total: totalPaise / 100,
  };
};

/** Cart tax from each line's tax_pct, rounded per line like the server (prices are tax-exclusive). */
export const cartTax = (lines: readonly Line[]) => cartTotals(lines).tax;

const weekdayAbbr = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const;
const weekdayName = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

const toMinutes = (hhmm: string) => {
  const match = /^(\d{1,2}):(\d{2})/.exec(hhmm.trim());
  if (!match) return Number.NaN;
  const h = Number(match[1]);
  const m = Number(match[2]);
  return h >= 0 && h <= 23 && m >= 0 && m <= 59 ? h * 60 + m : Number.NaN;
};

export const formatPeriodTime = (hhmm: string) => {
  const mins = toMinutes(hhmm);
  if (!Number.isFinite(mins)) return hhmm;
  return String(Math.floor(mins / 60)).padStart(2, '0') + ':' + String(mins % 60).padStart(2, '0');
};

const weekdayOf = (day: string) => new Date(day + 'T00:00:00Z').getUTCDay();

const runsOnDay = (period: Period, utcDay: number) => {
  if (!period.days.length) return true;
  const abbr = weekdayAbbr[utcDay];
  const iso = String(utcDay === 0 ? 7 : utcDay);
  return period.days.some((d) => {
    const s = d.trim().toLowerCase();
    return s === 'all' || s === 'daily' || s.slice(0, 3) === abbr || s === iso || s === String(utcDay);
  });
};

const isPeriodOn = (period: Period, utcDay: number, nowMins: number) => {
  const start = toMinutes(period.starts_at);
  const end = toMinutes(period.ends_at);
  if (!Number.isFinite(start) || !Number.isFinite(end)) return false;
  if (start < end) return runsOnDay(period, utcDay) && nowMins >= start && nowMins < end;
  if (start > end) {
    return (
      (runsOnDay(period, utcDay) && nowMins >= start) ||
      (runsOnDay(period, (utcDay + 6) % 7) && nowMins < end)
    );
  }
  return runsOnDay(period, utcDay);
};

const minutesUntilEnd = (period: Period, nowMins: number) => {
  const start = toMinutes(period.starts_at);
  const end = toMinutes(period.ends_at);
  if (start === end) return 1440;
  return end > nowMins ? end - nowMins : 1440 - nowMins + end;
};

type NextPeriod = { period: Period; offset: number; day: number };

const findNextPeriod = (periods: readonly Period[], utcDay: number, nowMins: number): NextPeriod | null => {
  for (let offset = 0; offset <= 7; offset++) {
    const day = (utcDay + offset) % 7;
    const upcoming = periods
      .filter((p) => {
        const start = toMinutes(p.starts_at);
        return Number.isFinite(start) && runsOnDay(p, day) && (offset > 0 || start > nowMins);
      })
      .sort((a, b) => toMinutes(a.starts_at) - toMinutes(b.starts_at));
    if (upcoming.length) return { period: upcoming[0], offset, day };
  }
  return null;
};

export type MealPeriodStatus =
  | { active: true; period: Period; activeIds: Set<string>; label: string }
  | { active: false; period: Period; activeIds: Set<string>; label: string }
  | null;

export const isItemInPeriod = (item: Item, status: MealPeriodStatus) =>
  !item.meal_period_ids.length ||
  (status?.active === true && item.meal_period_ids.some((id) => status.activeIds.has(id)));

export function resolveMealPeriod(
  periods: readonly Period[],
  clock: { day: string; time: string },
): MealPeriodStatus {
  const activePeriods = periods.filter((p) => p.is_active);
  if (!activePeriods.length) return null;
  const utcDay = weekdayOf(clock.day);
  const nowMins = toMinutes(clock.time);
  if (!Number.isFinite(utcDay) || !Number.isFinite(nowMins)) return null;
  const current = activePeriods
    .filter((p) => isPeriodOn(p, utcDay, nowMins))
    .sort((a, b) => minutesUntilEnd(a, nowMins) - minutesUntilEnd(b, nowMins));
  if (current.length) {
    const primary = current[0];
    return {
      active: true,
      period: primary,
      activeIds: new Set(current.map((p) => p.id)),
      label: `${primary.name} · till ${formatPeriodTime(primary.ends_at)}`,
    };
  }
  const next = findNextPeriod(activePeriods, utcDay, nowMins);
  if (next) {
    const dayLabel = next.offset === 0 ? '' : next.offset === 1 ? ' tomorrow' : ' ' + weekdayName[next.day];
    return {
      active: false,
      period: next.period,
      activeIds: new Set(),
      label: `Next: ${next.period.name}${dayLabel} at ${formatPeriodTime(next.period.starts_at)}`,
    };
  }
  return null;
}

export function itemMealPeriodName(
  item: Item,
  periods: readonly Period[],
  clock: { day: string; time: string },
): string | null {
  if (!item.meal_period_ids.length) return null;
  const activePool = periods.filter((p) => p.is_active && item.meal_period_ids.includes(p.id));
  const pool = activePool.length ? activePool : periods.filter((p) => item.meal_period_ids.includes(p.id));
  if (!pool.length) return null;
  const utcDay = weekdayOf(clock.day);
  const nowMins = toMinutes(clock.time);
  const next = Number.isFinite(utcDay) && Number.isFinite(nowMins) ? findNextPeriod(pool, utcDay, nowMins) : null;
  return (next?.period ?? pool[0]).name;
}

/** Tags are typed in lower case on the web; shown with a capital. */
export const tagLabel = (tag: string) => tag.trim().charAt(0).toUpperCase() + tag.trim().slice(1);

export function outletTags(items: readonly Item[], max = 8): string[] {
  const set = new Set<string>();
  for (const item of items) {
    for (const raw of item.tags) {
      const tag = raw.trim();
      if (tag) set.add(tag);
    }
  }
  return [...set].sort((a, b) => a.localeCompare(b)).slice(0, max);
}

const MAX_FAVOURITES = 25;
const MAX_FAVOURITES_BYTES = 2000;

export const favouritesKey = (personId: string) => 'blade.favs.' + personId;

export function parseFavourites(raw: string | null): Favourite[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const valid: Favourite[] = [];
    for (const entry of parsed) {
      if (
        entry &&
        typeof entry === 'object' &&
        typeof (entry as Favourite).outlet_id === 'string' &&
        typeof (entry as Favourite).item_id === 'string' &&
        Array.isArray((entry as Favourite).option_ids) &&
        (entry as Favourite).option_ids.every((id) => typeof id === 'string')
      ) {
        valid.push({
          outlet_id: (entry as Favourite).outlet_id,
          item_id: (entry as Favourite).item_id,
          option_ids: [...(entry as Favourite).option_ids],
        });
      }
    }
    return valid.slice(-MAX_FAVOURITES);
  } catch {
    return [];
  }
}

export function trimFavourites(favs: readonly Favourite[]): Favourite[] {
  const next = favs.slice(-MAX_FAVOURITES);
  while (next.length > 1 && JSON.stringify(next).length > MAX_FAVOURITES_BYTES) {
    next.shift();
  }
  return next;
}

/** Returns validated option_ids if all saved options still exist and satisfy item groups, else null. */
export function validOptionIds(item: Item, optionIds: readonly string[]): string[] | null {
  const unique = [...new Set(optionIds)];
  const known = new Set(item.groups.flatMap((g) => g.options.map((o) => o.id)));
  if (unique.some((id) => !known.has(id))) return null;
  const ok = item.groups.every((g) => {
    const count = g.options.filter((o) => unique.includes(o.id)).length;
    return (!g.required || count > 0) && (g.multiple || count <= 1);
  });
  return ok ? unique : null;
}
export type PayWith = 'counter' | 'online' | 'wallet';
type Cart = { lines: Line[]; note: string; coupon: string; fields: Record<string, string>; agree: boolean; pay: PayWith };
const empty = (): Cart => ({ lines: [], note: '', coupon: '', fields: {}, agree: false, pay: 'counter' });
export class MenuInteractor extends Store<{
  cart: Cart; outlet: string; busy: boolean; error: string;
  tokens: Record<number, string>; pending: PlaceOrderResponse | null;
}> {
  private carts = new Map<string, Cart>();
  private attempts = new Map<string, Map<string, string>>();
  constructor(private api: ApiClient, private base: string) {
    super({ cart: empty(), outlet: '', busy: false, error: '', tokens: {}, pending: null });
  }
  clearPending = () => this.update({ pending: null });
  clearQuantityError = () => {
    if (this.state.error === quantityLimitError) this.update({ error: '' });
  };
  outlet = (id: string) => {
    if (this.state.busy || this.state.outlet === id) return;
    this.carts.set(this.state.outlet, this.state.cart);
    this.update({ outlet: id, cart: this.carts.get(id) ?? empty(), error: '' });
  };
  change = (patch: Partial<Cart>) => {
    if (!this.state.busy) this.update({ cart: { ...this.state.cart, ...patch }, error: '' });
  };
  /** Adds a line, or raises the quantity of the same item with the same options. */
  add = (line: Line) => {
    if (this.state.busy) return false;
    const lines = this.state.cart.lines;
    const index = lines.findIndex((l) => l.item.id === line.item.id && l.ids.length === line.ids.length && l.ids.every((id) => line.ids.includes(id)));
    if (line.qty > 100 - (lines[index]?.qty ?? 0)) {
      this.update({ error: quantityLimitError });
      return false;
    }
    if (index < 0) this.change({ lines: [...lines, line] });
    else this.quantity(index, lines[index].qty + line.qty);
    return true;
  };
  /** Sets a line's quantity (1-100); zero removes it. */
  quantity = (index: number, qty: number) => {
    if (qty <= 0) this.remove(index);
    else this.change({ lines: this.state.cart.lines.map((l, i) => (i === index ? { ...l, qty: Math.min(100, qty) } : l)) });
  };
  remove = (index: number) => this.change({ lines: this.state.cart.lines.filter((_, i) => i !== index) });
  place = async (outlet: Outlet, clock?: { day: string; time: string }, pay: PayWith = 'counter'): Promise<PlaceOrderResponse | undefined> => {
    const { cart, busy } = this.state;
    if (busy) return;
    const items = new Map(outlet.items.map((item) => [item.id, item]));
    const periodStatus = clock ? resolveMealPeriod(outlet.periods, clock) : null;
    const invalid = cart.lines.some((line) => {
      const item = items.get(line.item.id);
      return (
        !item?.available ||
        (clock !== undefined && !isItemInPeriod(item, periodStatus)) ||
        line.ids.some((id) => !item.groups.some((g) => g.options.some((o) => o.id === id))) ||
        item.groups.some((g) => {
          const count = g.options.filter((o) => line.ids.includes(o.id)).length;
          return (g.required && !count) || (!g.multiple && count > 1);
        })
      );
    });
    if (!outlet.open || invalid) {
      this.update({ error: 'An item or outlet is unavailable. Review your cart.' });
      return;
    }
    const lines = cart.lines.map((line) => ({ ...line, item: items.get(line.item.id)! }));
    const repriced = lines.some(({ item, ids }, index) => {
      const previous = cart.lines[index].item;
      if (previous.price !== item.price || previous.tax_pct !== item.tax_pct) return true;
      const prices = new Map(previous.groups.flatMap((g) => g.options.map((o) => [o.id, o.price_delta] as const)));
      return item.groups.some((g) => g.options.some((o) => ids.includes(o.id) && prices.get(o.id) !== o.price_delta));
    });
    if (repriced) {
      this.update({ cart: { ...cart, lines }, error: 'Prices changed since you added these items' });
      return;
    }
    const required = outlet.fields.find((f) => f.is_required && !cart.fields[f.key]?.trim());
    if (required) {
      this.update({ error: 'Complete ' + required.label + '.' });
      return;
    }
    if (outlet.pages.some((p) => p.is_terms) && !cart.agree) {
      this.update({ error: 'Agree to the terms to place your order.' });
      return;
    }
    if (!cart.lines.length || cart.lines.length > 50) {
      this.update({ error: 'Choose between 1 and 50 item lines.' });
      return;
    }
    const body: Omit<PlaceOrderRequest, 'request_id'> = {
      outlet_id: outlet.outlet_id,
      items: cart.lines
        .map((l) => ({ item_id: l.item.id, qty: l.qty, option_ids: [...l.ids].sort() }))
        .sort((a, b) => {
          const left = JSON.stringify(a);
          const right = JSON.stringify(b);
          return left < right ? -1 : left > right ? 1 : 0;
        }),
      note: cart.note.trim() || undefined,
      coupon_code: cart.coupon.trim() || undefined,
      fields: Object.fromEntries(Object.keys(cart.fields).sort().map((key) => [key, cart.fields[key]])),
      agree_terms: cart.agree || undefined,
      pay_with: pay === 'wallet' ? pay : undefined,
    };
    const json = JSON.stringify(body);
    const attempts = this.attempts.get(outlet.outlet_id) ?? new Map<string, string>();
    let requestId = attempts.get(json);
    if (!requestId) {
      requestId =
        Date.now().toString(36) +
        '-' +
        Math.random().toString(36).slice(2) +
        '-' +
        Math.random().toString(36).slice(2);
      attempts.set(json, requestId);
      this.attempts.set(outlet.outlet_id, attempts);
    }
    this.update({ busy: true, error: '' });
    try {
      const receipt = await this.api.request<PlaceOrderResponse>(this.base + '/orders', 'POST', {
        ...body,
        request_id: requestId,
      });
      this.attempts.delete(outlet.outlet_id);
      this.update({ cart: empty(), pending: receipt, tokens: { ...this.state.tokens, [receipt.number]: receipt.token } });
      return receipt;
    } catch (e) {
      this.update({ error: message(e) });
    } finally {
      this.update({ busy: false });
    }
  };
}
