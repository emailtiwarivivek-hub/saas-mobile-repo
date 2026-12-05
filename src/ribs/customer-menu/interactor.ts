import type { Menu, PlaceOrderRequest, PlaceOrderResponse } from '../../lib/portal';
import { Store } from '../core';
import { message, type ApiClient } from '../../lib/api';

export type Outlet = Menu['outlets'][number];
export type Item = Outlet['items'][number];
export const quantityLimitError = 'You can have at most 100 of this item';
type Line = { item: Item; ids: string[]; qty: number };
export const unit = (line: Line) =>
  line.item.price +
  line.item.groups
    .flatMap((g) => g.options)
    .filter((o) => line.ids.includes(o.id))
    .reduce((s, o) => s + o.price_delta, 0);
type Cart = { lines: Line[]; note: string; coupon: string; fields: Record<string, string>; agree: boolean };
const empty = (): Cart => ({ lines: [], note: '', coupon: '', fields: {}, agree: false });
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
  place = async (outlet: Outlet): Promise<PlaceOrderResponse | undefined> => {
    const { cart, busy } = this.state;
    if (busy) return;
    const items = new Map(outlet.items.map((item) => [item.id, item]));
    const invalid = cart.lines.some((line) => {
      const item = items.get(line.item.id);
      return (
        !item?.available ||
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
      if (previous.price !== item.price) return true;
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
