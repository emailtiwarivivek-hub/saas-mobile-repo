import { Entrance, EntranceGroup, RefreshRow, useBump, useTransition } from '../../motion';
import { createElement, useEffect, useState, type ReactNode } from 'react';
import { Animated, ScrollView, View, Text, TextInput } from 'react-native';
import {
  Beef, CakeSlice, ChevronRight, Coffee, Cookie, Croissant, CupSoda, Drumstick, Egg, Fish, IceCreamCone, LayoutGrid,
  Leaf, Pizza, Salad, Sandwich, ShoppingBag, Soup, Store, Utensils, Wine, type LucideIcon,
} from 'lucide-react-native';
import { AddStepper, Checkbox, EmptyState, Pressable, Action, Card, Chip, Copy, DetailSheet, ListPage, Notice, SearchField } from '../../ui';
import { inkOn, shadow, type, useTheme } from '../../theme';
import type { Menu, PlaceOrderResponse } from '../../lib/portal';
import type { Portal } from '../customer-home/interactor';
import { useStore } from '../core';
import { MenuInteractor, quantityLimitError, unit, type Item, type Outlet } from './interactor';

const wrap = { flexDirection: 'row', flexWrap: 'wrap', gap: 8 } as const;
const rowStyle = { flexDirection: 'row', alignItems: 'center', gap: 8 } as const;

const categoryIcons: [RegExp, LucideIcon][] = [
  [/coffee|tea|chai|brew|espresso|latte/i, Coffee], [/pizza/i, Pizza], [/salad|bowl|healthy/i, Salad],
  [/cake|dessert|sweet|bakery|pastr/i, CakeSlice], [/soup/i, Soup], [/sandwich|burger|snack|wrap|roll/i, Sandwich],
  [/drink|juice|beverage|shake|soda|cold|smoothie/i, CupSoda], [/ice ?cream|gelato/i, IceCreamCone],
  [/breakfast|croissant|morning/i, Croissant], [/chicken|non.?veg|kebab/i, Drumstick], [/meat|beef|mutton|grill/i, Beef],
  [/egg/i, Egg], [/fish|sea|prawn/i, Fish], [/cookie|biscuit/i, Cookie], [/wine|bar|beer|cocktail/i, Wine],
  [/veg|green|thali|meal/i, Leaf],
];
const iconFor = (text: string) => categoryIcons.find(([pattern]) => pattern.test(text))?.[1] ?? Utensils;

function ItemArt({ item, size, height }: { item: Item; size: number; height: number }) {
  const c = useTheme();
  return (
    <View style={{ height, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c.tile }}>
      {createElement(iconFor(item.category + ' ' + item.name), { size, color: c.muted, strokeWidth: 1.5 })}
    </View>
  );
}

function ItemSheet({
  rib,
  item,
  inCart,
  error,
  add,
  close,
}: {
  rib: Portal;
  item: Item;
  inCart: number;
  error: string;
  add: (ids: string[], qty: number) => void;
  close: () => void;
}) {
  const c = useTheme();
  const [ids, setIds] = useState<string[]>([]),
    [qty, setQty] = useState(1);
  const valid = item.groups.every((g) => !g.required || g.options.some((o) => ids.includes(o.id)));
  const missing = item.groups.find((g) => g.required && !g.options.some((o) => ids.includes(o.id)));
  return (
    <DetailSheet close={close}>
      <ListPage>
        <ItemArt item={item} size={64} height={160} />
        <View style={{ gap: 4 }}>
          <Copy heading>{item.name}</Copy>
          <Text style={[type.heading, type.mono, { color: c.ink }]}>{rib.money(item.price)}</Text>
          {!!item.tags.length && <Copy muted>{item.tags.join(' · ')}</Copy>}
          {inCart > 0 && <Copy muted>{inCart} already in your cart</Copy>}
        </View>
        {item.groups.map((g) => (
          <Card key={g.id}>
            <View style={rowStyle}>
              <View style={{ flex: 1 }}><Copy heading>{g.name}</Copy></View>
              <Text style={[type.label, { color: g.required ? rib.config.accent : c.muted }]}>{g.required ? 'Required' : 'Optional'}</Text>
            </View>
            <Copy muted>{g.multiple ? 'Choose any' : 'Choose one'}</Copy>
            <View style={wrap}>
              {g.options.map((o) => (
                <Chip
                  key={o.id}
                  selected={ids.includes(o.id)}
                  label={o.name + (o.price_delta ? ' · +' + rib.money(o.price_delta) : '')}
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
        <Notice text={error} />
        <View style={[rowStyle, { gap: 16 }]}>
          <AddStepper wide qty={qty} label={item.name} accent={rib.config.accent} disabled={qty >= 100}
            add={() => setQty(Math.min(100, qty + 1))} remove={() => setQty(Math.max(1, qty - 1))} />
          <View style={{ flex: 1 }}>
            <Action
              primary
              label={valid ? 'Add · ' + rib.money(unit({ item, ids, qty }) * qty) : 'Choose ' + missing!.name}
              disabled={!valid}
              onPress={() => add(ids, qty)}
            />
          </View>
        </View>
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
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: 4 }}>
      <Text style={[type.label, { color: c.muted }]}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        value={value}
        editable={!busy}
        onChangeText={change}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        multiline={kind === 'textarea'}
        keyboardType={kind === 'number' ? 'numeric' : kind === 'email' ? 'email-address' : 'default'}
        placeholderTextColor={c.muted}
        style={[
          type.text,
          {
            color: c.ink,
            backgroundColor: c.tile,
            minHeight: 48,
            padding: 12,
            borderRadius: 12,
            borderWidth: 1.5,
            borderColor: focused ? c.focus : 'transparent',
          },
        ]}
      />
    </View>
  );
}

function BillRow({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  const c = useTheme();
  const style = strong ? [type.label, { fontSize: 16 }] : [type.text, { fontSize: 14 }];
  return (
    <View style={[rowStyle, { justifyContent: 'space-between' }]}>
      <Text style={[...style, { color: strong ? c.ink : c.muted }]}>{label}</Text>
      <Text style={[...style, type.mono, { color: c.ink }]}>{value}</Text>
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
  const c = useTheme();
  const { cart, busy, error } = useStore(flow);
  const terms = outlet.pages.filter((p) => p.is_terms);
  const subtotal = cart.lines.reduce((s, l) => s + unit(l) * l.qty, 0);
  const shake = useBump(error, true);
  return (
    <DetailSheet close={close} locked={busy}>
      <ListPage>
        <View style={{ gap: 2 }}>
          <Copy heading>Your cart</Copy>
          <Copy muted>
            {outlet.outlet} · {outlet.payment_mode === 'cash' ? 'Pay at the counter' : 'Charge to account'}
          </Copy>
        </View>
        {cart.lines.length ? (
          <Card style={{ gap: 0, paddingVertical: 8 }}>
            <View style={[rowStyle, { justifyContent: 'space-between', paddingBottom: 4 }]}>
              <Text style={[c.heading, { color: c.ink }]}>Items</Text>
              <Text style={[type.label, { color: c.muted }]}>{cart.lines.reduce((n, l) => n + l.qty, 0)} {cart.lines.reduce((n, l) => n + l.qty, 0) === 1 ? 'item' : 'items'}</Text>
            </View>
            {cart.lines.map((line, i) => {
              const options = line.item.groups
                .flatMap((g) => g.options)
                .filter((o) => line.ids.includes(o.id))
                .map((o) => o.name)
                .join(', ');
              return (
                <Entrance key={line.item.id + '/' + line.ids.join(',')}>
                  {/* Like a delivery app's cart line: picture, name and options, then the stepper with the line price under it. */}
                  <View style={[rowStyle, { gap: 12, paddingVertical: 12, alignItems: 'flex-start' }]}>
                    <View style={{ width: 56 }}><ItemArt item={line.item} size={24} height={56} /></View>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text numberOfLines={2} style={[type.label, { color: c.ink }]}>{line.item.name}</Text>
                      {!!options && <Text numberOfLines={2} style={[type.text, { fontSize: 13, lineHeight: 18, color: c.muted }]}>{options}</Text>}
                      <Text style={[type.text, { fontSize: 13, lineHeight: 18, color: c.muted }]}>{rib.money(unit(line))} each</Text>
                    </View>
                    <View style={{ alignItems: 'flex-end', gap: 6 }}>
                      <AddStepper qty={line.qty} label={line.item.name} accent={rib.config.accent} disabled={busy || line.qty >= 100}
                        add={() => flow.quantity(i, line.qty + 1)} remove={() => !busy && flow.quantity(i, line.qty - 1)} />
                      <Text style={[type.label, type.mono, { color: c.ink, fontWeight: '600' }]}>{rib.money(unit(line) * line.qty)}</Text>
                    </View>
                  </View>
                </Entrance>
              );
            })}
            <View style={{ borderTopWidth: 1, borderColor: c.line, paddingTop: 10, paddingBottom: 4, alignItems: 'center' }}>
              <Text style={[type.text, { color: c.muted, fontSize: 14 }]}>Forgot something?{' '}
                <Text accessibilityRole="button" onPress={busy ? undefined : close} style={{ color: c.dark ? rib.config.tint : rib.config.accent, fontWeight: '600' }}>Add more items</Text>
              </Text>
            </View>
          </Card>
        ) : (
          <EmptyState text="Your cart is empty." action={<Action label="Back to menu" onPress={close} />} />
        )}
        <Card>
          <Field label="Note for the kitchen" kind="textarea" value={cart.note} change={(note) => flow.change({ note })} busy={busy} />
          <Field label="Coupon" value={cart.coupon} change={(coupon) => flow.change({ coupon })} busy={busy} />
          {[...outlet.fields]
            .sort((a, b) => a.sort_order - b.sort_order)
            .map((f) => {
              const label = f.label + (f.is_required ? ' (required)' : ''),
                value = cart.fields[f.key] ?? '';
              const change = (s: string) => flow.change({ fields: { ...cart.fields, [f.key]: s } });
              return f.type === 'select' ? (
                <View key={f.key} style={{ gap: 8 }}>
                  <Text style={[type.label, { color: c.muted }]}>{label}</Text>
                  <View style={wrap}>
                    {f.options.map((o) => (
                      <Chip key={o} label={o} selected={value === o} onPress={busy ? undefined : () => change(o)} />
                    ))}
                  </View>
                </View>
              ) : (
                <Field key={f.key} label={label} value={value} change={change} kind={f.type} busy={busy} />
              );
            })}
        </Card>
        {terms.map((p) => (
          <Card key={p.id}>
            <Copy heading>{p.title}</Copy>
            <Copy muted>{p.body}</Copy>
          </Card>
        ))}
        {terms.length > 0 && <Checkbox label="I agree to the terms above" checked={cart.agree} disabled={busy} change={(agree) => flow.change({ agree })} />}
        <Card>
          <Copy heading>Bill details</Copy>
          <BillRow label="Item total" value={rib.money(subtotal)} />
          {!!cart.coupon.trim() && <BillRow label="Coupon" value="Applied when placed" />}
          <View style={{ height: 1, backgroundColor: c.line, marginVertical: 4 }} />
          <BillRow strong label="Estimated total" value={rib.money(subtotal)} />
        </Card>
        {!!error && (
          <Animated.View style={{ transform: [{ scale: shake }], padding: 12, borderRadius: 12, backgroundColor: c.tile }}>
            <Notice text={error} />
          </Animated.View>
        )}
        <Action
          primary
          loading={busy}
          disabled={!cart.lines.length}
          label={busy ? 'Placing order' : 'Place order'}
          onPress={async () => {
            const receipt = await flow.place(outlet);
            if (receipt) placed(receipt);
          }}
        />
      </ListPage>
    </DetailSheet>
  );
}

function CategoryRail({ categories, selected, select, accent }: { categories: string[]; selected: string | null; select: (c: string | null) => void; accent: string }) {
  const c = useTheme();
  const entries: [string | null, string][] = [[null, 'All'], ...categories.map((x) => [x, x] as [string, string])];
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 4 }}>
      {entries.map(([value, label]) => {
        const on = value === selected;
        return (
          <Pressable key={label} accessibilityRole="tab" aria-selected={on} accessibilityState={{ selected: on }} accessibilityLabel={label}
            onPress={() => select(value)} style={{ width: 76, alignItems: 'center', gap: 4, paddingTop: 4 }}>
            <View style={{ width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center',
              ...shadow, backgroundColor: on ? accent : c.paper, borderWidth: c.dark && !on ? 1 : 0, borderColor: c.line }}>
              {createElement(value === null ? LayoutGrid : iconFor(label), { size: 24, color: on ? inkOn(accent) : c.ink, strokeWidth: 1.75 })}
            </View>
            <Text numberOfLines={2} style={{ fontSize: 12, lineHeight: 15, textAlign: 'center', color: on ? c.ink : c.muted, fontWeight: on ? '600' : '500' }}>{label}</Text>
            <RailMark on={on} accent={accent} />
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
function RailMark({ on, accent }: { on: boolean; accent: string }) {
  const shown = useTransition(on ? 1 : 0);
  return <Animated.View style={{ height: 3, width: 28, borderRadius: 2, backgroundColor: accent, opacity: shown, transform: [{ scaleX: shown }] }} />;
}

export function CustomerMenuRouter({
  initialItem, consumeInitialItem,
  rib,
  flow,
  menu,
  placed,
  refresh,
  refreshing,
  header,
  buyAgain,
}: {
  rib: Portal;
  flow: MenuInteractor;
  initialItem: Item | null;
  consumeInitialItem: () => void;
  menu: Menu;
  placed: (r: PlaceOrderResponse) => void;
  refresh: () => void;
  refreshing: boolean;
  /** Shown above the outlet and grid, e.g. the live order on Home. */
  header?: ReactNode;
  /** Names of items the customer has ordered before: tagged and listed first. */
  buyAgain?: Set<string>;
}) {
  const state = useStore(flow),
    [category, setCategory] = useState<string | null>(null),
    [query, setQuery] = useState(''),
    [item, setItem] = useState<Item | null>(initialItem),
    [cart, showCart] = useState(false),
    [gridWidth, setGridWidth] = useState(0);
  useEffect(() => { if (initialItem) consumeInitialItem(); }, [initialItem, consumeInitialItem]);
  const outlet = menu.outlets.find((o) => o.outlet_id === state.outlet) ?? menu.outlets[0];
  useEffect(() => {
    if (outlet) flow.outlet(outlet.outlet_id);
  }, [flow, outlet]);
  const itemCount = state.cart.lines.reduce((count, line) => count + line.qty, 0);
  const subtotal = state.cart.lines.reduce((sum, line) => sum + unit(line) * line.qty, 0);
  const c = useTheme();
  const accent = rib.config.accent;
  const cartVisibility = useTransition(itemCount > 0 ? 1 : 0);
  const cartScale = useBump(itemCount + '/' + subtotal, true);
  const categories = [...new Set(outlet?.items.map((i) => i.category))];
  const selected = category && categories.includes(category) ? category : null;
  const needle = query.trim().toLowerCase();
  const items = (outlet?.items ?? []).filter(
    (i) => (!selected || i.category === selected) &&
      (!needle || (i.name + ' ' + i.category + ' ' + i.tags.join(' ')).toLowerCase().includes(needle)),
  );
  const column = gridWidth ? (gridWidth - 20) / 3 : 0;
  const countOf = (id: string) => state.cart.lines.reduce((n, l) => (l.item.id === id ? n + l.qty : n), 0);
  const plainIndex = (id: string) => state.cart.lines.findIndex((l) => l.item.id === id && !l.ids.length);
  const removeItem = (id: string) => {
    const lines = state.cart.lines;
    const matches = lines.filter(line => line.item.id === id);
    if (matches.length > 1) showCart(true);
    else if (matches.length === 1) flow.quantity(lines.indexOf(matches[0]), matches[0].qty - 1);
  };
  const selectItem = (selection: Item | null) => {
    flow.clearQuantityError();
    setItem(selection);
  };
  return (
    <>
      {outlet && (
        <View style={{ gap: 8, paddingBottom: 4 }}>
          <View style={{ paddingHorizontal: 16 }}>
            <SearchField value={query} change={setQuery} label={'Search ' + outlet.outlet} />
          </View>
          {categories.length > 1 && <CategoryRail categories={categories} selected={selected} select={setCategory} accent={accent} />}
        </View>
      )}
      <ListPage refresh={refresh} refreshing={refreshing}>
        {!outlet ? (
          <EmptyState text="No outlets available." />
        ) : (
          <>
            {header}
            {menu.outlets.length > 1 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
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
              </ScrollView>
            )}
            <Entrance>
              <View style={[rowStyle, { gap: 12 }]}>
                <View style={{ width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', ...shadow, backgroundColor: c.paper, borderWidth: c.dark ? 1 : 0, borderColor: c.line }}>
                  <Store size={20} color={c.ink} strokeWidth={1.75} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={1} style={[c.heading, { color: c.ink }]}>{outlet.outlet}</Text>
                  <View style={rowStyle}>
                    <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: outlet.open ? c.success : c.muted }} />
                    <Text style={[type.label, { color: c.muted, fontWeight: '500' }]}>
                      {outlet.open ? 'Open' : 'Closed'} · {outlet.payment_mode === 'cash' ? 'Pay at the counter' : 'Charge to account'}
                    </Text>
                  </View>
                </View>
              </View>
            </Entrance>
            {!outlet.items.length && <EmptyState text="No items on the menu." />}
            {!!outlet.items.length && !items.length && (
              <EmptyState text={needle ? 'Nothing matches “' + query.trim() + '”.' : 'Nothing in this category.'}
                action={<Action label="Show everything" onPress={() => { setQuery(''); setCategory(null); }} />} />
            )}
            <View onLayout={(e) => setGridWidth(e.nativeEvent.layout.width)} style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 10, rowGap: 18 }}>
              {gridWidth > 0 && <EntranceGroup>{[...items].sort((a, b) => Number(!!buyAgain?.has(b.name)) - Number(!!buyAgain?.has(a.name))).map((i) => {
                const qty = countOf(i.id);
                const orderable = outlet.open && i.available;
                const newLine = i.groups.length ? true : plainIndex(i.id) < 0;
                const canAdd = orderable && (!newLine || state.cart.lines.length < 50);
                const artHeight = Math.round(column * 1.05);
                const tag = !orderable ? (outlet.open ? 'SOLD OUT' : 'CLOSED') : buyAgain?.has(i.name) ? 'BUY AGAIN' : null;
                return (
                  <Entrance key={i.id}><RefreshRow revision={i}><View style={{ width: column }}>
                    {/* A product tile like a quick-commerce grid: picture with "+", then price, name and one meta line. */}
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={i.name + ', ' + rib.money(i.price) + (orderable ? '' : ', unavailable') + (buyAgain?.has(i.name) ? ', ordered before' : '')}
                      disabled={!canAdd}
                      accessibilityState={{ disabled: !canAdd }}
                      onPress={() => selectItem(i)}
                      style={{ gap: 4 }}
                    >
                      <View style={{ opacity: orderable ? 1 : 0.5, borderRadius: 14, overflow: 'hidden', borderWidth: c.dark ? 1 : 0, borderColor: c.line }}>
                        <ItemArt item={i} size={Math.round(column * 0.4)} height={artHeight} />
                        {tag && (
                          <View style={{ position: 'absolute', left: 0, top: 0, paddingHorizontal: 6, paddingVertical: 3, borderBottomRightRadius: 8,
                            backgroundColor: orderable ? (c.dark ? rib.config.tint : accent) : c.ink }}>
                            <Text style={{ fontSize: 10, fontWeight: '700', letterSpacing: 0.3, color: orderable ? inkOn(c.dark ? rib.config.tint : accent) : c.paper }}>{tag}</Text>
                          </View>
                        )}
                      </View>
                      <View style={{ position: 'absolute', right: 6, top: artHeight - 40 }}>
                        <AddStepper small qty={qty} label={i.name} accent={accent} disabled={!canAdd}
                          add={() => (i.groups.length ? selectItem(i) : flow.add({ item: i, ids: [], qty: 1 }))}
                          remove={() => removeItem(i.id)} />
                      </View>
                      <Text style={[type.mono, { fontSize: 17, lineHeight: 22, fontWeight: '700', color: c.ink, marginTop: 4 }]}>{rib.money(i.price)}</Text>
                      <Text numberOfLines={2} style={{ fontSize: 14, lineHeight: 18, fontWeight: '500', color: c.ink, minHeight: 36 }}>{i.name}</Text>
                      <Text numberOfLines={1} style={{ fontSize: 12, lineHeight: 16, color: c.muted }}>
                        {i.groups.length ? 'Customisable' : i.tags.join(' · ') || i.category}
                      </Text>
                    </Pressable>
                  </View></RefreshRow></Entrance>
                );
              })}</EntranceGroup>}
            </View>
          </>
        )}
      </ListPage>
      {!item && !cart && state.error === quantityLimitError && <Notice text={state.error} />}
      {!!state.cart.lines.length && (
        <Animated.View style={{ paddingHorizontal: 16, paddingTop: 4, opacity: cartVisibility, transform: [{
          translateY: cartVisibility.interpolate({ inputRange: [0, 1], outputRange: [32, 0] }),
        }] }}>
          <Pressable accessibilityRole="button" accessibilityLabel={'View cart, ' + itemCount + ' items, ' + rib.money(subtotal)} onPress={() => showCart(true)}
            style={{ minHeight: 56, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 8, gap: 12,
              backgroundColor: c.dark ? accent : rib.config.primary, flexDirection: 'row', alignItems: 'center' }}>
            {(() => {
              const fg = inkOn(c.dark ? accent : rib.config.primary);
              return <>
                <View style={{ width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: fg + '26' }}>
                  <ShoppingBag size={20} color={fg} />
                </View>
                <Animated.View style={{ flex: 1, transform: [{ scale: cartScale }] }}>
                  <Text style={{ fontSize: 13, fontWeight: '500', color: fg, opacity: 0.85 }}>{itemCount + (itemCount === 1 ? ' item' : ' items')}</Text>
                  <Text style={[type.mono, { fontSize: 16, fontWeight: '700', color: fg }]}>{rib.money(subtotal)}</Text>
                </Animated.View>
                <Text style={{ fontSize: 15, fontWeight: '600', color: fg }}>View cart</Text>
                <ChevronRight size={20} color={fg} />
              </>;
            })()}
          </Pressable>
        </Animated.View>
      )}
      {item && (
        <ItemSheet
          rib={rib}
          item={item}
          inCart={countOf(item.id)}
          error={state.error === quantityLimitError ? state.error : ''}
          close={() => selectItem(null)}
          add={(ids, qty) => {
            if (flow.add({ item, ids, qty })) setItem(null);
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
