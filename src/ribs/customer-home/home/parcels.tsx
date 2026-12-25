import type { ComponentType } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Check, CircleAlert, X } from 'lucide-react-native';
import { SolidBox, SolidChat, SolidFood, SolidReceipt, SolidTruck } from '../../../solid-icons';
import type { Home } from '../../../lib/portal';
import { Text } from '../../../text';
import { inkOn, useTheme } from '../../../theme';
import { Pressable } from '../../../ui';
import { parcelTones, pastels, statusFill } from '../../../verticals';
import Svg, { Ellipse } from 'react-native-svg';
import { shipmentLabel, type Portal } from '../interactor';

export type Shipment = NonNullable<Home['shipments']>[number];
type Status = { status: string };
export type ParcelIcon = ComponentType<{ size?: number; color?: string }>;
type StatusInfo = { label: string; icon: ParcelIcon; progress?: number; update?: string };

const statuses = new Map<string, StatusInfo>([
  ['booked', { label: 'Booked', icon: SolidBox, progress: .1, update: 'We have your booking.' }],
  ['assigned', { label: 'Driver assigned', icon: SolidTruck, update: 'A driver has been given this parcel.' }],
  ['picked_up', { label: 'Picked up', icon: SolidTruck, progress: .3, update: 'Picked up and on its way to our hub.' }],
  ['in_transit', { label: 'In transit', icon: SolidTruck, progress: .55, update: 'Moving through our delivery network.' }],
  ['out_for_delivery', { label: 'Out for delivery', icon: SolidTruck, progress: .8, update: 'Left our hub for delivery.' }],
  ['failed', { label: 'Delivery attempted', icon: CircleAlert, progress: .8, update: "We tried to deliver but couldn't." }],
  ['delivered', { label: 'Delivered', icon: Check, progress: 1, update: 'Your parcel was delivered.' }],
  ['returned', { label: 'Returned', icon: SolidBox, update: 'Returned to the sender.' }],
  ['cancelled', { label: 'Cancelled', icon: X, update: 'This booking was cancelled.' }],
  ['placed', { label: 'Placed', icon: SolidReceipt }],
  ['preparing', { label: 'Preparing', icon: SolidFood }],
  ['ready', { label: 'Ready', icon: Check }],
  ['open', { label: 'Open', icon: SolidChat }],
  ['resolved', { label: 'Resolved', icon: Check }],
]);

export const emptyShipments: Shipment[] = [];
export const parcelFilters = ['All', 'In delivery', 'Delivered', 'Returned'] as const;
export type ParcelFilter = typeof parcelFilters[number];

export const statusOf = (item: Status) => item.status.trim().toLowerCase().replace(/[- ]/g, '_');
export const statusInfo = (item: Status): StatusInfo =>
  statuses.get(statusOf(item)) ?? { label: shipmentLabel(statusOf(item)), icon: SolidBox };
export const isActive = (item: Status) => !['delivered', 'returned', 'cancelled'].includes(statusOf(item));
export const isLate = (item: Pick<Shipment, 'status' | 'due_on'>, today: string) =>
  isActive(item) && !!item.due_on && item.due_on < today;

export function matchesFilter(item: Status, filter: ParcelFilter) {
  switch (filter) {
    case 'All': return true;
    case 'In delivery': return isActive(item);
    case 'Delivered': return statusOf(item) === 'delivered';
    case 'Returned': return ['returned', 'cancelled'].includes(statusOf(item));
  }
}

export function parcelPlaces(item: Pick<Shipment, 'hub' | 'hub_city' | 'drop_address' | 'drop_pincode' | 'receiver_name'>) {
  const hub = item.hub?.trim();
  const city = item.hub_city?.trim();
  const address = item.drop_address?.trim();
  const pin = item.drop_pincode?.trim();
  const name = item.receiver_name?.trim();
  const parts = address?.split(',').map(part => part.trim()).filter(Boolean) ?? [];
  const withPin = (place?: string) => [place, pin && !place?.endsWith(pin) ? pin : undefined].filter(Boolean).join(' ');
  return {
    origin: [hub, city && !hub?.toLowerCase().includes(city.toLowerCase()) ? city : undefined].filter(Boolean).join(', '),
    destination: address && !address.includes(',') ? address : withPin(parts.at(-1)),
    receiver: name ? 'To ' + name : '',
    delivery: [name, withPin(address)].filter(Boolean).join('\n'),
  };
}

export const parseParcelNumber = (input: string) => input.trim().replace(/^#/, '').trim();
export const timestampOf = (value?: string | null) => value ? Date.parse(value) : NaN;
const sortableTime = (value?: string | null) => {
  const time = timestampOf(value);
  return Number.isFinite(time) ? time : Number.MIN_SAFE_INTEGER;
};
export const eventsOf = (item: Shipment) => item.events?.length
  ? [...item.events].sort((a, b) => sortableTime(a.at) - sortableTime(b.at))
  : item.latest_event ? [item.latest_event] : [];
export const latestUpdate = (item: Shipment) => item.latest_event ?? eventsOf(item).at(-1);
const lastMove = (item: Shipment) => {
  const movement = Math.max(sortableTime(item.latest_event?.at), sortableTime(eventsOf(item).at(-1)?.at));
  return movement === Number.MIN_SAFE_INTEGER ? sortableTime(item.created_at) : movement;
};
const deliveryPriority = (item: Status) => ({ out_for_delivery: 0, failed: 1 })[statusOf(item)] ?? 2;
export const activeParcels = (shipments: Shipment[]) => shipments.filter(isActive)
  .sort((a, b) => deliveryPriority(a) - deliveryPriority(b) || lastMove(b) - lastMove(a));
export const newestParcels = (shipments: Shipment[]) => [...shipments]
  .sort((a, b) => sortableTime(b.created_at) - sortableTime(a.created_at));
export const bookedAt = (item: Shipment) => item.created_at || eventsOf(item).find(event => statusOf(event) === 'booked')?.at;
export const deliveredAt = (item: Shipment) =>
  item.delivered_at || eventsOf(item).findLast(event => statusOf(event) === 'delivered')?.at;

export function parcelDate(rib: Portal, value?: string | null) {
  const at = timestampOf(value);
  if (!Number.isFinite(at)) return '';
  return rib.date(value!);
}

export function StatusPill({ status, variant }: { status: string; variant?: 'outline' }) {
  const c = useTheme();
  const { icon: Icon, label } = statusInfo({ status });
  const fill = statusFill(statusOf({ status }));
  // On a white deck card an outline vanished, so the outline variant is the filled status
  // colour too (dark ink on it reads in both modes); unknown statuses get the pale chip.
  const ink = fill ? parcelTones.ink : c.ink;
  return <View style={[parcelStyles.pill, {
    backgroundColor: fill ?? c.chip,
    borderWidth: 0, borderColor: c.line,
  }]}>
    <Icon size={17} color={ink} />
    <Text style={{ flexShrink: 1, color: ink, fontSize: 13, lineHeight: 18, fontWeight: '500' }}>{label}</Text>
  </View>;
}

export type ParcelTile = { label: string; detail?: string; icon: ParcelIcon; onPress: () => void; loading?: boolean };
const tileTones = ['#ff6b3d', '#858df5', '#ffb36b', '#212121'];
const tileInks = ['#111111', '#ffffff', '#111111', '#ffffff'];
/** Shortcut tiles as flat colour cards (reference subject cards): icon top-left, bold label
 *  bottom-left with an optional real detail line under it, organic blob intruding from the
 *  top-right corner. A lone tile (or the odd last tile of the 2-up grid) spans the full
 *  width as a wide horizontal tile instead of leaving an empty half beside it. */
export function ParcelTiles({ items }: { items: ParcelTile[] }) {
  const c = useTheme();
  const tones = c.dark ? pastels.dark.fill : tileTones;
  const inks = c.dark ? pastels.dark.ink : tileInks;
  return <View style={parcelStyles.tiles}>
    {items.map(({ label, detail, icon: Icon, onPress, loading }, i) => {
      const tone = tones[i % tones.length];
      const ink = inks[i % inks.length];
      // The detail is small text, so in light mode it takes the fill's contrasting ink
      // (white on periwinkle only reads at the label's bold size); dark inks already contrast.
      const detailInk = c.dark ? ink : inkOn(tone);
      const wide = items.length % 2 === 1 && i === items.length - 1;
      return <Pressable key={label} accessibilityRole="button" accessibilityLabel={detail ? label + ', ' + detail : label}
        accessibilityState={{ busy: loading, disabled: loading }}
        disabled={loading} onPress={onPress}
        containerStyle={[parcelStyles.tileSlot, wide && parcelStyles.tileSlotWide]}
        style={[parcelStyles.tile, wide && parcelStyles.tileWide, { backgroundColor: tone }]}>
        <Svg pointerEvents="none" accessible={false} style={{ position: 'absolute', right: -26, top: -26 }} width={96} height={96} viewBox="0 0 96 96">
          <Ellipse cx={72} cy={30} rx={46} ry={40} fill="#ffffff" opacity={0.22} />
        </Svg>
        {loading
          ? <View style={{ height: 28, justifyContent: 'center' }}><ActivityIndicator color={ink} /></View>
          : <Icon size={28} color={ink} />}
        <View style={{ gap: 2, flexShrink: 1, minWidth: 0, alignSelf: wide ? 'center' : 'stretch' }}>
          <Text numberOfLines={2} style={{ fontSize: wide ? 17 : 16, lineHeight: 21, fontWeight: '700', color: ink }}>{label}</Text>
          {detail ? <Text numberOfLines={1} style={{ fontSize: 13, lineHeight: 16, fontWeight: '600', color: detailInk }}>{detail}</Text> : null}
        </View>
      </Pressable>;
    })}
  </View>;
}

export const parcelStyles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  // The icon square: pale-blue fill (set by callers from c.chip) with a 10px corner, never a disc.
  disc: { width: 44, height: 44, borderRadius: 14, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center' },
  pill: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', minHeight: 32,
    paddingHorizontal: 12, paddingVertical: 4, gap: 6, borderRadius: 999, maxWidth: '100%' },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tileSlot: { flexGrow: 1, flexBasis: '45%', minWidth: 0 },
  // Full-width slot for a lone/odd-last tile.
  tileSlotWide: { flexBasis: '100%' },
  // flexGrow, not flex: Pressable forwards it to the slot, where flex: 1 resets the slot's basis on web and squeezes every tile into one row.
  tile: { flexGrow: 1, flexDirection: 'column', alignItems: 'flex-start', justifyContent: 'space-between',
    padding: 16, gap: 10, minHeight: 88, borderRadius: 17, borderCurve: 'continuous', overflow: 'hidden' },
  // Wide tile: icon left, label/detail beside it, vertically centred — no empty half.
  tileWide: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: 14, minHeight: 76 },
});
