import { useEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Animated, PanResponder, Platform, ScrollView, Share, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Check, ChevronLeft, ChevronRight, Clock, MapPin, PackageCheck, Search, Share2, Truck } from 'lucide-react-native';
import Svg, { Line } from 'react-native-svg';
import type { Home } from '../../../lib/portal';
import { openWebPage, webPageUrl } from '../../../lib/web';
import { animate, Entrance, EntranceGroup, RefreshRow, useCloseSheet, useReducedMotion } from '../../../motion';
import { Text, TextInput } from '../../../text';
import { useTheme, white } from '../../../theme';
import { Action, Card, Copy, EmptyState, FilterChip, ListPage, Notice, Pressable } from '../../../ui';
import { parcelTones } from '../../../verticals';
import { RequestActions, RequestSheet } from '../../customer-notifications/router';
import { shipmentLabel, type Portal } from '../interactor';
import { Figures } from '../view';
import { SoftBarChart } from './chart';
import { Barcode, code39 } from './barcode';
import { ParcelArt } from './parcel-art';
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
const monthHeading = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const deckTones = [parcelTones.yellow, parcelTones.violet, parcelTones.coral];
const ink = parcelTones.ink;
const mutedInk = ink + 'bf';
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
    <View style={[parcelStyles.row, styles.search, { backgroundColor: c.dark ? c.cta : c.paper }]}>
      <TextInput ref={input} accessibilityLabel="Track a parcel by number" placeholder="Track a parcel by number"
        placeholderTextColor={c.dark ? mutedInk : c.muted} value={value} onChangeText={next => { setValue(next); setError(''); }}
        autoCorrect={false} keyboardType="default" returnKeyType="search" submitBehavior="submit" onSubmitEditing={submit}
        style={{ flex: 1, minWidth: 0, minHeight: 44, fontSize: 15, color: c.dark ? ink : c.ink }} />
      <Pressable accessibilityRole="button" accessibilityLabel="Search parcels" onPress={submit}
        style={[styles.searchButton, { backgroundColor: ink }]}>
        <Search size={20} color={white} />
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

function DashedLine({ color }: { color: string }) {
  return <View style={{ flex: 1, width: 2, marginBottom: -4 }}>
    <Svg width={2} height="100%" style={StyleSheet.absoluteFill}><Line x1={1} y1={0} x2={1} y2="100%" stroke={color} strokeDasharray="3 3" /></Svg>
  </View>;
}

function DeckRoute({ stops }: { stops: ReturnType<typeof deckStops> }) {
  return <View>
    {stops.map(({ place, caption }, index) => <View key={index} style={{ flexDirection: 'row', gap: 12 }}>
      <View style={{ alignItems: 'center', width: 14, paddingTop: 4 }}>
        <View style={[styles.deckDot, { backgroundColor: index ? white : ink }]}>
          {index ? <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: ink }} /> : null}
        </View>
        {index < stops.length - 1 ? <DashedLine color={ink} /> : null}
      </View>
      <View style={{ flex: 1, paddingBottom: index < stops.length - 1 ? 16 : 0 }}>
        {caption ? <Text style={{ color: ink, fontSize: 13, lineHeight: 18 }}>{caption}</Text> : null}
        {place ? <Text numberOfLines={1} style={{ color: ink, fontSize: 15, lineHeight: 20, fontWeight: '500' }}>{place}</Text> : null}
      </View>
    </View>)}
  </View>;
}

function ParcelDeck({ shipments, rib, today, open }: { shipments: Shipment[]; rib: Portal; today: string; open: (number: number) => void }) {
  const c = useTheme();
  const reduced = useReducedMotion();
  const { width } = useWindowDimensions();
  const [chosen, choose] = useState(shipments[0].number);
  const found = shipments.findIndex(item => item.number === chosen);
  const index = Math.max(found, 0);
  const shipment = shipments[index];
  const stops = deckStops(shipment, rib, today);
  if (found < 0) choose(shipment.number);
  const size = width < 380 ? 120 : 168;
  const edges = Math.min(shipments.length - 1, 2);
  const [offset] = useState(() => new Animated.Value(0));
  const [opacity] = useState(() => new Animated.Value(1));
  const [rise] = useState(() => new Animated.Value(0));
  const switching = useRef(false);
  const nextIndex = (index + 1) % shipments.length;
  useEffect(() => {
    offset.setValue(0);
    opacity.setValue(1);
    rise.setValue(0);
    switching.current = false;
    return () => { offset.stopAnimation(); opacity.stopAnimation(); rise.stopAnimation(); };
  }, [offset, opacity, rise, reduced]);
  const next = (direction: number) => {
    if (!edges || switching.current) return;
    const number = shipments[nextIndex].number;
    if (reduced !== false) {
      choose(number);
      return;
    }
    switching.current = true;
    animate(opacity, 0, 160);
    animate(offset, width * .35 * direction, 160, () => {
      choose(number);
      offset.setValue(0);
      rise.setValue(16);
      animate(opacity, 1, 160);
      animate(rise, 0, 160, () => { switching.current = false; });
    });
  };
  return <View style={{ gap: 12 }}>
    <View style={{ paddingBottom: edges * 16 }}>
      {Array.from({ length: edges }, (_, n) => edges - n).map(edge => (
        <View key={edge} pointerEvents="none" style={[styles.edge, { left: 14 * edge, right: 14 * edge,
          bottom: (edges - edge) * 16, backgroundColor: deckTones[((index + edge) % shipments.length) % deckTones.length] }]} />
      ))}
      <DeckGesture enabled={edges > 0} onSwipe={next}>
        <Animated.View style={{ opacity, transform: [{ translateX: offset }, { translateY: rise }] }}>
          <RefreshRow revision={shipment}>
            <Pressable accessibilityRole="button" accessibilityLabel={[
              `Parcel #${shipment.number}`, statusInfo(shipment).label, ...stops.flatMap(stop => [stop.caption, stop.place]),
            ].filter(Boolean).join(', ')}
              onPress={() => { if (!switching.current) open(shipment.number); }} style={[styles.deckCard, { backgroundColor: deckTones[index % deckTones.length] }]}>
              <View style={parcelStyles.row}>
                <View style={[parcelStyles.row, { flex: 1, minWidth: 0 }]}>
                  <View style={[parcelStyles.disc, { backgroundColor: white }]}><SolidBox size={22} color={ink} /></View>
                  <Text style={{ flexShrink: 1, color: ink, fontSize: 18, lineHeight: 24, fontWeight: '600' }}>#{shipment.number}</Text>
                </View>
                <View style={styles.deckStatus}><StatusPill status={shipment.status} variant="outline" /></View>
              </View>
              <View style={{ position: 'absolute', right: 0, bottom: -8 }} pointerEvents="none"><ParcelArt width={size} /></View>
              <View style={{ flexGrow: 1, justifyContent: 'flex-end', marginRight: size - 12 }}>
                <DeckRoute stops={stops} />
              </View>
            </Pressable>
          </RefreshRow>
        </Animated.View>
      </DeckGesture>
      {edges > 0 ? <View style={{ position: 'absolute', bottom: -20, left: 14, right: 14 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Show next parcel, ${nextIndex + 1} of ${shipments.length}`}
          style={{ height: Math.max(44, edges * 16 + 20) }} onPress={() => next(-1)} />
      </View> : null}
    </View>
    {edges > 0 ? <View accessible accessibilityLabel={`${index + 1} of ${shipments.length}`} style={styles.deckIndicator}>
      {shipments.length > 6 ? <Text style={{ color: c.muted, fontSize: 12 }}>{index + 1} of {shipments.length}</Text>
        : shipments.map((item, n) => <View key={item.number} style={{ height: 8, width: 8, borderRadius: 4,
          backgroundColor: index === n ? c.ink : c.subtle }} />)}
    </View> : null}
  </View>;
}

function DeckGesture({ enabled, onSwipe, children }: { enabled: boolean; onSwipe: (direction: number) => void; children: ReactNode }) {
  // One responder for the deck's lifetime: a refresh in the middle of a swipe must not lose it.
  const latest = useRef({ enabled, onSwipe });
  useEffect(() => { latest.current = { enabled, onSwipe }; });
  // eslint-disable-next-line react-hooks/refs -- read only inside the touch handlers, never while rendering
  const [pan] = useState(() => PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_, g) => latest.current.enabled && Math.abs(g.dx) >= 16 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
    // dx starts over on grant, so this measures travel beyond the capture threshold.
    onPanResponderRelease: (_, g) => { if (Math.abs(g.dx) >= 8) latest.current.onSwipe(g.dx < 0 ? -1 : 1); },
  }));
  return <View {...pan.panHandlers}>{children}</View>;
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
    <RequestActions rib={rib} tiles />
    {active.length ? <Entrance>
      <View style={[parcelStyles.row, styles.wrap, { justifyContent: 'space-between' }]}>
        <Text accessibilityRole="header" style={[c.heading, { color: c.ink }]}>Active parcels ({active.length})</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="View all active parcels" onPress={() => showParcels('In delivery')}
          style={styles.viewAll}><Text style={{ color: c.ink, fontSize: 14, fontWeight: '600' }}>View all</Text></Pressable>
      </View>
      <ParcelDeck shipments={active} rib={rib} today={today} open={openParcel} />
    </Entrance> : shipments.length ? <Entrance>
      <Card style={parcelStyles.row}>
        <ParcelArt width={96} />
        <View style={{ flex: 1 }}><Copy heading>Nothing on the way</Copy><Copy muted>Parcels you book will show up here.</Copy></View>
      </Card>
    </Entrance> : <EmptyState text="No parcels yet." />}
    <Entrance><Pressable accessibilityRole="button" accessibilityLabel={['Show my pass', code && 'customer number ' + code].filter(Boolean).join(', ')}
      onPress={openPass} style={styles.pass}>
      {/* Dark bars on white in both modes: scanners can't read them the other way round. */}
      {code && code39(code) ? <View style={styles.barcode}><Barcode text={code} color={ink} height={52} /></View> : null}
      <View style={[parcelStyles.row, { justifyContent: 'center' }]}>
        <Text style={{ color: c.ink, fontSize: 13, lineHeight: 18, textAlign: 'center' }}>
          {code && code39(code) ? code + '. Scan me at the counter' : 'Show my pass at the counter'}
        </Text>
        <ChevronRight size={16} color={c.ink} />
      </View>
    </Pressable></Entrance>
    <Figures items={[
      { label: 'In delivery', value: active.length, caption: recentOnly, icon: Truck, open: () => showParcels('In delivery') },
      { label: 'Delivered', value: delivered, caption: recentOnly, icon: PackageCheck, open: () => showParcels('Delivered') },
    ]} />
    <SoftBarChart key={period} title={period === 'Monthly' ? 'Deliveries per month' : 'Recent shipments by status'}
      bars={period === 'Monthly' ? monthBars : statusBars} selectedIndex={period === 'Monthly' ? 5 : 0}
      period={period} periods={periods} onPeriod={setPeriod} unit={period === 'Monthly' ? 'delivered' : 'parcels'}
      accent={parcelTones.violet} />
  </>;
}

/** Left to right, like the pictures: booked dot, green line, ring where the parcel is now, dashes to the last dot.
 *  Without a known position (returned, cancelled, not tracked yet) only grey dots and dashes. */
function RouteLine({ shipment }: { shipment: Shipment }) {
  const c = useTheme();
  const { progress } = statusInfo(shipment);
  const status = statusOf(shipment);
  const end = c.dark ? '#6f6f6f' : '#d5d8de';
  const done = status === 'delivered';
  const at = done ? 1 : progress == null || status === 'booked' ? 0 : progress;
  const now = status === 'failed' ? parcelTones.coral : parcelTones.green;
  return <View aria-hidden style={styles.route}>
    {at > 0 ? <View style={[styles.routeDot, { backgroundColor: parcelTones.green }]} /> : null}
    {at > 0 ? <View style={{ flex: at, height: 1.5, backgroundColor: parcelTones.green }} /> : null}
    {at < 1 ? <>
      <View style={progress == null ? [styles.routeDot, { backgroundColor: end }] : [styles.routeRing, { borderColor: now }]} />
      <View style={{ flex: 1 - at, height: 2 }}>
        <Svg width="100%" height={2} style={StyleSheet.absoluteFill}><Line x1={0} y1={1} x2="100%" y2={1} stroke={end} strokeWidth={1.5} strokeDasharray="4 4" /></Svg>
      </View>
    </> : null}
    {done ? <View style={[styles.routeEnd, { backgroundColor: parcelTones.green }]}><Check size={11} color={white} strokeWidth={3.5} /></View>
      : <View style={[styles.routeDot, { backgroundColor: end }]} />}
  </View>;
}

function ParcelCard({ shipment, rib, today, open }: { shipment: Shipment; rib: Portal; today: string; open: (number: number) => void }) {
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
        <View style={[parcelStyles.disc, { backgroundColor: white }]}><SolidBox size={22} color={ink} /></View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={{ fontSize: 17, lineHeight: 22, fontWeight: '600', color: c.ink }}>#{shipment.number}</Text>
          {about ? <Text numberOfLines={1} style={{ fontSize: 13, lineHeight: 18, color: c.dark ? c.ink : c.muted }}>{about}</Text> : null}
        </View>
        <View style={{ flexShrink: 0, maxWidth: '56%' }}><StatusPill status={shipment.status} /></View>
      </View>
      <View style={[styles.ends, { marginTop: 20 }]}>
        <Text numberOfLines={1} style={[styles.place, { color: c.ink }]}>{from}</Text>
        <Text numberOfLines={1} style={[styles.place, { color: c.ink, textAlign: 'right' }]}>{destination}</Text>
      </View>
      <RouteLine shipment={shipment} />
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
      const color = status === 'failed' ? parcelTones.coral : closed ? c.muted : parcelTones.green;
      const ring = newest && !closed;
      const label = status === 'picked_up' ? 'Picked up by courier' : statusInfo(event).label;
      return <View key={event.at + '/' + index} style={styles.timelineRow}>
        <View style={styles.timelineRail}>
          <View style={[styles.eventDot, { borderColor: color, backgroundColor: ring ? white : color },
            ring && { width: 18, height: 18, borderRadius: 9, borderWidth: 4 }]} />
          {!newest ? <View style={[styles.eventLine, { backgroundColor: parcelTones.green }]} />
            : active ? <DashedLine color={c.muted} /> : null}
        </View>
        <View style={{ flex: 1, paddingBottom: !newest || active ? 16 : 0 }}>
          <Text style={{ color: c.ink, fontSize: newest ? 18 : 15, lineHeight: newest ? 26 : 20, fontWeight: newest ? '500' : '400' }}>{label}</Text>
          {Number.isFinite(timestampOf(event.at)) ? <Text style={{ color: c.muted, fontSize: 13 }}>{rib.timestamp(event.at)}</Text> : null}
        </View>
      </View>;
    })}
    {active ? <View style={styles.timelineRow}>
      <View style={styles.timelineRail}><View style={[styles.eventDot, { backgroundColor: c.muted }]} /></View>
      <Text style={{ flex: 1, color: c.muted, fontSize: 14 }}>{due ? (isLate(shipment, rib.clock().day) ? 'Was due ' : 'Expected delivery by ') + due : 'Delivery'}</Text>
    </View> : null}
  </View>;
}

function Place({ label, text, icon: Icon }: { label: string; text: string; icon: ParcelIcon }) {
  const c = useTheme();
  return <View style={[parcelStyles.row, { gap: 12, marginTop: 4 }]}>
    <View style={[parcelStyles.disc, { backgroundColor: c.tile }]}><Icon size={20} color={c.ink} /></View>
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
    <Text accessibilityRole="header" numberOfLines={1} style={{ flex: 1, textAlign: 'center', color: c.ink, fontSize: 17, lineHeight: 24 }}>{title}</Text>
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
  const { origin, delivery } = parcelPlaces(shipment);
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
        <View style={[parcelStyles.disc, { backgroundColor: white }]}><SolidBox size={22} color={ink} /></View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={{ color: c.ink, fontSize: 17, lineHeight: 22, fontWeight: '600' }}>{number}</Text>
          {contents ? <Text style={{ color: c.dark ? c.ink : c.muted, fontSize: 13, lineHeight: 18 }}>{contents}</Text> : null}
        </View>
        <View style={{ maxWidth: '56%' }}><StatusPill status={shipment.status} /></View>
      </Card></Entrance>
      {active && (due || statusOf(shipment) === 'out_for_delivery') ? <Entrance><View style={[parcelStyles.row, {
        paddingVertical: 14, paddingHorizontal: 16, borderRadius: 22, backgroundColor: late ? parcelTones.coral : parcelTones.mint,
      }]}>
        <Clock size={20} color={ink} />
        <Text style={{ flex: 1, color: ink, fontSize: 14, lineHeight: 20, fontWeight: '500' }}>{eta}</Text>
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
  search: { minHeight: 58, borderRadius: 999, paddingLeft: 22, paddingRight: 7 },
  pass: { gap: 8, paddingVertical: 16 },
  barcode: { backgroundColor: white, borderRadius: 22, borderCurve: 'continuous', paddingVertical: 12, paddingHorizontal: 8 },
  back: { width: 52, height: 52, borderRadius: 26, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  searchButton: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  wrap: { flexWrap: 'wrap' },
  viewAll: { minHeight: 44, minWidth: 44, justifyContent: 'center' },
  edge: { position: 'absolute', height: 80, borderRadius: 30, borderCurve: 'continuous' },
  deckCard: { borderRadius: 30, borderCurve: 'continuous', padding: 16, minHeight: 200, gap: 12, overflow: 'hidden' },
  deckStatus: { flexShrink: 1, maxWidth: '58%' },
  deckDot: { width: 13, height: 13, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
  deckIndicator: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 },
  ends: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  place: { flex: 1, fontSize: 15, lineHeight: 20, fontWeight: '500' },
  date: { fontSize: 14, lineHeight: 20 },
  dateLabel: { fontSize: 12, lineHeight: 16 },
  route: { flexDirection: 'row', alignItems: 'center', height: 18, marginTop: 8, marginBottom: 12 },
  routeDot: { width: 13, height: 13, borderRadius: 7 },
  routeRing: { width: 17, height: 17, borderRadius: 9, borderWidth: 4, backgroundColor: white },
  routeEnd: { width: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  timelineRow: { flexDirection: 'row', gap: 14 },
  timelineRail: { alignItems: 'center', width: 18, paddingTop: 4 },
  eventDot: { width: 12, height: 12, borderRadius: 8 },
  eventLine: { width: 1.5, flex: 1, marginBottom: -4 },
});
