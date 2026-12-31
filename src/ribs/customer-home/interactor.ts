import type { Dependencies } from '../root/builder';
import type { Fitness, HelpRequest, Home, Menu, OrderSummary, Pass, PortalProfile, RequestInput, Requests, TableBooking, TableBookingInput, Workout, WorkoutInput } from '../../lib/portal';
import { verticalConfig } from '../../verticals';

export const openOrder = (order: OrderSummary) => ['placed', 'preparing', 'ready'].includes(order.status);
export function shipmentLabel(status: string) {
  const words = status.replace(/_/g, ' ').trim().toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}
export function ordersOf(home?: Home) {
  const orders = new Map<number, OrderSummary>();
  for (const order of [...(home?.orders ?? []), ...(home?.room_orders ?? [])])
    orders.set(order.number, order);
  return [...orders.values()].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
}
export class CustomerHomeInteractor {
  readonly config;
  private readonly currencyFormat;
  private readonly dateFormat;
  private readonly clockFormat;
  private readonly calendarDateFormat = new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeZone: 'UTC',
  });
  private readonly dayFormat = new Intl.DateTimeFormat(undefined, {
    weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC',
  });
  constructor(
    readonly deps: Dependencies,
    readonly profile: PortalProfile,
    readonly email: string,
    readonly picker: (() => void) | undefined,
    readonly logout: () => void,
  ) {
    this.config = verticalConfig(profile.vertical, profile.kind);
    this.currencyFormat = new Intl.NumberFormat(undefined, { style: 'currency', currency: profile.currency });
    this.dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: profile.timezone });
    this.clockFormat = new Intl.DateTimeFormat('en-GB', {
      timeZone: profile.timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    });
  }
  get base() {
    return '/api/portal/people/' + encodeURIComponent(this.profile.person_id);
  }
  home = () => this.deps.api.request<Home>(this.base + '/home');
  get requestsKey() {
    return ['portal', this.profile.tenant_id, this.profile.person_id, 'requests'] as const;
  }
  listRequests = () => this.deps.api.request<Requests>(this.base + '/requests');
  sendRequest = (input: RequestInput) => this.deps.api.request<HelpRequest>(this.base + '/requests', 'POST', input);
  cancelRequest = (id: string) => this.deps.api.request<void>(this.base + '/requests/' + encodeURIComponent(id), 'DELETE');
  pass = () => this.deps.api.request<Pass>(this.base + '/pass');
  get fitnessKey() {
    return ['portal', this.profile.tenant_id, this.profile.person_id, 'fitness'] as const;
  }
  fitness = () => this.deps.api.request<Fitness>(this.base + '/fitness');
  saveWorkout = (input: WorkoutInput) => this.deps.api.request<Workout>(this.base + '/workouts', 'POST', input);
  deleteWorkout = (id: string) => this.deps.api.request<void>(this.base + '/workouts/' + encodeURIComponent(id), 'DELETE');
  saveBodyWeight = (on_date: string, kg: number) => this.deps.api.request<{ on_date: string; kg: number }>(this.base + '/body-weights', 'POST', { on_date, kg });
  deleteBodyWeight = (on_date: string) => this.deps.api.request<void>(this.base + '/body-weights/' + on_date, 'DELETE');
  setHomeworkDone = (id: string, done: boolean) => this.deps.api.request<{ done: boolean }>(this.base + '/homework/' + encodeURIComponent(id), 'POST', { done });
  bookTable = (input: TableBookingInput) => this.deps.api.request<TableBooking>(this.base + '/table-bookings', 'POST', input);
  cancelTable = (id: string) => this.deps.api.request<void>(this.base + '/table-bookings/' + encodeURIComponent(id), 'DELETE');
  cancelOrder = (number: number) =>
    this.deps.api.request<{ status: 'cancelled' }>(this.base + '/orders/' + number + '/cancel', 'POST');
  payBill = (id: string) => this.deps.api.request<{ url: string }>(this.base + '/bills/' + encodeURIComponent(id) + '/payment_link', 'POST');
  payOrder = (token: string) => this.deps.api.request<{ url: string }>('/api/public/feedback/' + encodeURIComponent(token) + '/pay', 'POST');
  topUp = (amount_paise: number) => this.deps.api.request<{ url: string }>(this.base + '/wallet/payment_link', 'POST', { amount_paise });
  menu = () => this.deps.api.request<Menu>(this.base + '/menu');
  money = (amount: number) => this.currencyFormat.format(amount);
  /** For the small figure tiles: exact, and short (₹1.5M) only from 1,00,000 so a figure never wraps. */
  shortMoney = (amount: number) => Math.abs(amount) < 100000 ? this.money(amount) :
    new Intl.NumberFormat(undefined, { style: 'currency', currency: this.profile.currency, notation: 'compact', maximumFractionDigits: 1 }).format(amount);
  date = (value: string) =>
    (value.length === 10 ? this.calendarDateFormat : this.dateFormat).format(new Date(value));
  /** Weekday, day and month of a calendar date, for day buttons. */
  weekday = (day: string) => this.dayFormat.format(new Date(day));
  /** Day and 24-hour time, the same clock as every other time in the app. */
  timestamp = (value: string) => this.date(value) + ', ' + this.clock(Date.parse(value)).time;
  clock = (at = Date.now()) => {
    const parts = this.clockFormat.formatToParts(at);
    const get = (key: string) => parts.find((p) => p.type === key)!.value;
    return {
      day: [get('year'), get('month'), get('day')].join('-'),
      time: get('hour') + ':' + get('minute'),
    };
  };
  nextMidnight(day: string) {
    // Find the first minute of the next local day, including across DST changes.
    let low = Math.floor(Date.now() / 60000);
    let high = low + 48 * 60;
    while (low < high) {
      const mid = Math.floor((low + high) / 2);
      if (this.clock(mid * 60000).day === day) low = mid + 1;
      else high = mid;
    }
    return low * 60000;
  }
}
export type Portal = CustomerHomeInteractor;
