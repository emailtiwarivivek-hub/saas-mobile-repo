import type { Menu, PlaceOrderRequest, PlaceOrderResponse } from '../../lib/portal';
import { Store } from '../core';
import type { Portal } from '../customer-home/interactor';
import { message } from '../../lib/api';

export type Outlet = Menu['outlets'][number];
export type Item = Outlet['items'][number];
type Line = { item: Item; ids: string[]; qty: number };
export const unit = (line: Line) =>
  line.item.price +
  line.item.groups
    .flatMap((g) => g.options)
    .filter((o) => line.ids.includes(o.id))
    .reduce((s, o) => s + o.price_delta, 0);
type Cart = { lines: Line[]; note: string; coupon: string; fields: Record<string, string>; agree: boolean };
const empty = (): Cart => ({ lines: [], note: '', coupon: '', fields: {}, agree: false });
export class MenuInteractor extends Store<{ cart: Cart; outlet: string; busy: boolean; error: string }> {
  private carts = new Map<string, Cart>();
  private attempts = new Map<string, { body: string; id: string }>();
  constructor(private rib: Portal) {
    super({ cart: empty(), outlet: '', busy: false, error: '' });
  }
  outlet = (id: string) => {
    if (this.state.busy || this.state.outlet === id) return;
    this.carts.set(this.state.outlet, this.state.cart);
    this.update({ outlet: id, cart: this.carts.get(id) ?? empty(), error: '' });
  };
  change = (patch: Partial<Cart>) => {
    if (!this.state.busy) this.update({ cart: { ...this.state.cart, ...patch }, error: '' });
  };
  add = (line: Line) => this.change({ lines: [...this.state.cart.lines, line] });
  remove = (index: number) => this.change({ lines: this.state.cart.lines.filter((_, i) => i !== index) });
  place = async (outlet: Outlet): Promise<PlaceOrderResponse | undefined> => {
    const { cart, busy } = this.state;
    if (busy) return;
    const invalid = cart.lines.some((line) => {
      const item = outlet.items.find((i) => i.id === line.item.id);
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
      items: cart.lines.map((l) => ({ item_id: l.item.id, qty: l.qty, option_ids: l.ids })),
      note: cart.note.trim() || undefined,
      coupon_code: cart.coupon.trim() || undefined,
      fields: cart.fields,
      agree_terms: cart.agree || undefined,
    };
    const json = JSON.stringify(body);
    let attempt = this.attempts.get(outlet.outlet_id);
    if (!attempt || attempt.body !== json) {
      attempt = {
        body: json,
        id:
          Date.now().toString(36) +
          '-' +
          Math.random().toString(36).slice(2) +
          '-' +
          Math.random().toString(36).slice(2),
      };
      this.attempts.set(outlet.outlet_id, attempt);
    }
    this.update({ busy: true, error: '' });
    try {
      const receipt = await this.rib.deps.api.request<PlaceOrderResponse>(this.rib.base + '/orders', 'POST', {
        ...body,
        request_id: attempt.id,
      });
      this.attempts.delete(outlet.outlet_id);
      this.update({ cart: empty() });
      return receipt;
    } catch (e) {
      this.update({ error: message(e) });
    } finally {
      this.update({ busy: false });
    }
  };
}
