import type { ComponentType } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import type { Home } from '../../../lib/portal';
import { Text } from '../../../text';
import { useTheme } from '../../../theme';
import { Pressable } from '../../../ui';
import { parcelTones, statusFill } from '../../../verticals';
import { shipmentLabel, type Portal } from '../interactor';

export type Shipment = NonNullable<Home['shipments']>[number];
type Status = { status: string };
export type ParcelIcon = ComponentType<{ size?: number; color?: string }>;
type StatusInfo = { label: string; progress?: number; update?: string };

const statuses = new Map<string, StatusInfo>([
  ['booked', { label: 'Booked', progress: .1, update: 'We have your booking.' }],
  ['assigned', { label: 'Driver assigned', update: 'A driver has been given this parcel.' }],
  ['picked_up', { label: 'Picked up', progress: .3, update: 'Picked up and on its way to our hub.' }],
  ['in_transit', { label: 'In transit', progress: .55, update: 'Moving through our delivery network.' }],
  ['out_for_delivery', { label: 'Out for delivery', progress: .8, update: 'Left our hub for delivery.' }],
  ['failed', { label: 'Delivery attempted', progress: .8, update: "We tried to deliver but couldn't." }],
  ['delivered', { label: 'Delivered', progress: 1, update: 'Your parcel was delivered.' }],
  ['returned', { label: 'Returned', update: 'Returned to the sender.' }],
  ['cancelled', { label: 'Cancelled', update: 'This booking was cancelled.' }],
  ['placed', { label: 'Placed' }],
  ['preparing', { label: 'Preparing' }],
  ['ready', { label: 'Ready' }],
  ['open', { label: 'Open' }],
  ['resolved', { label: 'Resolved' }],
]);

export const emptyShipments: Shipment[] = [];
export const parcelFilters = ['All', 'In delivery', 'Delivered', 'Returned'] as const;
export type ParcelFilter = typeof parcelFilters[number];

export const statusOf = (item: Status) => item.status.trim().toLowerCase().replace(/[- ]/g, '_');
export const statusInfo = (item: Status): StatusInfo =>
  statuses.get(statusOf(item)) ?? { label: shipmentLabel(statusOf(item)) };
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
  const { label } = statusInfo({ status });
  const fill = statusFill(statusOf({ status }));
  // On a white deck card an outline vanished, so the outline variant is the filled status
  // colour too (dark ink on it reads in both modes); unknown statuses get the pale chip.
  const ink = fill ? parcelTones.ink : c.ink;
  return <View style={[parcelStyles.pill, {
    backgroundColor: fill ?? c.chip,
    borderWidth: 0, borderColor: c.line,
  }]}>
    <Text style={{ flexShrink: 1, color: ink, fontSize: 13, lineHeight: 18, fontWeight: '500' }}>{label}</Text>
  </View>;
}

export type ParcelTile = { label: string; detail?: string; onPress: () => void; loading?: boolean };
/** Shortcut tiles: white cards, the first one highlighted in pale blue, with an optional real detail line.
 *  A lone tile (or the odd last one) spans the full width. */
export function ParcelTiles({ items }: { items: ParcelTile[] }) {
  const c = useTheme();
  return <View style={parcelStyles.tiles}>
    {items.map(({ label, detail, onPress, loading }, i) => {
      const ink = i ? c.ink : c.primary;
      const wide = items.length % 2 === 1 && i === items.length - 1;
      return <Pressable key={label} accessibilityRole="button" accessibilityLabel={detail ? label + ', ' + detail : label}
        accessibilityState={{ busy: loading, disabled: loading }}
        disabled={loading} onPress={onPress}
        containerStyle={[parcelStyles.tileSlot, wide && parcelStyles.tileSlotWide]}
        style={[parcelStyles.tile, wide && parcelStyles.tileWide, { borderWidth: 1, backgroundColor: i ? c.paper : c.soft, borderColor: i ? c.paper : c.softLine }]}>
        {loading
          ? <View style={{ height: 28, justifyContent: 'center' }}><ActivityIndicator color={ink} /></View>
          : null}
        <View style={{ gap: 2, flexShrink: 1, minWidth: 0, alignSelf: wide ? 'center' : 'stretch' }}>
          <Text numberOfLines={2} style={{ fontSize: wide ? 17 : 16, lineHeight: 21, fontWeight: '700', color: ink }}>{label}</Text>
          {detail ? <Text numberOfLines={1} style={{ fontSize: 13, lineHeight: 16, fontWeight: '500', color: c.muted }}>{detail}</Text> : null}
        </View>
      </Pressable>;
    })}
  </View>;
}

export const parcelStyles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pill: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', minHeight: 32,
    paddingHorizontal: 12, paddingVertical: 4, gap: 6, borderRadius: 999, maxWidth: '100%' },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tileSlot: { flexGrow: 1, flexBasis: '45%', minWidth: 0 },
  // Full-width slot for a lone/odd-last tile.
  tileSlotWide: { flexBasis: '100%' },
  // flexGrow, not flex: Pressable forwards it to the slot, where flex: 1 resets the slot's basis on web and squeezes every tile into one row.
  tile: { flexGrow: 1, flexDirection: 'column', alignItems: 'flex-start', justifyContent: 'space-between',
    padding: 16, gap: 10, minHeight: 76, borderRadius: 17, borderCurve: 'continuous', overflow: 'hidden' },
  // Wide tile: label and detail vertically centred — no empty half.
  tileWide: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: 14, minHeight: 76 },
});
