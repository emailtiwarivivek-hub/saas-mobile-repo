import { useMemo, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Platform, ScrollView, Share, StyleSheet, View } from 'react-native';
import { Check, ChevronLeft, Clock, MapPin, PackageCheck, Search, Share2, Truck } from 'lucide-react-native';
import Svg, { Line } from 'react-native-svg';
import type { Home } from '../../../lib/portal';
import { openWebPage, webPageUrl } from '../../../lib/web';
import { Entrance, EntranceGroup, RefreshRow, useCloseSheet } from '../../../motion';
import { Text, TextInput } from '../../../text';
import { useTheme } from '../../../theme';
import { Action, Card, Copy, EmptyState, FilterChip, ListPage, Notice, Pressable } from '../../../ui';
import { RequestActions, RequestSheet } from '../../customer-notifications/router';
import { shipmentLabel, type Portal } from '../interactor';
import { Figures } from '../view';
import { SoftBarChart } from './chart';
import { CounterPass } from './barcode';
import { DashedLine, Deck } from './deck';
import { BusinessArt } from './art';
import { SolidBox } from '../../../solid-icons';
import {
  activeParcels, bookedAt, deliveredAt, emptyShipments, eventsOf, isActive, isLate, latestUpdate, matchesFilter,
  newestParcels, parcelDate, parcelFilters, parcelPlaces, parcelStyles, ParcelTiles, parseParcelNumber, StatusPill, statusInfo,
  statusOf, timestampOf, type ParcelFilter, type ParcelIcon, type Shipment,
} from './parcels';

const periods = ['Monthly', 'By status'] as const;
const statusGroups = [
  { status: 'booked', label: 'Booked' },
  { status: 'in_transit', label: 'In transit' },
  { status: 'out_for_delivery', label: 'Out for del.' },
  { status: 'delivered', label: 'Delivered' },
];
const monthFormat = new Intl.DateTimeFormat(undefined, { month: 'short', timeZone: 'UTC' });
const monthHeading = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric', timeZone: 'UTC' });
const trackRoute = (token: string) => 't/' + encodeURIComponent(token);

function monthlyBars(rib: Portal, day: string, shipments: Shipment[], data: Home['shipments_by_month']) {
  const months = new Map<string, { delivered: number; total: number }>();
  if (data != null) {
    for (const entry of data) months.set(entry.month.slice(0, 7), entry);
  } else {
    for (const shipment of shipments) {
      const at = timestampOf(latestUpdate(shipment)?.at);
      if (!Number.isFinite(at)) continue;
      const month = rib.clock(at).day.slice(0, 7);
      const count = months.get(month) ?? { delivered: 0, total: 0 };
      count.total++;
      if (statusOf(shipment) === 'delivered') count.delivered++;
      months.set(month, count);
    }
  }
  const [year, month] = day.split('-').map(Number);
  return Array.from({ length: 6 }, (_, index) => {
    const date = new Date(Date.UTC(year, month - 6 + index, 1));
    const key = date.toISOString().slice(0, 7);
    const { delivered, total } = months.get(key) ?? { delivered: 0, total: 0 };
    const label = monthFormat.format(date);
    return { key, label, value: delivered, figure: delivered,
      caption: `${label} · ${total} ${total === 1 ? 'shipment' : 'shipments'}${data != null ? '' : ' in recent history'}`,
      accessibilityLabel: `${label}, ${delivered} delivered, ${total} shipments` };
  });
}

function ParcelSearch({ shipments, open }: { shipments: Shipment[]; open: (number: number) => void }) {
  const c = useTheme();
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const submit = () => {
    const number = parseParcelNumber(value);
    if (!number) {
      input.current?.focus();
      return;
    }
    const match = shipments.find(item => String(item.number) === number);
    if (match) {
      input.current?.blur();
      setValue('');
      setError('');
      open(match.number);
    } else {
      setError(`No parcel #${number} in your ${shipments.length >= 20 ? 'latest 20' : 'parcels'}.`);
    }
  };
  return <View style={styles.stack}>
    <View style={[parcelStyles.row, styles.search, { backgroundColor: c.paper, borderColor: c.line }]}>
      <Search size={20} color={c.muted} />
      <TextInput ref={input} accessibilityLabel="Track a parcel by number" placeholder="Track a parcel by number"
        placeholderTextColor={c.muted} value={value} onChangeText={next => { setValue(next); setError(''); }}
        autoCorrect={false} keyboardType="default" returnKeyType="search" submitBehavior="submit" onSubmitEditing={submit}
        style={{ flex: 1, minWidth: 0, minHeight: 44, fontSize: 15, color: c.ink }} />
      <Pressable accessibilityRole="button" accessibilityLabel="Search parcels" onPress={submit}
        style={[styles.searchButton, { backgroundColor: c.cta }]}>
        <Search size={20} color={c.ctaInk} />
      </Pressable>
    </View>
    <Notice text={error} />
  </View>;
}

function deckStops(shipment: Shipment, rib: Portal, today: string) {
  const { origin, destination, receiver } = parcelPlaces(shipment);
  const booked = parcelDate(rib, bookedAt(shipment));
  const due = parcelDate(rib, shipment.due_on);
  const expected = due ? (isLate(shipment, today) ? 'Was due ' : 'Expected ') + due : receiver;
  return [{ place: shipment.hub?.trim() || origin, caption: booked }, { place: destination, caption: expected }].filter(stop => stop.place || stop.caption);
}

function ParcelDeck({ shipments, rib, today, open }: { shipments: Shipment[]; rib: Portal; today: string; open: (number: number) => void }) {
  return <Deck layout="logistics" noun="parcel" cards={shipments.map(shipment => ({
    id: String(shipment.number), revision: shipment, icon: SolidBox, title: '#' + shipment.number, label: `Parcel #${shipment.number}`,
    pill: <StatusPill status={shipment.status} variant="outline" />, status: statusInfo(shipment).label,
    stops: deckStops(shipment, rib, today), open: () => open(shipment.number),
  }))} />;
}

export function ShipmentsHome({ rib, home, openParcel, showParcels, openPass, code }: {
  rib: Portal; home: Home; code?: string | null; openParcel: (number: number) => void; showParcels: (filter: ParcelFilter) => void; openPass: () => void;
}) {
  const c = useTheme();
  const [period, setPeriod] = useState<string>(periods[0]);
  const shipments = home.shipments ?? emptyShipments;
  const today = rib.clock().day;
  const active = useMemo(() => activeParcels(shipments), [shipments]);
  const delivered = shipments.filter(item => matchesFilter(item, 'Delivered')).length;
  const recentOnly = shipments.length >= 20 ? 'Latest 20 parcels' : undefined;
  const monthBars = useMemo(() => monthlyBars(rib, today, shipments, home.shipments_by_month),
    [rib, today, shipments, home.shipments_by_month]);
  const statusBars = useMemo(() => statusGroups.map(({ status, label }) => {
    const value = shipments.filter(shipment => status === 'in_transit'
      ? ['picked_up', 'in_transit'].includes(statusOf(shipment))
      : statusOf(shipment) === status).length;
    const caption = shipmentLabel(status);
    return { label, value, figure: value, caption, accessibilityLabel: caption + ', ' + value };
  }), [shipments]);
  return <>
    <Entrance><ParcelSearch shipments={shipments} open={openParcel} /></Entrance>
    {active.length ? <Entrance>
      <View style={[parcelStyles.row, styles.wrap, { justifyContent: 'space-between' }]}>
        <Text accessibilityRole="header" style={[c.heading, { color: c.ink }]}>Active parcels ({active.length})</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="View all active parcels" onPress={() => showParcels('In delivery')}
          style={styles.viewAll}><Text style={{ color: c.primary, fontSize: 14, fontWeight: '600' }}>View all</Text></Pressable>
      </View>
      <RefreshRow revision={active[0]}>
        <ParcelCard shipment={active[0]} rib={rib} today={today} open={openParcel} lead />
      </RefreshRow>
      {active.length > 1 ? <ParcelDeck shipments={active.slice(1)} rib={rib} today={today} open={openParcel} /> : null}
    </Entrance> : shipments.length ? <Entrance>
      <Card style={parcelStyles.row}>
        <BusinessArt layout="logistics" width={96} />
        <View style={{ flex: 1 }}><Copy heading>Nothing on the way</Copy><Copy muted>Parcels you book will show up here.</Copy></View>
      </Card>
    </Entrance> : <EmptyState text="No parcels yet." />}
    <RequestActions rib={rib} />
    <CounterPass code={code} open={openPass} />
    <Figures items={[
      { label: 'In delivery', value: active.length, caption: recentOnly, icon: Truck, open: () => showParcels('In delivery') },
      { label: 'Delivered', value: delivered, caption: recentOnly, icon: PackageCheck, open: () => showParcels('Delivered') },
    ]} />
    <SoftBarChart key={period} title={period === 'Monthly' ? 'Deliveries per month' : 'Recent shipments by status'}
      bars={period === 'Monthly' ? monthBars : statusBars} selectedIndex={period === 'Monthly' ? 5 : 0}
      period={period} periods={periods} onPeriod={setPeriod} unit={period === 'Monthly' ? 'delivered' : 'parcels'} />
  </>;
}

/** Left to right, like the pictures: booked dot, green line, ring where the parcel is now, dashes to the last dot.
 *  Without a known position (returned, cancelled, not tracked yet) only grey dots and dashes. */
function RouteLine({ shipment, lead = false }: { shipment: Shipment; lead?: boolean }) {
  const c = useTheme();
  const { progress } = statusInfo(shipment);
  const status = statusOf(shipment);
  const done = status === 'delivered';
  const at = done ? 1 : progress == null || status === 'booked' ? 0 : progress;
  const now = status === 'failed' ? c.danger : c.primary;
  const weight = lead ? 3 : 2;
  return <View aria-hidden style={[styles.route, lead && styles.routeLead]}>
    {at > 0 ? <View style={[styles.routeDot, { backgroundColor: c.success }]} /> : null}
    {at > 0 ? <View style={{ flex: at, height: weight, backgroundColor: c.success }} /> : null}
    {at < 1 ? <>
      <View style={progress == null ? [styles.routeDot, { backgroundColor: c.line }]
        : [styles.routeRing, lead && styles.routeRingLead, { borderColor: now, backgroundColor: c.paper }]} />
      <View style={{ flex: 1 - at, height: weight }}>
        <Svg width="100%" height={weight} style={StyleSheet.absoluteFill}><Line x1={0} y1={weight / 2} x2="100%" y2={weight / 2} stroke={c.line} strokeWidth={weight} strokeDasharray="4 4" /></Svg>
      </View>
    </> : null}
    {done ? <View style={[styles.routeEnd, { backgroundColor: c.success }]}><Check size={11} color={c.ctaInk} strokeWidth={3.5} /></View>
      : <View style={[styles.routeDot, { backgroundColor: c.line }]} />}
  </View>;
}

function ParcelCard({ shipment, rib, today, open, lead = false }: { shipment: Shipment; rib: Portal; today: string; open: (number: number) => void; lead?: boolean }) {
  const c = useTheme();
  const { label } = statusInfo(shipment);
  const { receiver, destination, origin } = parcelPlaces(shipment);
  const from = shipment.hub?.trim() || origin;
  const about = shipment.contents?.trim() || receiver;
  const late = isLate(shipment, today);
  const delivered = statusOf(shipment) === 'delivered' ? parcelDate(rib, deliveredAt(shipment)) : '';
  const due = isActive(shipment) ? parcelDate(rib, shipment.due_on) : '';
  const booked = parcelDate(rib, bookedAt(shipment));
  const date = delivered || due;
  const dateLabel = delivered ? 'Delivered' : late ? 'Was due' : 'Est. arrival';
  return <Pressable accessibilityRole="button"
    accessibilityLabel={[`Parcel #${shipment.number}`, label, about, from && 'from ' + from, destination && 'to ' + destination, booked && 'booked ' + booked, date && dateLabel + ' ' + date].filter(Boolean).join(', ')}
    onPress={() => open(shipment.number)}>
    <Card style={{ gap: 0 }}>
      <View style={[parcelStyles.row, { gap: 12 }]}>
        <View style={[styles.tile, { backgroundColor: c.chip, borderColor: c.line }]}><SolidBox size={22} color={c.chipInk} /></View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={[styles.number, { color: c.ink }]}>#{shipment.number}</Text>
          {about ? <Text numberOfLines={1} style={{ fontSize: 13, lineHeight: 18, color: c.muted }}>{about}</Text> : null}
        </View>
        <View style={{ flexShrink: 0, maxWidth: '56%' }}><StatusPill status={shipment.status} /></View>
      </View>
      <View style={[styles.ends, { marginTop: lead ? 24 : 20 }]}>
        <Text numberOfLines={1} style={[styles.place, lead && styles.placeLead, { color: c.ink }]}>{from}</Text>
        <Text numberOfLines={1} style={[styles.place, lead && styles.placeLead, { color: c.ink, textAlign: 'right' }]}>{destination}</Text>
      </View>
      <RouteLine shipment={shipment} lead={lead} />
      <View style={styles.ends}>
        <View style={{ flex: 1 }}>{booked ? <>
          <Text style={[styles.date, { color: c.ink }]}>{booked}</Text>
          <Text style={[styles.dateLabel, { color: c.muted }]}>Booked</Text>
        </> : null}</View>
        <View style={{ flex: 1, alignItems: 'flex-end' }}>{date ? <>
          <Text style={[styles.date, { color: late && due ? c.danger : c.ink }]}>{date}</Text>
          <Text style={[styles.dateLabel, { color: c.muted }]}>{dateLabel}</Text>
        </> : null}</View>
      </View>
    </Card>
  </Pressable>;
}

export function ParcelsPage({ rib, home, filter, setFilter, openParcel, refresh, refreshing, errors }: {
  rib: Portal; home: Home; filter: ParcelFilter; setFilter: (filter: ParcelFilter) => void; openParcel: (number: number) => void;
  refresh: () => void; refreshing: boolean; errors: ReactNode;
}) {
  const c = useTheme();
  const shipments = home.shipments ?? emptyShipments;
  const today = rib.clock().day;
  const counts = parcelFilters.map(value => ({ value, count: shipments.filter(item => matchesFilter(item, value)).length }));
  const visibleFilter = filter === 'Returned' && !counts.find(item => item.value === 'Returned')?.count ? 'All' : filter;
  const groups = new Map<string, Shipment[]>();
  for (const item of newestParcels(shipments)) {
    if (!matchesFilter(item, visibleFilter)) continue;
    const at = timestampOf(item.created_at);
    const month = Number.isFinite(at) ? rib.clock(at).day.slice(0, 7) : '';
    const group = groups.get(month) ?? [];
    group.push(item);
    groups.set(month, group);
  }
  return <ListPage refresh={refresh} refreshing={refreshing}>
    {errors}
    <EntranceGroup>
      <Entrance><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {counts.filter(({ value, count }) => value !== 'Returned' || count > 0).map(({ value, count }) =>
          <FilterChip key={value} label={value} detail={String(count)} minHeight={44} selected={visibleFilter === value} onPress={() => setFilter(value)} />)}
      </ScrollView></Entrance>
      {[...groups].map(([month, items]) => <View key={month} style={styles.stack}>
        {month ? <Entrance><Text accessibilityRole="header" style={{ color: c.muted, fontSize: 13, fontWeight: '600', marginTop: 8 }}>
          {monthHeading.format(new Date(month + '-01'))}
        </Text></Entrance> : null}
        {items.map(item => <Entrance key={item.number}><RefreshRow revision={item}>
          <ParcelCard shipment={item} rib={rib} today={today} open={openParcel} />
        </RefreshRow></Entrance>)}
      </View>)}
      {groups.size ? null : <EmptyState text={visibleFilter === 'All' ? 'No parcels yet.' : 'No parcels match this filter.'} />}
      {shipments.length >= 20 ? <Entrance><Text style={{ color: c.muted, fontSize: 13 }}>Showing your latest 20 parcels.</Text></Entrance> : null}
    </EntranceGroup>
  </ListPage>;
}

function Timeline({ shipment, rib, due }: { shipment: Shipment; rib: Portal; due: string }) {
  const c = useTheme();
  const events = eventsOf(shipment);
  if (!events.length) return <Copy muted>No tracking updates yet.</Copy>;
  const active = isActive(shipment);
  return <View>
    {events.map((event, index) => {
      const newest = index === events.length - 1;
      const status = statusOf(event);
      const closed = status === 'returned' || status === 'cancelled';
      const color = status === 'failed' ? c.danger : closed ? c.muted : newest ? c.primary : c.success;
      const ring = newest && !closed;
      const label = status === 'picked_up' ? 'Picked up by courier' : statusInfo(event).label;
      return <View key={event.at + '/' + index} style={styles.timelineRow}>
        <View style={styles.timelineRail}>
          <View style={[styles.eventDot, { borderColor: color, backgroundColor: ring ? c.paper : color },
            ring && { width: 18, height: 18, borderRadius: 9, borderWidth: 4 }]} />
          {!newest ? <View style={[styles.eventLine, { backgroundColor: c.success }]} />
            : active ? <DashedLine color={c.muted} /> : null}
        </View>
        <View style={{ flex: 1, paddingBottom: !newest || active ? 16 : 0 }}>
          <Text style={{ color: c.ink, fontSize: newest ? 18 : 15, lineHeight: newest ? 26 : 20, fontWeight: newest ? '500' : '400' }}>{label}</Text>
          {Number.isFinite(timestampOf(event.at)) ? <Text style={[styles.eventAt, { color: c.muted }]}>{rib.timestamp(event.at)}</Text> : null}
        </View>
      </View>;
    })}
    {active ? <View style={styles.timelineRow}>
      <View style={styles.timelineRail}><View style={[styles.eventDot, { backgroundColor: c.muted }]} /></View>
      <Text style={{ flex: 1, color: c.muted, fontSize: 14 }}>{due ? (isLate(shipment, rib.clock().day) ? 'Was due ' : 'Expected delivery by ') + due : 'Delivery date to be confirmed'}</Text>
    </View> : null}
  </View>;
}

function Place({ label, text, icon: Icon }: { label: string; text: string; icon: ParcelIcon }) {
  const c = useTheme();
  return <View style={[parcelStyles.row, { gap: 12, marginTop: 4 }]}>
    <View style={[styles.tile, { backgroundColor: c.chip, borderColor: c.line }]}><Icon size={20} color={c.chipInk} /></View>
    <View style={{ flex: 1 }}>
      <Text style={{ color: c.muted, fontSize: 13, lineHeight: 18 }}>{label}</Text>
      <Text style={{ color: c.ink, fontSize: 15, lineHeight: 20 }}>{text}</Text>
    </View>
  </View>;
}

function DetailHeader({ title, close }: { title: string; close: () => void }) {
  const c = useTheme();
  const dismiss = useCloseSheet(close);
  return <View style={parcelStyles.row}>
    <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={dismiss} style={[styles.back, { borderColor: c.dark ? '#5c5c5c' : c.line }]}>
      <ChevronLeft size={22} color={c.ink} />
    </Pressable>
    <Text accessibilityRole="header" numberOfLines={1} style={[styles.number, { flex: 1, textAlign: 'center', color: c.ink }]}>{title}</Text>
    <View style={{ width: 52 }} />
  </View>;
}

export function ShipmentDetail({ shipment, rib, close, deliveryChange }: {
  shipment: Shipment; rib: Portal; close: () => void; deliveryChange: boolean;
}) {
  const c = useTheme();
  const [error, setError] = useState('');
  const [sharing, setSharing] = useState(false);
  const [shared, setShared] = useState(false);
  const [changing, setChanging] = useState(false);
  const number = '#' + shipment.number;
  const today = rib.clock().day;
  const due = parcelDate(rib, shipment.due_on);
  const late = isLate(shipment, today);
  const active = isActive(shipment);
  const eta = late ? 'Running late. It was due ' + due
    : shipment.due_on === today || statusOf(shipment) === 'out_for_delivery' ? 'Arriving today' : 'Expected by ' + due;
  const { origin, destination, delivery } = parcelPlaces(shipment);
  const contents = [shipment.contents?.trim(), shipment.pieces != null ? `${shipment.pieces} ${shipment.pieces === 1 ? 'piece' : 'pieces'}` : '',
    shipment.weight_kg != null ? shipment.weight_kg + ' kg' : ''].filter(Boolean).join(' · ');
  const track = () => {
    setError('');
    void openWebPage(trackRoute(shipment.track_token)).catch(() => setError('Could not open shipment tracking.'));
  };
  const share = async () => {
    if (sharing) return;
    setError('');
    setShared(false);
    setSharing(true);
    try {
      const url = webPageUrl(trackRoute(shipment.track_token));
      const title = 'Shipment ' + number;
      const result = await Share.share(Platform.OS === 'ios' ? { title, url } : { title, message: url });
      setShared(result.action === Share.sharedAction);
    } catch {
      setError('Could not share tracking link.');
    } finally {
      setSharing(false);
    }
  };
  return <RequestSheet rib={rib} category={changing ? 'delivery_change' : null} subject={'Change a delivery: parcel ' + number}
    close={close} back={() => setChanging(false)}>
    <ListPage><EntranceGroup>
      <Entrance><DetailHeader title={number} close={close} /></Entrance>
      <Entrance><ParcelTiles items={[
        { label: 'Share tracking link', icon: Share2, loading: sharing, onPress: () => void share() },
        ...(active && deliveryChange ? [{ label: 'Change this delivery', icon: SolidBox, onPress: () => setChanging(true) }] : []),
      ]} /></Entrance>
      <Notice text={error} />
      {shared ? <View accessibilityLiveRegion="polite" style={parcelStyles.row}>
        <Check size={16} color={c.success} /><Copy muted>Tracking link shared</Copy>
      </View> : null}
      <Entrance><Card style={[parcelStyles.row, { gap: 12 }]}>
        <View style={[styles.tile, { backgroundColor: c.chip, borderColor: c.line }]}><SolidBox size={22} color={c.chipInk} /></View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={[styles.number, { color: c.ink }]}>{number}</Text>
          {contents ? <Text style={{ color: c.muted, fontSize: 13, lineHeight: 18 }}>{contents}</Text> : null}
        </View>
        <View style={{ maxWidth: '56%' }}><StatusPill status={shipment.status} /></View>
      </Card></Entrance>
      {origin || destination ? <Entrance><Card>
        <View style={styles.ends}>
          <Text numberOfLines={1} style={[styles.place, styles.placeLead, { color: c.ink }]}>{origin}</Text>
          <Text numberOfLines={1} style={[styles.place, styles.placeLead, { color: c.ink, textAlign: 'right' }]}>{destination}</Text>
        </View>
        <RouteLine shipment={shipment} lead />
      </Card></Entrance> : null}
      {active && (due || statusOf(shipment) === 'out_for_delivery') ? <Entrance><View style={[parcelStyles.row, styles.eta, {
        backgroundColor: late ? c.danger + '14' : c.chip,
        borderColor: late ? c.danger + '40' : c.chipInk + '40',
      }]}>
        <Clock size={20} color={late ? c.danger : c.chipInk} />
        <Text style={{ flex: 1, color: late ? c.danger : c.ink, fontSize: 14, lineHeight: 20, fontWeight: '600' }}>{eta}</Text>
      </View></Entrance> : null}
      <Entrance><Card><Copy heading>Route</Copy><Timeline shipment={shipment} rib={rib} due={due} /></Card></Entrance>
      {origin || delivery ? <Entrance><Card>
        <Copy heading>Delivery</Copy>
        {origin ? <Place label="From" text={origin} icon={SolidBox} /> : null}
        {delivery ? <Place label="To" text={delivery} icon={MapPin} /> : null}
      </Card></Entrance> : null}
      <Entrance><Action label="Open full tracking" onPress={track} /></Entrance>
    </EntranceGroup></ListPage>
  </RequestSheet>;
}

const styles = StyleSheet.create({
  stack: { gap: 8 },
  search: { minHeight: 58, borderRadius: 12, borderWidth: 1, borderCurve: 'continuous', paddingLeft: 16, paddingRight: 7 },
  back: { width: 52, height: 52, borderRadius: 12, borderCurve: 'continuous', borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  searchButton: { width: 44, height: 44, borderRadius: 8, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center' },
  wrap: { flexWrap: 'wrap' },
  viewAll: { minHeight: 44, minWidth: 44, justifyContent: 'center' },
  tile: { width: 44, height: 44, borderRadius: 12, borderCurve: 'continuous', borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  number: { fontSize: 17, lineHeight: 22, fontWeight: '600', fontVariant: ['tabular-nums'] },
  ends: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  place: { flex: 1, fontSize: 15, lineHeight: 20, fontWeight: '500' },
  placeLead: { fontSize: 17, lineHeight: 22, fontWeight: '600' },
  date: { fontSize: 14, lineHeight: 20, fontWeight: '500', fontVariant: ['tabular-nums'] },
  dateLabel: { fontSize: 12, lineHeight: 16 },
  route: { flexDirection: 'row', alignItems: 'center', height: 18, marginTop: 8, marginBottom: 12 },
  routeLead: { height: 22, marginTop: 12, marginBottom: 14 },
  routeDot: { width: 13, height: 13, borderRadius: 7 },
  routeRing: { width: 17, height: 17, borderRadius: 9, borderWidth: 4 },
  routeRingLead: { width: 21, height: 21, borderRadius: 11, borderWidth: 5 },
  routeEnd: { width: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  eta: { paddingVertical: 14, paddingHorizontal: 16, borderRadius: 14, borderCurve: 'continuous', borderWidth: 1 },
  timelineRow: { flexDirection: 'row', gap: 14 },
  timelineRail: { alignItems: 'center', width: 18, paddingTop: 4 },
  eventDot: { width: 12, height: 12, borderRadius: 8 },
  eventAt: { fontSize: 13, lineHeight: 18, fontVariant: ['tabular-nums'] },
  eventLine: { width: 1.5, flex: 1, marginBottom: -4 },
});
