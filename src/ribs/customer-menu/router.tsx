import { Entrance, EntranceGroup, Refreshing, RefreshRow, useBump, useTransition } from '../../motion';
import { createElement, memo, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Animated, FlatList, Platform, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { Text, TextInput } from '../../text';
import {
  Beef, CakeSlice, ChevronRight, Coffee, Cookie, Croissant, CupSoda, Drumstick, Egg, Fish, Heart, IceCreamCone, LayoutGrid,
  Leaf, Percent, Pizza, Salad, Sandwich, Soup, Star, Tag, Wine,
} from '../../icons';
import { AddStepper, Checkbox, EmptyState, Pressable, Action, Card, Chip, Copy, DetailSheet, FilterChip, HeroFigure, ListPage, Notice, SearchField } from '../../ui';
import { space, type, useBalanceHidden, useTheme } from '../../theme';
import type { Menu, PlaceOrderResponse } from '../../lib/portal';
import type { Portal } from '../customer-home/interactor';
import { SolidFood, SolidReceipt } from '../../solid-icons';
import type { ParcelIcon } from '../customer-home/home/parcels';
import { useStore } from '../core';
import {
  MenuInteractor, cartTotals, favouritesKey, isItemInPeriod, itemMealPeriodName, lineTotal, outletTags, parseFavourites,
  quantityLimitError, resolveMealPeriod, tagLabel, trimFavourites, unit, validOptionIds,
  type Favourite, type Item, type Outlet, type PayWith,
} from './interactor';

const sameOptionIds = (a: readonly string[], b: readonly string[]) => {
  const left = new Set(a);
  const right = new Set(b);
  return left.size === right.size && [...left].every((id) => right.has(id));
};

const wrap = { flexDirection: 'row', flexWrap: 'wrap', gap: 8 } as const;
const rowStyle = { flexDirection: 'row', alignItems: 'center', gap: 8 } as const;
const productKey = (item: Item) => item.id;
const productGap = () => <View style={{ height: space.sm }} />;

/** Gallery ledger leader: dotted rule running from a name to its price. It is always the part that
 *  gives way when a row is tight — a price next to it never shrinks or ellipsizes. */
function Leader() {
  const c = useTheme();
  return <View accessible={false} style={{ flex: 1, flexShrink: 1, minWidth: space.xs, borderBottomWidth: 1, borderStyle: 'dotted', borderColor: c.line, alignSelf: 'flex-end', marginBottom: 5 }} />;
}

const menuStyles = StyleSheet.create({
  grid: { paddingHorizontal: space.lg, paddingTop: space.md, paddingBottom: 20 },
  gridHeader: { gap: 10, marginBottom: 2 },
  gridRow: { gap: space.sm },
  product: { padding: space.sm, gap: space.sm },
  productBody: { gap: space.xs },
  productArt: { borderRadius: 8, borderCurve: 'continuous', overflow: 'hidden' },
  // Stacked, not one row: in the two-column grid beside the sidebar a card is only ~135px wide
  // (~119px inside its padding), and a full price plus the 64px stepper cannot share that row —
  // the price used to ellipsize ("₹18…"). Price row first, ADD row under it, so the price is
  // always shown in full at its tabular size.
  productFooter: { gap: space.xs },
  productPriceRow: { gap: space.xs },
  productActionRow: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center' },
  favouritePosition: { position: 'absolute', top: space.xs, right: space.xs },
  sheetContent: { gap: space.md },
  cartLines: { gap: 0 },
  cartFooter: {
    flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.sm,
    borderTopWidth: StyleSheet.hairlineWidth, padding: space.lg,
  },
  cartTotal: { flex: 1, minWidth: 112 },
});

const categoryIcons: [RegExp, ParcelIcon][] = [
  [/^(north|south) indian/i, SolidFood],
  [/coffee|tea|chai|brew|espresso|latte/i, Coffee], [/pizza/i, Pizza], [/salad|bowl|healthy/i, Salad],
  [/cake|dessert|sweet|bakery|pastr/i, CakeSlice], [/soup/i, Soup], [/sandwich|burger|snack|wrap|roll/i, Sandwich],
  [/drink|juice|beverage|shake|soda|cold|smoothie/i, CupSoda], [/ice ?cream|gelato/i, IceCreamCone],
  [/breakfast|croissant|morning/i, Croissant], [/chicken|non.?veg|kebab/i, Drumstick], [/meat|beef|mutton|grill/i, Beef],
  [/egg/i, Egg], [/fish|sea|prawn/i, Fish], [/cookie|biscuit/i, Cookie], [/wine|bar|beer|cocktail/i, Wine],
  [/veg|green|thali|meal/i, Leaf],
];
export const iconFor = (text: string): ParcelIcon => categoryIcons.find(([pattern]) => pattern.test(text))?.[1] ?? SolidFood;

function ItemArt({ item, size, height }: { item: Item; size: number; height: number }) {
  const c = useTheme();
  return (
    <View style={{ height, borderRadius: 8, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center', backgroundColor: c.tile, ...c.edge }}>
      {createElement(iconFor(item.category + ' ' + item.name), { size, color: c.primary })}
    </View>
  );
}

const ProductCard = memo(function ProductCard({
  i, column, price, qty, inPeriod, periodName, orderable, canAdd, isFav, orderedBefore,
  tag, savedOptionNames, usual, usualIds, outletId, open, add, remove, favourite,
}: {
  i: Item;
  column: number;
  price: string;
  qty: number;
  inPeriod: boolean;
  periodName: string | null;
  orderable: boolean;
  canAdd: boolean;
  isFav: boolean;
  orderedBefore: boolean;
  tag: string | null;
  savedOptionNames: string;
  usual: boolean;
  usualIds: string[] | null;
  open: (item: Item) => void;
  add: (item: Item, ids: string[] | null, usual: boolean) => void;
  remove: (id: string) => void;
  outletId: string;
  favourite: (outletId: string, item: Item) => void;
}) {
  const c = useTheme();
  const accentInk = c.primary;
  return (
    <Entrance>
      <RefreshRow revision={i}>
        <View style={{ width: column }}>
          <Card style={menuStyles.product}>
            <View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  i.name +
                  ', ' +
                  price +
                  (typeof i.rating === 'number'
                    ? ', rated ' + i.rating.toFixed(1) + ' from ' + i.reviews + (i.reviews === 1 ? ' review' : ' reviews')
                    : '') +
                  (!inPeriod
                    ? periodName
                      ? ', available at ' + periodName
                      : ', not served right now'
                    : !orderable
                      ? ', unavailable'
                      : '') +
                  (orderedBefore ? ', ordered before' : i.popular && orderable ? ', bestseller' : '')
                }
                disabled={!canAdd}
                accessibilityState={{ disabled: !canAdd }}
                onPress={() => open(i)}
                style={menuStyles.productBody}
              >
                <View style={[menuStyles.productArt, { opacity: orderable ? 1 : 0.5 }]}>
                  <ItemArt item={i} size={Math.round(column * 0.34)} height={Math.round(column * 0.78)} />
                  {tag ? (
                    <View style={{ position: 'absolute', left: 0, top: 0, paddingHorizontal: 6, paddingVertical: 3, borderBottomRightRadius: space.sm, borderCurve: 'continuous',
                      backgroundColor: orderable ? c.cta : c.ink }}>
                      <Text style={{ fontSize: 9, fontWeight: '600', letterSpacing: 0.3, color: orderable ? c.ctaInk : c.paper }}>{tag}</Text>
                    </View>
                  ) : null}
                </View>
                <Text numberOfLines={2} style={{ fontSize: 13, lineHeight: 17, fontWeight: '600', color: c.ink, opacity: inPeriod ? 1 : 0.55, minHeight: 34 }}>{i.name}</Text>
                {savedOptionNames ? (
                  <Text numberOfLines={1} style={{ fontSize: 12, lineHeight: 16, color: c.muted, opacity: inPeriod ? 1 : 0.65 }}>
                    {savedOptionNames}
                  </Text>
                ) : typeof i.rating === 'number' ? (
                  <View style={[rowStyle, { gap: 3, height: 16, opacity: inPeriod ? 1 : 0.65 }]}>
                    <Star size={12} color={accentInk} fill={accentInk} strokeWidth={1.75} />
                    <Text numberOfLines={1} style={[type.mono, { fontSize: 12, lineHeight: 16, color: c.muted }]}>
                      {i.rating.toFixed(1) + ' (' + i.reviews + ')'}
                    </Text>
                  </View>
                ) : (
                  <Text numberOfLines={1} style={{ fontSize: 12, lineHeight: 16, color: c.muted, opacity: inPeriod ? 1 : 0.65 }}>
                    {i.groups.length ? 'Customisable' : i.tags.map(tagLabel).join(' · ') || i.category}
                  </Text>
                )}
              </Pressable>
              <View style={menuStyles.favouritePosition}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={isFav ? 'Remove from usuals' : 'Save to usuals'}
                  accessibilityState={{ selected: isFav }}
                  hitSlop={8}
                  onPress={() => favourite(outletId, i)}
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 8, borderCurve: 'continuous',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: c.paper,
                    borderWidth: 0,
                    borderColor: c.line,
                  }}
                >
                  <Heart
                    size={15}
                    color={isFav ? accentInk : c.muted}
                    fill={isFav ? accentInk : 'none'}
                    strokeWidth={2}
                  />
                </Pressable>
              </View>
            </View>
            <View style={menuStyles.productFooter}>
              <View style={[rowStyle, menuStyles.productPriceRow]}>
                <Text
                  numberOfLines={1}
                  style={[
                    type.mono,
                    { flexShrink: 0, fontSize: 13, lineHeight: 17, fontWeight: '600', color: c.ink, opacity: inPeriod ? 1 : 0.55 },
                  ]}
                >
                  {price}
                </Text>
                <Leader />
              </View>
              <View style={menuStyles.productActionRow}>
                {inPeriod ? (
                  <AddStepper small qty={qty} label={i.name} accent={c.cta} disabled={!canAdd}
                    add={() => add(i, usualIds, usual)}
                    remove={() => remove(i.id)} />
                ) : (
                  <Text numberOfLines={2} style={{ flex: 1, textAlign: 'right', fontSize: 11, lineHeight: 14, fontWeight: '600', color: c.muted }}>
                    {periodName ? 'Available at ' + periodName : 'Not served now'}
                  </Text>
                )}
              </View>
            </View>
          </Card>
        </View>
      </RefreshRow>
    </Entrance>
  );
});

function ItemSheet({
  rib,
  item,
  inCart,
  error,
  add,
  close,
  isFav,
  savedIds,
  inPeriod,
  periodName,
  orderable,
  toggleFav,
}: {
  rib: Portal;
  item: Item;
  inCart: number;
  error: string;
  add: (ids: string[], qty: number) => void;
  close: () => void;
  isFav: boolean;
  savedIds: string[] | null;
  inPeriod: boolean;
  periodName: string | null;
  orderable: boolean;
  toggleFav: (ids: string[]) => void;
}) {
  const c = useTheme();
  const accentInk = c.primary;
  const [ids, setIds] = useState<string[]>(() => savedIds ?? []),
    [qty, setQty] = useState(1);
  const valid = item.groups.every((g) => !g.required || g.options.some((o) => ids.includes(o.id)));
  const missing = item.groups.find((g) => g.required && !g.options.some((o) => ids.includes(o.id)));
  const heartSelected = isFav && (savedIds ? sameOptionIds(ids, savedIds) : !valid);
  const canToggleFav = valid || (isFav && !savedIds);
  const canOrder = orderable && valid;
  const addLabel = !inPeriod
    ? periodName
      ? 'Available at ' + periodName
      : 'Not served now'
    : !orderable
      ? 'Unavailable'
      : valid
        ? 'Add · ' + rib.money(lineTotal({ item, ids, qty }))
        : 'Choose ' + missing!.name;
  return (
    <DetailSheet close={close}>
      <ListPage>
        <ItemArt item={item} size={64} height={160} />
        <Card>
          <View style={[rowStyle, { justifyContent: 'space-between' }]}>
            <View style={{ flex: 1 }}>
              <Copy heading>{item.name}</Copy>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                heartSelected
                  ? 'Remove from usuals'
                  : !canToggleFav && missing
                    ? 'Choose ' + missing.name + ' to save to usuals'
                    : 'Save to usuals'
              }
              accessibilityState={{ selected: heartSelected, disabled: !canToggleFav }}
              disabled={!canToggleFav}
              onPress={() => toggleFav(ids)}
              style={{
                width: 44,
                height: 44,
                borderRadius: 8, borderCurve: 'continuous',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: c.tile, ...c.edge,
                opacity: canToggleFav ? 1 : 0.45,
              }}
            >
              <Heart
                size={18}
                color={heartSelected ? accentInk : c.muted}
                fill={heartSelected ? accentInk : 'none'}
                strokeWidth={2}
              />
            </Pressable>
          </View>
          <HeroFigure value={rib.money(item.price)} />
          {!!item.tags.length && <Copy muted>{item.tags.map(tagLabel).join(' · ')}</Copy>}
          {inCart > 0 && <Copy muted>{inCart} already in your cart</Copy>}
        </Card>
        {item.groups.map((g) => (
          <Card key={g.id}>
            <View style={rowStyle}>
              <View style={{ flex: 1 }}><Copy heading>{g.name}</Copy></View>
              <Text style={[type.label, { color: g.required ? accentInk : c.muted }]}>{g.required ? 'Required' : 'Optional'}</Text>
            </View>
            <Copy muted>{g.multiple ? 'Choose any' : 'Choose one'}</Copy>
            <View style={wrap}>
              {g.options.map((o) => (
                <FilterChip
                  key={o.id}
                  selected={ids.includes(o.id)}
                  label={o.name}
                  detail={o.price_delta ? '+' + rib.money(o.price_delta) : undefined}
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
          <AddStepper wide qty={qty} label={item.name} accent={c.cta} disabled={!orderable || qty >= 100}
            add={() => setQty(Math.min(100, qty + 1))} remove={() => setQty(Math.max(1, qty - 1))} />
          <View style={{ flex: 1 }}>
            <Action
              primary
              label={addLabel}
              disabled={!canOrder}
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
  code,
}: {
  label: string;
  value: string;
  change: (s: string) => void;
  kind?: string;
  busy: boolean;
  /** An offer code: capitals, no corrections, 30 characters at most. */
  code?: boolean;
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
        {...(code ? { autoCapitalize: 'characters', autoCorrect: false, maxLength: 30 } as const : undefined)}
        keyboardType={kind === 'number' ? 'numeric' : kind === 'email' ? 'email-address' : 'default'}
        placeholderTextColor={c.muted}
        style={[
          type.text,
          {
            color: c.ink,
            backgroundColor: c.tile,
            minHeight: 48,
            padding: 12,
            borderRadius: c.buttonRadius, borderCurve: 'continuous',
            borderWidth: 0.5,
            borderColor: focused ? c.focus : c.line,
          },
        ]}
      />
    </View>
  );
}

function BillRow({ label, value, strong, icon }: { label: string; value: string; strong?: boolean; icon?: ParcelIcon }) {
  const c = useTheme();
  const style = strong ? { fontSize: 15, lineHeight: 20, fontWeight: '600' as const } : { fontSize: 13, lineHeight: 18 };
  return (
    <View style={[rowStyle, { minHeight: 28 }]}>
      {icon && createElement(icon, { size: 16, color: c.ink })}
      {/* The label wraps and the leader collapses before the amount gives up any width. */}
      <Text style={[style, { flexShrink: 1, color: c.ink }]}>{label}</Text>
      <Leader />
      <Text numberOfLines={1} style={[style, type.mono, { flexShrink: 0, color: c.ink }]}>{value}</Text>
    </View>
  );
}

const payLabels: Record<PayWith, string> = { counter: 'At the counter', online: 'Online', wallet: 'Wallet' };
const waysToPay = (outlet: Outlet, wallet: number, online: boolean): PayWith[] => outlet.payment_mode !== 'cash' ? []
  : ['counter', ...(online ? ['online' as const] : []), ...(wallet > 0 ? ['wallet' as const] : [])];

function CartSheet({
  rib,
  flow,
  outlet,
  wallet,
  online,
  close,
  placed,
}: {
  rib: Portal;
  flow: MenuInteractor;
  outlet: Outlet;
  wallet: number;
  online: boolean;
  close: () => void;
  placed: (r: PlaceOrderResponse, payOnline: boolean) => void;
}) {
  const c = useTheme();
  const { cart, busy, error } = useStore(flow);
  const terms = outlet.pages.filter((p) => p.is_terms);
  const { subtotal, tax, total } = cartTotals(cart.lines);
  const shake = useBump(error, true);
  const hidden = useBalanceHidden();
  const ways = waysToPay(outlet, wallet, online);
  // The wallet may have been emptied, or online payment switched off, since it was picked.
  const pay = ways.includes(cart.pay) ? cart.pay : 'counter';
  const count = cart.lines.reduce((sum, line) => sum + line.qty, 0);
  return (
    <DetailSheet close={close} locked={busy}>
      <ListPage>
        <EntranceGroup>
          <View style={menuStyles.sheetContent}>
            {cart.lines.length ? (
              <Card style={menuStyles.cartLines}>
                {/* Like a delivery app's cart: who it's from and how many items, then the lines. */}
                <View style={[rowStyle, { gap: 12, paddingVertical: 6 }]}>
                  <View style={{ width: 40, height: 40, borderRadius: 8, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center', backgroundColor: c.tile, ...c.edge }}>
                    <SolidFood size={20} color={c.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text numberOfLines={1} style={{ fontSize: 16, lineHeight: 21, fontWeight: '600', color: c.ink }}>Your order from {outlet.outlet}</Text>
                    <Text style={{ fontSize: 12, lineHeight: 16, color: c.muted }}>
                      {count} {count === 1 ? 'item' : 'items'}{ways.length > 1 ? '' : ' · ' + (outlet.payment_mode === 'cash' ? 'Pay at the counter' : 'Charge to account')}
                    </Text>
                  </View>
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
                      <View style={[rowStyle, { gap: 12, paddingVertical: 10, borderTopWidth: 1, borderColor: c.line }]}>
                        <View style={{ width: 64, padding: space.xs, borderRadius: 8, borderCurve: 'continuous', backgroundColor: c.tile, ...c.edge }}><ItemArt item={line.item} size={24} height={56} /></View>
                        <View style={{ flex: 1, gap: 2 }}>
                          <Text numberOfLines={2} style={{ fontSize: 13, lineHeight: 17, fontWeight: '600', color: c.ink }}>{line.item.name}</Text>
                          {/* Option names may truncate; the unit price may not, so it wraps instead. */}
                          <Text numberOfLines={options ? 2 : undefined} style={{ fontSize: 12, lineHeight: 16, color: c.muted }}>{options || rib.money(unit(line)) + ' each'}</Text>
                          {/* No line limit: the total wraps in its flex column rather than ellipsizing beside the stepper. */}
                          <Text style={[type.mono, { fontSize: 13, lineHeight: 17, fontWeight: '600', color: c.ink }]}>{rib.money(lineTotal(line))}</Text>
                        </View>
                        <AddStepper qty={line.qty} label={line.item.name} accent={c.cta} disabled={busy || line.qty >= 100}
                          add={() => flow.quantity(i, line.qty + 1)} remove={() => !busy && flow.quantity(i, line.qty - 1)} />
                      </View>
                    </Entrance>
                  );
                })}
                <View style={[wrap, { borderTopWidth: 1, borderColor: c.line, alignItems: 'center', justifyContent: 'center', gap: space.xs }]}>
                  <Text style={[type.text, { color: c.muted, fontSize: 14 }]}>Forgot something?</Text>
                  <Pressable accessibilityRole="button" accessibilityLabel="Add more items" disabled={busy} onPress={close}
                    style={{ minHeight: 44, justifyContent: 'center' }}>
                    <Text style={{ color: c.primary, fontSize: 14, fontWeight: '600' }}>Add more items</Text>
                  </Pressable>
                </View>
              </Card>
            ) : (
              <EmptyState text="Your cart is empty." action={<Action label="Back to menu" onPress={close} />} />
            )}
            <Card>
              <Field label="Note for the kitchen" kind="textarea" value={cart.note} change={(note) => flow.change({ note })} busy={busy} />
              <Field code label="Offer code (optional)" value={cart.coupon} change={(coupon) => flow.change({ coupon: coupon.toUpperCase() })} busy={busy} />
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
            {ways.length > 1 && <Card>
              <Text accessibilityRole="header" style={{ fontSize: 16, lineHeight: 21, fontWeight: '600', color: c.ink }}>How would you like to pay?</Text>
              <View style={wrap}>
                {ways.map((way) => (
                  <Chip key={way} label={way === 'wallet' && !hidden ? 'Wallet · ' + rib.money(wallet) : payLabels[way]} selected={pay === way}
                    onPress={busy ? undefined : () => flow.change({ pay: way })} />
                ))}
              </View>
              <Copy muted>{pay === 'online' ? 'We place your order, then open a secure payment page in your browser.'
                : pay === 'counter' ? 'Pay at the counter when you get your order.'
                : wallet < total ? 'Your wallet may not cover this order. Top it up, or pay another way.'
                : 'Taken from your wallet when you place the order.'}</Copy>
            </Card>}
            {terms.map((p) => (
              <Card key={p.id}>
                <Copy heading>{p.title}</Copy>
                <Copy muted>{p.body}</Copy>
              </Card>
            ))}
            {terms.length > 0 && <Checkbox label="I agree to the terms above" checked={cart.agree} disabled={busy} change={(agree) => flow.change({ agree })} />}
            <Card style={{ gap: 4 }}>
              <Text style={{ fontSize: 16, lineHeight: 21, fontWeight: '600', color: c.ink, marginBottom: 2 }}>Bill details</Text>
              <BillRow icon={SolidReceipt} label="Items total" value={rib.money(subtotal)} />
              <BillRow icon={Percent} label="Tax" value={rib.money(tax)} />
              <BillRow strong label={cart.coupon.trim() ? 'Estimated total before offer' : 'Estimated total'} value={rib.money(total)} />
              {cart.coupon.trim() ? <Copy muted>We check the code when you place the order. Your order then shows the discount.</Copy> : null}
            </Card>
          </View>
        </EntranceGroup>
      </ListPage>
      {/* Next to the button, so a long cart can't hide why the order didn't go through. */}
      {!!error && (
        <Animated.View style={{ transform: [{ scale: shake }], marginHorizontal: space.lg, marginBottom: space.sm, padding: space.md, borderRadius: 8, borderCurve: 'continuous', backgroundColor: c.tile, ...c.edge }}>
          <Notice text={error} />
        </Animated.View>
      )}
      <View style={[menuStyles.cartFooter, { borderColor: c.line, backgroundColor: c.paper }]}>
        <View style={menuStyles.cartTotal}>
          <Text style={[type.label, { color: c.muted }]}>{cart.coupon.trim() ? 'Before offer' : 'Estimated total'}</Text>
          <HeroFigure value={rib.money(total)} size={type.heading.fontSize} />
        </View>
        <Action primary label={busy ? 'Placing order' : 'Place order'} loading={busy} disabled={cart.lines.length === 0}
          onPress={async () => {
            const receipt = await flow.place(outlet, rib.clock(), pay);
            if (receipt) placed(receipt, pay === 'online');
          }}
        />
      </View>
    </DetailSheet>
  );
}

type SideEntry = { label: string; icon: ParcelIcon; on: boolean; press: () => void };
/** Outlets or categories down the left edge, like a quick-commerce listing: round picture, short label, a bar on the chosen one. */
function Sidebar({ entries }: { entries: SideEntry[] }) {
  const c = useTheme();
  return (
    <ScrollView style={{ width: 80, flexGrow: 0, backgroundColor: c.paper, borderRightWidth: StyleSheet.hairlineWidth, borderColor: c.line }} contentContainerStyle={{ paddingBottom: 20 }} showsVerticalScrollIndicator={false}>
      {entries.map(({ label, icon, on, press }) => {
        return (
          <Pressable key={label} accessibilityRole="tab" aria-selected={on} accessibilityState={{ selected: on }} accessibilityLabel={label}
            onPress={press} style={{ alignItems: 'center', gap: 4, paddingVertical: 10, paddingHorizontal: 4 }}>
            <View style={{ width: 44, height: 44, borderRadius: 8, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center', backgroundColor: c.tile, borderWidth: 0, borderColor: on ? c.primary : c.line }}>
              {createElement(icon, { size: 22, color: on ? c.primary : c.muted })}
            </View>
            <Text numberOfLines={2} style={{ fontSize: 11, lineHeight: 14, textAlign: 'center', color: on ? c.ink : c.muted, fontWeight: on ? '600' : '500' }}>{label}</Text>
            <RailMark on={on} accent={c.primary} />
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
function RailMark({ on, accent }: { on: boolean; accent: string }) {
  const shown = useTransition(on ? 1 : 0);
  return <Animated.View style={{ position: 'absolute', right: 0, top: 12, bottom: 12, width: 4, borderTopLeftRadius: 4, borderBottomLeftRadius: 4,
    backgroundColor: accent, opacity: shown, transform: [{ scaleY: shown }] }} />;
}

type FilterMode = { kind: 'all' } | { kind: 'usuals' } | { kind: 'tag'; tag: string };


async function loadFavourites(personId: string): Promise<Favourite[]> {
  const key = favouritesKey(personId);
  try {
    const raw = Platform.OS === 'web' ? localStorage.getItem(key) : await SecureStore.getItemAsync(key);
    return parseFavourites(raw);
  } catch {
    return [];
  }
}

function persistFavourites(personId: string, favs: readonly Favourite[]) {
  const key = favouritesKey(personId);
  const value = JSON.stringify(trimFavourites(favs));
  if (Platform.OS === 'web') {
    try {
      localStorage.setItem(key, value);
    } catch {
      /* Ignore storage write failures. */
    }
    return;
  }
  void SecureStore.setItemAsync(key, value).catch(() => undefined);
}

export function CustomerMenuRouter({
  initialItem, consumeInitialItem, initialCategory = null,
  rib,
  flow,
  menu,
  wallet,
  online,
  placed,
  refresh,
  refreshing,
  header,
  buyAgain,
}: {
  rib: Portal;
  flow: MenuInteractor;
  initialItem: Item | null;
  /** A category picked on Home: the menu opens on it. */
  initialCategory?: string | null;
  consumeInitialItem: () => void;
  menu: Menu;
  /** What is in the customer's wallet, and whether the business takes online payment. */
  wallet: number;
  online: boolean;
  placed: (r: PlaceOrderResponse, payOnline: boolean) => void;
  refresh: () => void;
  refreshing: boolean;
  /** Shown above the outlet and grid, e.g. the live order on Home. */
  header?: ReactNode;
  /** Names of items the customer has ordered before: tagged and listed first. */
  buyAgain?: Set<string>;
}) {
  const state = useStore(flow),
    [category, setCategory] = useState<string | null>(initialCategory),
    [filter, setFilter] = useState<FilterMode>({ kind: 'all' }),
    [favs, setFavs] = useState<Favourite[]>([]),
    [, setClockTick] = useState(0),
    [query, setQuery] = useState(''),
    [item, setItem] = useState<Item | null>(initialItem),
    [cart, showCart] = useState(false),
    [gridWidth, setGridWidth] = useState(0);
  // The parent clears both requests, so the next visit opens on All.
  useEffect(() => { if (initialItem || initialCategory) consumeInitialItem(); }, [initialItem, initialCategory, consumeInitialItem]);
  useEffect(() => {
    let active = true;
    void loadFavourites(rib.profile.person_id).then((loaded) => {
      if (active) setFavs(loaded);
    });
    return () => { active = false; };
  }, [rib.profile.person_id]);
  const outlet = menu.outlets.find((o) => o.outlet_id === state.outlet) ?? menu.outlets[0];
  useEffect(() => {
    if (outlet) flow.outlet(outlet.outlet_id);
  }, [flow, outlet]);
  const hasActivePeriods = !!outlet?.periods.some((p) => p.is_active);
  useEffect(() => {
    if (!hasActivePeriods) return;
    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      timer = setTimeout(() => {
        setClockTick((n) => n + 1);
        schedule();
      }, 60000 - (Date.now() % 60000));
    };
    schedule();
    return () => clearTimeout(timer);
  }, [hasActivePeriods]);
  const clock = rib.clock();
  const mealPeriod = outlet ? resolveMealPeriod(outlet.periods, clock) : null;
  const itemCount = state.cart.lines.reduce((count, line) => count + line.qty, 0);
  const { tax, total } = cartTotals(state.cart.lines);
  const c = useTheme();
  const cartVisibility = useTransition(itemCount > 0 ? 1 : 0);
  const cartScale = useBump(itemCount + '/' + total, true);
  const categories = [...new Set(outlet?.items.map((i) => i.category))];
  const selected = category && categories.includes(category) ? category : null;
  const tags = outlet ? outletTags(outlet.items) : [];
  const favMap = useMemo(() => {
    const itemsById = new Map(outlet?.items.map(item => [item.id, item]));
    const entries = new Map<string, { optionIds: string[]; validIds: string[] | null }>();
    for (const fav of favs) {
      const item = itemsById.get(fav.item_id);
      if (item && fav.outlet_id === outlet?.outlet_id) {
        entries.set(item.id, { optionIds: fav.option_ids, validIds: validOptionIds(item, fav.option_ids) });
      }
    }
    return entries;
  }, [outlet, favs]);
  const activeFilter: FilterMode =
    filter.kind === 'usuals'
      ? favMap.size > 0 ? filter : { kind: 'all' }
      : filter.kind === 'tag'
        ? tags.includes(filter.tag) ? filter : { kind: 'all' }
        : filter;
  const needle = query.trim().toLowerCase();
  const items = (outlet?.items ?? []).filter((i) => {
    if (activeFilter.kind === 'usuals') {
      if (!favMap.has(i.id)) return false;
    } else {
      if (selected && i.category !== selected) return false;
      if (activeFilter.kind === 'tag' && !i.tags.some((t) => t.trim() === activeFilter.tag)) return false;
    }
    if (needle && !(i.name + ' ' + i.category + ' ' + i.tags.join(' ')).toLowerCase().includes(needle)) {
      return false;
    }
    return true;
  }).sort((a, b) => Number(!!buyAgain?.has(b.name)) - Number(!!buyAgain?.has(a.name)));
  const personId = rib.profile.person_id;
  const toggleFavourite = useCallback((outletId: string, target: Item, explicitIds?: string[]) => {
    const existing = favs.find((f) => f.outlet_id === outletId && f.item_id === target.id);
    let next: Favourite[];
    if (existing) {
      if (
        explicitIds !== undefined &&
        !sameOptionIds(existing.option_ids, explicitIds) &&
        validOptionIds(target, explicitIds) !== null
      ) {
        next = favs.map((f) =>
          f.outlet_id === outletId && f.item_id === target.id ? { ...f, option_ids: [...explicitIds] } : f,
        );
      } else {
        next = favs.filter((f) => !(f.outlet_id === outletId && f.item_id === target.id));
      }
    } else {
      const cartLine = [...flow.snapshot().cart.lines].reverse().find((l) => l.item.id === target.id);
      if (explicitIds === undefined && !cartLine && target.groups.some((g) => g.required)) {
        flow.clearQuantityError();
        setItem(target);
        return;
      }
      const optionIds = explicitIds ?? cartLine?.ids ?? [];
      next = trimFavourites([...favs, { outlet_id: outletId, item_id: target.id, option_ids: [...optionIds] }]);
    }
    setFavs(next);
    persistFavourites(personId, next);
  }, [favs, flow, personId]);
  const column = Math.max(0, (gridWidth - 2 * space.lg - space.sm) / 2);
  // Several outlets go down the sidebar (their categories become chips); one outlet lists its categories there.
  const pickOutlet = menu.outlets.length > 1;
  const pickOutletAt = (id: string) => { flow.outlet(id); setCategory(null); setFilter({ kind: 'all' }); };
  const side: SideEntry[] = pickOutlet
    ? menu.outlets.map(o => ({ label: o.outlet, icon: iconFor(o.outlet + ' ' + (o.items[0]?.category ?? '')), on: o === outlet, press: () => pickOutletAt(o.outlet_id) }))
    : categories.length > 1
      ? [{ label: 'All', icon: LayoutGrid, on: !selected, press: () => setCategory(null) },
        ...categories.map(x => ({ label: x, icon: iconFor(x), on: x === selected, press: () => setCategory(x) }))]
      : [];
  const countOf = (id: string) => state.cart.lines.reduce((n, l) => (l.item.id === id ? n + l.qty : n), 0);
  const plainIndex = (id: string) => state.cart.lines.findIndex((l) => l.item.id === id && !l.ids.length);
  const removeItem = useCallback((id: string) => {
    const lines = flow.snapshot().cart.lines;
    const matches = lines.filter(line => line.item.id === id);
    if (matches.length > 1) showCart(true);
    else if (matches.length === 1) flow.quantity(lines.indexOf(matches[0]), matches[0].qty - 1);
  }, [flow]);
  const selectItem = useCallback((selection: Item | null) => {
    flow.clearQuantityError();
    setItem(selection);
  }, [flow]);
  const addProduct = useCallback((product: Item, ids: string[] | null, usual: boolean) => {
    if (usual && ids !== null) flow.add({ item: product, ids, qty: 1 });
    else if (usual || product.groups.length) selectItem(product);
    else flow.add({ item: product, ids: [], qty: 1 });
  }, [flow, selectItem]);
  return (
    <>
      {outlet && (
        <View style={{ borderBottomWidth: 1, borderColor: c.line }}>
          <View style={{ paddingHorizontal: 12, paddingBottom: 8, gap: 8 }}>
            <SearchField value={query} change={setQuery} label={'Search ' + outlet.outlet} />
            {mealPeriod && (
              <View
                accessible
                accessibilityLabel={mealPeriod.label}
                style={{
                  alignSelf: 'flex-start',
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                  paddingHorizontal: 10,
                  paddingVertical: 4,
                  borderRadius: 8, borderCurve: 'continuous',
                  backgroundColor: c.tile,
                  borderWidth: mealPeriod.active ? 0 : 1,
                  borderColor: c.line,
                }}
              >
                <View
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: 3, borderCurve: 'continuous',
                    backgroundColor: mealPeriod.active ? c.success : c.muted,
                  }}
                />
                <Text
                  numberOfLines={1}
                  style={[
                    type.mono,
                    {
                      fontSize: 12,
                      lineHeight: 16,
                      fontWeight: '600',
                      color: mealPeriod.active ? c.success : c.muted,
                    },
                  ]}
                >
                  {mealPeriod.label}
                </Text>
              </View>
            )}
          </View>
          {!!outlet.banners.length && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              accessibilityLabel="Offers"
              style={{ flexGrow: 0 }}
              contentContainerStyle={{ paddingHorizontal: 12, paddingTop: 2, paddingBottom: 10, gap: 8 }}
            >
              {outlet.banners.map((b, n) => {
                const offerLabel = [b.title, b.body].filter(Boolean).join('. ');
                return (
                  <View
                    key={b.title + '|' + n}
                    style={{
                      width: 264,
                      gap: 8,
                      padding: 10,
                      borderRadius: c.cardRadius, borderCurve: 'continuous',
                      backgroundColor: c.paper, ...c.edge,
                    }}
                  >
                    <View accessible accessibilityLabel={offerLabel} style={[rowStyle, { gap: 10 }]}>
                      <View
                        style={{
                          width: 36,
                          height: 36,
                          borderRadius: 8, borderCurve: 'continuous',
                          alignItems: 'center',
                          justifyContent: 'center',
                          backgroundColor: c.tile, ...c.edge,
                        }}
                      >
                        <Tag size={16} color={c.primary} strokeWidth={2} />
                      </View>
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text numberOfLines={1} style={{ fontSize: 13, lineHeight: 17, fontWeight: '600', color: c.ink }}>
                          {b.title}
                        </Text>
                        {!!b.body && (
                          <Text numberOfLines={2} style={{ fontSize: 12, lineHeight: 16, color: c.muted }}>
                            {b.body}
                          </Text>
                        )}
                      </View>
                    </View>
                    {b.coupon_code ? <View style={{ alignSelf: 'flex-start' }}>
                      <FilterChip outlined selected={state.cart.coupon === b.coupon_code}
                        label={state.cart.coupon === b.coupon_code ? 'Code ' + b.coupon_code + ' added' : 'Use code ' + b.coupon_code}
                        onPress={() => flow.change({ coupon: state.cart.coupon === b.coupon_code ? '' : b.coupon_code! })} />
                    </View> : null}
                  </View>
                );
              })}
            </ScrollView>
          )}
        </View>
      )}
      <View style={{ flex: 1, flexDirection: 'row' }}>
      {outlet && side.length > 0 && <Sidebar entries={side} />}
      <View style={{ flex: 1, backgroundColor: c.page }} onLayout={event => setGridWidth(event.nativeEvent.layout.width)}>
        <Refreshing.Provider value={refreshing}><EntranceGroup key={column ? 'menu' : 'layout'}>
          <FlatList
            data={items}
            numColumns={2}
            keyExtractor={productKey}
            columnWrapperStyle={menuStyles.gridRow}
            contentContainerStyle={menuStyles.grid}
            ItemSeparatorComponent={productGap}
            keyboardShouldPersistTaps="handled"
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={c.ink} />}
            ListHeaderComponent={outlet ? <View style={menuStyles.gridHeader}>
              {header}
              {pickOutlet && categories.length > 1 && (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                  {[null, ...categories].map((x) => (
                    <FilterChip key={x ?? 'All'} label={x ?? 'All'} selected={x === selected} onPress={() => setCategory(x)} />
                  ))}
                </ScrollView>
              )}
              {(tags.length > 0 || favMap.size > 0) && (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  accessibilityLabel="Filter menu"
                  contentContainerStyle={{ gap: 8, paddingVertical: 2 }}
                >
                  <FilterChip
                    label="All"
                    selected={activeFilter.kind === 'all'}
                    onPress={() => setFilter({ kind: 'all' })}
                  />
                  {tags.map((tagName) => (
                    <FilterChip
                      key={tagName}
                      label={tagLabel(tagName)}
                      selected={activeFilter.kind === 'tag' && activeFilter.tag === tagName}
                      onPress={() => setFilter({ kind: 'tag', tag: tagName })}
                    />
                  ))}
                  {favMap.size > 0 && (
                    <FilterChip
                      label={`Usuals (${favMap.size})`}
                      selected={activeFilter.kind === 'usuals'}
                      onPress={() => setFilter({ kind: 'usuals' })}
                    />
                  )}
                </ScrollView>
              )}
              <Entrance>
                <View style={{ gap: 2 }}>
                  <Text numberOfLines={1} style={{ fontSize: 16, lineHeight: 20, fontWeight: '600', color: c.ink }}>
                    {activeFilter.kind === 'usuals' ? 'Usuals' : selected ?? outlet.outlet}
                  </Text>
                  <View style={rowStyle}>
                    <View style={{ width: 8, height: 8, borderRadius: 4, borderCurve: 'continuous', backgroundColor: outlet.open ? c.success : c.muted }} />
                    <Text numberOfLines={1} style={{ flex: 1, fontSize: 12, lineHeight: 16, color: c.muted }}>
                      {selected && activeFilter.kind !== 'usuals' ? outlet.outlet + ' · ' : ''}{outlet.open ? 'Open' : 'Closed'}{waysToPay(outlet, wallet, online).length > 1 ? '' : ' · ' + (outlet.payment_mode === 'cash' ? 'Pay at the counter' : 'Charge to account')}
                    </Text>
                  </View>
                </View>
              </Entrance>
            </View> : undefined}
            ListEmptyComponent={!outlet ? <EmptyState text="No outlets available." /> :
              !outlet.items.length ? <EmptyState text="No items on the menu." /> :
                <EmptyState text={needle ? 'Nothing matches “' + query.trim() + '”.' : 'Nothing matches this filter.'}
                  action={<Action label="Show everything" onPress={() => { setQuery(''); setCategory(null); setFilter({ kind: 'all' }); }} />} />}
            renderItem={({ item: i }) => {
              if (!outlet || !column) return null;
              const qty = countOf(i.id);
              const inPeriod = isItemInPeriod(i, mealPeriod);
              const periodName = !inPeriod ? itemMealPeriodName(i, outlet.periods, clock) : null;
              const orderable = outlet.open && i.available && inPeriod;
              const isFav = favMap.has(i.id);
              const usual = activeFilter.kind === 'usuals' && isFav;
              const usualIds = usual ? favMap.get(i.id)?.validIds ?? null : null;
              const displayPrice = usualIds ? unit({ item: i, ids: usualIds, qty: 1 }) : i.price;
              const newLine =
                activeFilter.kind === 'usuals' && usualIds
                  ? state.cart.lines.findIndex(
                      (l) => l.item.id === i.id && l.ids.length === usualIds.length && l.ids.every((id) => usualIds.includes(id)),
                    ) < 0
                  : i.groups.length
                    ? true
                    : plainIndex(i.id) < 0;
              const canAdd = orderable && (!newLine || state.cart.lines.length < 50);
              const tag = !outlet.open
                ? 'CLOSED'
                // Outside its hours a dish is also "unavailable" to the server: the card already says when it is served.
                : !inPeriod
                  ? null
                  : !i.available
                    ? 'UNAVAILABLE'
                    : buyAgain?.has(i.name)
                      ? 'BUY AGAIN'
                      : i.popular
                        ? 'BESTSELLER'
                        : null;
              const savedOptionNames =
                activeFilter.kind === 'usuals' && usualIds && usualIds.length > 0
                  ? i.groups
                      .flatMap((g) => g.options)
                      .filter((o) => usualIds.includes(o.id))
                      .map((o) => o.name)
                      .join(', ')
                  : '';
              return (
                <ProductCard i={i} column={column} price={rib.money(displayPrice)}
                  qty={qty} inPeriod={inPeriod} periodName={periodName} orderable={orderable} canAdd={canAdd}
                  isFav={isFav} orderedBefore={!!buyAgain?.has(i.name)} tag={tag} savedOptionNames={savedOptionNames}
                  usual={usual} usualIds={usualIds}
                  open={selectItem} add={addProduct}
                  remove={removeItem} outletId={outlet.outlet_id} favourite={toggleFavourite} />
              );
            }}
          />
        </EntranceGroup></Refreshing.Provider>
      </View>
      </View>
      {!item && !cart && state.error === quantityLimitError && <Notice text={state.error} />}
      {!!state.cart.lines.length && (
        <Animated.View style={{ paddingHorizontal: 16, paddingTop: 4, opacity: cartVisibility, transform: [{
          translateY: cartVisibility.interpolate({ inputRange: [0, 1], outputRange: [32, 0] }),
        }] }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={'View cart, ' + itemCount + (itemCount === 1 ? ' item, ' : ' items, ') + rib.money(total) + (state.cart.coupon.trim() ? ' before offer' : '')}
            onPress={() => showCart(true)}
            style={{
              minHeight: 58,
              borderRadius: c.cardRadius, borderCurve: 'continuous',
              paddingHorizontal: 12,
              paddingVertical: 8,
              gap: 10,
              backgroundColor: c.cta,
              overflow: 'hidden',
              flexDirection: 'row',
              alignItems: 'center',
            }}
          >
            {(() => {
              const fg = c.ctaInk;
              return (
                <>
                  <View
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 8, borderCurve: 'continuous',
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: fg + '2e',
                    }}
                  >
                    <SolidFood size={18} color={fg} />
                  </View>
                  <Animated.View style={{ flex: 1, gap: 1, transform: [{ scale: cartScale }] }}>
                    {/* No line limit: totals wrap beside "View cart" instead of ellipsizing. */}
                    <Text style={[type.mono, { fontSize: 14, lineHeight: 18, fontWeight: '600', color: fg }]}>
                      {itemCount} {itemCount === 1 ? 'item' : 'items'} · {rib.money(total)}
                    </Text>
                    <Text style={[type.mono, { fontSize: 11, lineHeight: 14, fontWeight: '500', color: fg, opacity: 0.88 }]}>
                      {state.cart.coupon.trim() ? 'Before offer' : tax > 0 ? 'Incl. ' + rib.money(tax) + ' tax' : 'Tax ' + rib.money(0)}
                    </Text>
                  </Animated.View>
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 2,
                      paddingLeft: 14,
                      paddingRight: 10,
                      paddingVertical: 8,
                      borderRadius: 8, borderCurve: 'continuous',
                      backgroundColor: fg,
                    }}
                  >
                    <Text style={{ fontSize: 13, lineHeight: 16, fontWeight: '600', color: c.cta }}>View cart</Text>
                    <ChevronRight size={15} color={c.cta} strokeWidth={2.5} />
                  </View>
                </>
              );
            })()}
          </Pressable>
        </Animated.View>
      )}
      {item && outlet && (() => {
        const itemFav = favMap.get(item.id);
        const itemSavedIds = itemFav ? validOptionIds(item, itemFav.optionIds) : null;
        const itemInPeriod = isItemInPeriod(item, mealPeriod);
        const itemPeriodName = !itemInPeriod ? itemMealPeriodName(item, outlet.periods, clock) : null;
        const itemOrderable = outlet.open && item.available && itemInPeriod;
        return (
          <ItemSheet
            key={item.id}
            rib={rib}
            item={item}
            inCart={countOf(item.id)}
            error={state.error === quantityLimitError ? state.error : ''}
            isFav={!!itemFav}
            savedIds={itemSavedIds}
            inPeriod={itemInPeriod}
            periodName={itemPeriodName}
            orderable={itemOrderable}
            toggleFav={(ids) => toggleFavourite(outlet.outlet_id, item, ids)}
            close={() => selectItem(null)}
            add={(ids, qty) => {
              if (flow.add({ item, ids, qty })) setItem(null);
            }}
          />
        );
      })()}
      {cart && outlet && (
        <CartSheet
          rib={rib}
          flow={flow}
          outlet={outlet}
          wallet={wallet}
          online={online}
          close={() => showCart(false)}
          placed={(receipt, payOnline) => {
            showCart(false);
            placed(receipt, payOnline);
          }}
        />
      )}
    </>
  );
}
