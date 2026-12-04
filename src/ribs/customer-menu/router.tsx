import { useEffect, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { Action, Card, Chip, Copy, DetailSheet, ListPage, Notice, Pill } from '../../ui';
import { type, useTheme } from '../../theme';
import type { Menu, PlaceOrderResponse } from '../../lib/portal';
import type { Portal } from '../customer-home/interactor';
import { useStore } from '../core';
import { MenuInteractor, unit, type Item, type Outlet } from './interactor';

const wrap = { flexDirection: 'row', flexWrap: 'wrap', gap: 8 } as const;
function ItemSheet({
  rib,
  item,
  add,
  close,
}: {
  rib: Portal;
  item: Item;
  add: (ids: string[], qty: number) => void;
  close: () => void;
}) {
  const [ids, setIds] = useState<string[]>([]),
    [qty, setQty] = useState(1);
  const valid = item.groups.every((g) => !g.required || g.options.some((o) => ids.includes(o.id)));
  return (
    <DetailSheet close={close}>
      <ListPage>
        <Copy heading>{item.name}</Copy>
        {item.groups.map((g) => (
          <Card key={g.id}>
            <Copy heading>{g.name}</Copy>
            <Copy muted>
              {g.required ? 'Required' : 'Optional'} · {g.multiple ? 'Choose any' : 'Choose one'}
            </Copy>
            <View style={wrap}>
              {g.options.map((o) => (
                <Chip
                  key={o.id}
                  selected={ids.includes(o.id)}
                  label={o.name + (o.price_delta ? ' · ' + rib.money(o.price_delta) : '')}
                  onPress={() => {
                    if (ids.includes(o.id)) setIds(ids.filter((id) => id !== o.id));
                    else
                      setIds([
                        ...(g.multiple ? ids : ids.filter((id) => !g.options.some((opt) => opt.id === id))),
                        o.id,
                      ]);
                  }}
                />
              ))}
            </View>
          </Card>
        ))}
        <Copy heading>Quantity · {qty}</Copy>
        <View style={wrap}>
          <Action label="Decrease quantity" disabled={qty <= 1} onPress={() => setQty(qty - 1)} />
          <Action label="Increase quantity" disabled={qty >= 100} onPress={() => setQty(qty + 1)} />
        </View>
        <Action
          primary
          label={'Add to cart · ' + rib.money(unit({ item, ids, qty }) * qty)}
          disabled={!valid}
          onPress={() => add(ids, qty)}
        />
      </ListPage>
    </DetailSheet>
  );
}
function Field({
  label,
  value,
  change,
  kind = 'text',
  busy,
}: {
  label: string;
  value: string;
  change: (s: string) => void;
  kind?: string;
  busy: boolean;
}) {
  const c = useTheme();
  return (
    <View style={{ gap: 4 }}>
      <Copy>{label}</Copy>
      <TextInput
        accessibilityLabel={label}
        value={value}
        editable={!busy}
        onChangeText={change}
        multiline={kind === 'textarea'}
        keyboardType={kind === 'number' ? 'numeric' : kind === 'email' ? 'email-address' : 'default'}
        style={[
          type.text,
          {
            color: c.ink,
            backgroundColor: c.tile,
            minHeight: 48,
            padding: 12,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: c.line,
          },
        ]}
      />
    </View>
  );
}
function CartSheet({
  rib,
  flow,
  outlet,
  close,
  placed,
}: {
  rib: Portal;
  flow: MenuInteractor;
  outlet: Outlet;
  close: () => void;
  placed: (r: PlaceOrderResponse) => void;
}) {
  const { cart, busy, error } = useStore(flow);
  const terms = outlet.pages.filter((p) => p.is_terms);
  return (
    <DetailSheet close={close} locked={busy}>
      <ListPage>
        <Copy heading>Your cart</Copy>
        <Copy muted>
          {outlet.outlet} · {outlet.payment_mode === 'cash' ? 'Pay at the counter' : 'Charge to account'}
        </Copy>
        {cart.lines.map((line, i) => (
          <Card key={i}>
            <Copy>
              {line.qty} × {line.item.name} · {rib.money(unit(line) * line.qty)}
            </Copy>
            <Copy muted>
              {line.item.groups
                .flatMap((g) => g.options)
                .filter((o) => line.ids.includes(o.id))
                .map((o) => o.name)
                .join(', ')}
            </Copy>
            <Action label={'Remove ' + line.item.name} disabled={busy} onPress={() => flow.remove(i)} />
          </Card>
        ))}
        {!cart.lines.length && <Copy muted>Your cart is empty.</Copy>}
        <Field
          label="Order note"
          kind="textarea"
          value={cart.note}
          change={(note) => flow.change({ note })}
          busy={busy}
        />
        <Field label="Coupon" value={cart.coupon} change={(coupon) => flow.change({ coupon })} busy={busy} />
        {[...outlet.fields]
          .sort((a, b) => a.sort_order - b.sort_order)
          .map((f) => {
            const label = f.label + (f.is_required ? ' (required)' : ''),
              value = cart.fields[f.key] ?? '';
            const change = (s: string) => flow.change({ fields: { ...cart.fields, [f.key]: s } });
            return f.type === 'select' ? (
              <View key={f.key} style={{ gap: 8 }}>
                <Copy>{label}</Copy>
                <View style={wrap}>
                  {f.options.map((o) => (
                    <Chip key={o} label={o} selected={value === o} onPress={() => change(o)} />
                  ))}
                </View>
              </View>
            ) : (
              <Field key={f.key} label={label} value={value} change={change} kind={f.type} busy={busy} />
            );
          })}
        {terms.map((p) => (
          <Card key={p.id}>
            <Copy heading>{p.title}</Copy>
            <Copy>{p.body}</Copy>
          </Card>
        ))}
        {!!terms.length && (
          <Pressable
            disabled={busy}
            accessibilityRole="checkbox"
            aria-checked={cart.agree}
            accessibilityState={{ checked: cart.agree }}
            accessibilityLabel="Agree to terms"
            onPress={() => flow.change({ agree: !cart.agree })}
            style={{ minHeight: 48, justifyContent: 'center' }}
          >
            <Copy>{cart.agree ? '☑' : '☐'} I agree to the terms</Copy>
          </Pressable>
        )}
        <Copy heading>Subtotal · {rib.money(cart.lines.reduce((s, l) => s + unit(l) * l.qty, 0))}</Copy>
        <Notice text={error} />
        <Action
          primary
          disabled={busy || !cart.lines.length}
          label={busy ? 'Placing order…' : 'Place order'}
          onPress={async () => {
            const receipt = await flow.place(outlet);
            if (receipt) placed(receipt);
          }}
        />
      </ListPage>
    </DetailSheet>
  );
}
export function CustomerMenuRouter({
  rib,
  flow,
  menu,
  placed,
  refresh,
  refreshing,
}: {
  rib: Portal;
  flow: MenuInteractor;
  menu: Menu;
  placed: (r: PlaceOrderResponse) => void;
  refresh: () => void;
  refreshing: boolean;
}) {
  const state = useStore(flow),
    [category, setCategory] = useState<string | null>(null),
    [item, setItem] = useState<Item | null>(null),
    [cart, showCart] = useState(false);
  const outlet = menu.outlets.find((o) => o.outlet_id === state.outlet) ?? menu.outlets[0];
  useEffect(() => {
    if (outlet) flow.outlet(outlet.outlet_id);
  }, [flow, outlet]);
  const itemCount = state.cart.lines.reduce((count, line) => count + line.qty, 0);
  const categories = [...new Set(outlet?.items.map((i) => i.category))];
  const selected = category && categories.includes(category) ? category : null;
  return (
    <>
      <ListPage refresh={refresh} refreshing={refreshing}>
        {!outlet ? (
          <Copy muted>No outlets available.</Copy>
        ) : (
          <>
            {menu.outlets.length > 1 && (
              <View style={wrap}>
                {menu.outlets.map((o) => (
                  <Chip
                    key={o.outlet_id}
                    label={o.outlet}
                    selected={o === outlet}
                    onPress={() => {
                      flow.outlet(o.outlet_id);
                      setCategory(null);
                    }}
                  />
                ))}
              </View>
            )}
            <Copy heading>{outlet.outlet}</Copy>
            <Copy muted>
              {!outlet.open
                ? 'Outlet closed'
                : outlet.payment_mode === 'cash'
                  ? 'Pay at the counter'
                  : 'Charge to account'}
            </Copy>
            {!!categories.length && (
              <View style={wrap}>
                <Chip label="All" selected={!selected} onPress={() => setCategory(null)} />
                {categories.map((c) => (
                  <Chip key={c} label={c} selected={selected === c} onPress={() => setCategory(c)} />
                ))}
              </View>
            )}
            {!outlet.items.length && <Copy muted>No items on the menu.</Copy>}
            {outlet.items
              .filter((i) => !selected || i.category === selected)
              .map((i) => (
                <Pressable
                  key={i.id}
                  accessibilityRole="button"
                  accessibilityLabel={i.name + ', ' + rib.money(i.price)}
                  disabled={!outlet.open || !i.available || state.cart.lines.length >= 50}
                  onPress={() => setItem(i)}
                  accessibilityState={{
                    disabled: !outlet.open || !i.available || state.cart.lines.length >= 50,
                  }}
                  style={{ opacity: outlet.open && i.available ? 1 : 0.65 }}
                >
                  <Card style={{ borderRadius: rib.config.radius }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <View style={{ flex: 1 }}>
                        <Copy heading>{i.name}</Copy>
                      </View>
                      <Pill text={rib.money(i.price)} accent={rib.config.accent} />
                    </View>
                    {!outlet.open ? (
                      <Copy muted>Outlet closed</Copy>
                    ) : (
                      !i.available && <Copy muted>Currently unavailable</Copy>
                    )}
                    {!!i.tags.length && <Copy muted>{i.tags.join(' · ')}</Copy>}
                  </Card>
                </Pressable>
              ))}
          </>
        )}
      </ListPage>
      {!!state.cart.lines.length && (
        <View style={{ paddingHorizontal: 16 }}>
          <Action
            primary
            label={
              itemCount + (itemCount === 1 ? ' item · ' : ' items · ') +
              rib.money(state.cart.lines.reduce((s, l) => s + unit(l) * l.qty, 0)) +
              '   View cart'
            }
            onPress={() => showCart(true)}
          />
        </View>
      )}
      {item && (
        <ItemSheet
          rib={rib}
          item={item}
          close={() => setItem(null)}
          add={(ids, qty) => {
            flow.add({ item, ids, qty });
            setItem(null);
          }}
        />
      )}
      {cart && outlet && (
        <CartSheet
          rib={rib}
          flow={flow}
          outlet={outlet}
          close={() => showCart(false)}
          placed={(receipt) => {
            showCart(false);
            placed(receipt);
          }}
        />
      )}
    </>
  );
}
