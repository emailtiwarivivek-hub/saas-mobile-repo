/** Courier: Home. */
import { Entrance, EntranceGroup, RefreshRow } from '../../../motion';
import { memo, useCallback, useMemo, useRef, useState } from 'react';
import { FlatList, Platform, Share, StyleSheet, View } from 'react-native';
import { Check, Package, PackageCheck, Truck } from 'lucide-react-native';
import { Text } from '../../../text';
import type { Home } from '../../../lib/portal';
import { openWebPage, webPageUrl } from '../../../lib/web';
import { Action, Card, Copy, DateGroupCard, DetailSheet, Dot, EmptyState, FilterChip, HeroFigure, LedgerRow, ListPage, Notice, Pill } from '../../../ui';
import { OnBand, space, type, useTheme } from '../../../theme';
import { RequestActions } from '../../customer-notifications/router';
import { Figures } from '../view';
import { shipmentLabel, type Portal } from '../interactor';
import { SoftBarChart } from './chart';
import { groupByDay } from './shared';

type Shipment = NonNullable<Home['shipments']>[number] & {
  created_at?: string | null;
  pieces?: number | null;
  drop_pincode?: string | null;
};
const emptyShipments: Shipment[] = [];
const filters = ['All', 'Active', 'Delivered'] as const;
const periods = ['Monthly', 'By status'] as const;
const steps = ['Booked', 'Picked up', 'In transit', 'Out for delivery', 'Delivered'];
const statusGroups = [
  { status: 'booked', label: 'Booked' },
  { status: 'in_transit', label: 'In transit' },
  { status: 'out_for_delivery', label: 'Out for del.' },
  { status: 'delivered', label: 'Delivered' },
];
const monthFormat = new Intl.DateTimeFormat(undefined, { month: 'short', timeZone: 'UTC' });
const trackRoute = (token: string) => 't/' + encodeURIComponent(token);
const statusOf = (shipment: Shipment) => shipment.status.trim().toLowerCase().replace(/[- ]/g, '_');
const isActive = (shipment: Shipment) => !['delivered', 'returned', 'cancelled', 'failed'].includes(statusOf(shipment));
const isMoving = (shipment: Shipment) => ['picked_up', 'in_transit', 'out_for_delivery'].includes(statusOf(shipment));
const shipmentKey = (shipment: Shipment) => String(shipment.number);
const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: space.sm },
  heroHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: space.sm },
  checkpoints: { flexDirection: 'row', gap: space.xs },
  checkpoint: { flex: 1, gap: space.xs },
  checkpointBar: { height: 4, borderRadius: 2, borderCurve: 'continuous' },
  flex: { flex: 1 },
  list: { paddingHorizontal: space.lg, paddingTop: space.md, paddingBottom: space.xl, gap: space.sm },
});

function eventsOf(shipment: Shipment) {
  if (shipment.events?.length) {
    const time = (at: string) => {
      const parsed = Date.parse(at);
      return Number.isFinite(parsed) ? parsed : Number.MIN_SAFE_INTEGER;
    };
    return [...shipment.events].reverse().sort((a, b) => time(b.at) - time(a.at));
  }
  return shipment.latest_event ? [shipment.latest_event] : [];
}

function latestUpdate(shipment: Shipment) {
  return shipment.latest_event ?? eventsOf(shipment)[0];
}

function shipmentDate(shipment: Shipment) {
  return shipment.created_at || latestUpdate(shipment)?.at || '';
}

function lastMove(shipment: Shipment) {
  return Date.parse(latestUpdate(shipment)?.at ?? '') || Date.parse(shipment.created_at ?? '') || 0;
}

function monthlyBars(rib: Portal, day: string, shipments: Shipment[], data: Home['shipments_by_month']) {
  const months = new Map<string, { delivered: number; total: number }>();
  if (data != null) {
    for (const entry of data) months.set(entry.month.slice(0, 7), entry);
  } else {
    for (const shipment of shipments) {
      const at = Date.parse(latestUpdate(shipment)?.at ?? '');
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
    // Use UTC solely to step through already-local business calendar months.
    const date = new Date(Date.UTC(year, month - 6 + index, 1));
    const key = date.toISOString().slice(0, 7);
    const { delivered, total } = months.get(key) ?? { delivered: 0, total: 0 };
    const label = monthFormat.format(date);
    return { key, label, value: delivered, figure: delivered,
      caption: `${label} · ${total} ${total === 1 ? 'shipment' : 'shipments'}${data != null ? '' : ' in recent history'}`,
      accessibilityLabel: `${label}, ${delivered} delivered, ${total} shipments` };
  });
}

const ShipmentRow = memo(function ShipmentRow({ number, status, latest, pieces, pincode, onOpen }: {
  number: number; status: string; latest?: string; pieces?: number | null; pincode?: string | null;
  onOpen: (number: number) => void;
}) {
  const open = useCallback(() => onOpen(number), [number, onOpen]);
  const parcel = [pieces != null ? `${pieces} ${pieces === 1 ? 'piece' : 'pieces'}` : undefined, pincode].filter(Boolean).join(' · ');
  return <LedgerRow icon={Package} title={`#${number} · ${status}`} meta={latest} chip={parcel} onPress={open}
    accessibilityLabel={[`View shipment ${number}`, status, latest, parcel].filter(Boolean).join(', ')} />;
});

function Checkpoints({ status, rib }: { status: string; rib: Portal }) {
  const c = useTheme();
  const current = steps.indexOf(shipmentLabel(status.replace(/-/g, '_')));
  if (current < 0) return <Copy muted>{shipmentLabel(status)}</Copy>;
  return <View style={styles.checkpoints}>
    {steps.map((step, i) => <View key={step} style={styles.checkpoint}>
      <View style={[styles.checkpointBar, { backgroundColor: i <= current ? (c.onBand ? c.ink : c.dark ? rib.config.tint : rib.config.accent) : c.line }]} />
      <Text style={[type.label, { color: i === current ? c.ink : c.muted, fontWeight: i === current ? '600' : '400' }]}>{step}</Text>
    </View>)}
  </View>;
}

function Timeline({ events, rib }: { events: { status: string; at: string }[]; rib: Portal }) {
  const c = useTheme();
  const active = c.onBand ? c.ink : c.dark ? rib.config.tint : rib.config.accent;
  return <>{events.map((event, index) => (
    <View key={event.at + '/' + index} style={{ flexDirection: 'row', gap: 12 }}>
      <View style={{ alignItems: 'center', paddingTop: 8 }}>
        <Dot color={index === 0 ? active : c.muted} />
        {index < events.length - 1 && <View style={{ flex: 1, width: 2, backgroundColor: c.line, marginBottom: -16 }} />}
      </View>
      <View style={{ flex: 1 }}>
        <Copy>{shipmentLabel(event.status)}</Copy>
        {Number.isFinite(Date.parse(event.at)) ? <Copy muted>{rib.timestamp(event.at)}</Copy> : null}
      </View>
    </View>
  ))}</>;
}

function ShipmentDetail({ shipment, rib, onTrack, onShare, error, sharing, shared }: {
  shipment: Shipment;
  rib: Portal;
  onTrack: () => void;
  onShare: () => void;
  error: string;
  sharing: boolean;
  shared: boolean;
}) {
  const c = useTheme();
  const accent = c.dark ? rib.config.tint : rib.config.accent;
  const events = eventsOf(shipment);
  return (
    <>
      <View style={styles.heroHeader}>
        <Copy heading>Shipment #{shipment.number}</Copy>
        <Pill text={shipmentLabel(shipment.status)} accent={accent} />
      </View>
      <Checkpoints status={shipment.status} rib={rib} />
      <Card>
        {events.length ? <Timeline events={events} rib={rib} /> : <Copy muted>No tracking updates yet.</Copy>}
      </Card>
      <Notice text={error} />
      <Action primary label="Share tracking link" loading={sharing} onPress={onShare} />
      {shared ? <View accessibilityLiveRegion="polite" style={styles.row}>
        <Check size={16} color={c.success} /><Copy muted>Tracking link shared</Copy>
      </View> : null}
      <Action label="Open full tracking" onPress={onTrack} />
    </>
  );
}

export function ShipmentsHome({ rib, home }: { rib: Portal; home: Home }) {
  const c = useTheme();
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<number | null>(null);
  const [bucket, setBucket] = useState<'moving' | 'delivered' | null>(null);
  const [filter, setFilter] = useState<typeof filters[number]>('All');
  const [period, setPeriod] = useState<string>(periods[0]);
  const [sharing, setSharing] = useState(false);
  const [shared, setShared] = useState(false);
  const shareAttempt = useRef(0);
  const shipments: Shipment[] = home.shipments ?? emptyShipments;
  const today = rib.clock().day;

  const { moving, delivered, featured } = useMemo(() => {
    const moving = shipments.filter(isMoving);
    const featured = shipments.filter(isActive).sort((a, b) => lastMove(b) - lastMove(a))[0];
    const delivered = shipments.filter(shipment => {
      const event = latestUpdate(shipment);
      if (statusOf(shipment) !== 'delivered' || !event) return false;
      const at = Date.parse(event.at);
      if (!Number.isFinite(at)) return false;
      const day = rib.clock(at).day;
      return day <= today && (Date.parse(today) - Date.parse(day)) / 86400000 < 30;
    });
    return { moving, featured, delivered };
  }, [shipments, rib, today]);
  const featuredEvent = featured ? latestUpdate(featured) : undefined;
  const active = selected !== null ? shipments.find(s => s.number === selected) : undefined;
  const recentOnly = shipments.length === 20 ? 'Recent 20 shipments' : undefined;
  const groups = useMemo(() => {
    const matching = shipments.filter(shipment => filter === 'All' ||
      (filter === 'Active' ? isActive(shipment) : statusOf(shipment) === 'delivered'));
    const grouped = groupByDay(matching, shipmentDate, rib).sort((a, b) => b.day.localeCompare(a.day));
    const undated = matching.filter(shipment => !Number.isFinite(Date.parse(shipmentDate(shipment))));
    return undated.length ? [...grouped, { day: '', items: undated }] : grouped;
  }, [shipments, filter, rib]);

  const monthBars = useMemo(() => monthlyBars(rib, today, shipments, home.shipments_by_month),
    [rib, today, shipments, home.shipments_by_month]);
  const statusBars = useMemo(() => {
    return statusGroups.map(({ status, label }) => {
      const value = shipments.filter(shipment => status === 'in_transit'
        ? ['picked_up', 'in_transit'].includes(statusOf(shipment))
        : statusOf(shipment) === status).length;
      const caption = shipmentLabel(status);
      return { label, value, figure: value, caption, accessibilityLabel: caption + ', ' + value };
    });
  }, [shipments]);

  const resetShare = useCallback(() => {
    shareAttempt.current++;
    setError('');
    setSharing(false);
    setShared(false);
  }, []);
  const openShipment = useCallback((number: number) => {
    resetShare();
    setBucket(null);
    setSelected(number);
  }, [resetShare]);
  const openBucket = (next: 'moving' | 'delivered') => {
    resetShare();
    setSelected(null);
    setBucket(next);
  };
  const closeSheet = () => {
    resetShare();
    setSelected(null);
    setBucket(null);
  };
  const track = (token: string) => {
    setError('');
    void openWebPage(trackRoute(token)).catch(() => setError('Could not open shipment tracking.'));
  };
  const share = async (shipment: Shipment) => {
    if (sharing) return;
    const attempt = ++shareAttempt.current;
    setError('');
    setShared(false);
    setSharing(true);
    try {
      const url = webPageUrl(trackRoute(shipment.track_token));
      const title = 'Shipment #' + shipment.number;
      const result = await Share.share(Platform.OS === 'ios' ? { title, url } : { title, message: url });
      if (shareAttempt.current === attempt) setShared(result.action === Share.sharedAction);
    } catch {
      if (shareAttempt.current === attempt) setError('Could not share tracking link.');
    } finally {
      if (shareAttempt.current === attempt) setSharing(false);
    }
  };

  const renderShipment = useCallback(({ item }: { item: Shipment }) => {
    const event = latestUpdate(item);
    const latest = event && Number.isFinite(Date.parse(event.at))
      ? shipmentLabel(event.status) + ' · ' + rib.timestamp(event.at)
      : undefined;
    return <Entrance><RefreshRow revision={item}>
      <ShipmentRow number={item.number} status={shipmentLabel(statusOf(item))} latest={latest}
        pieces={item.pieces} pincode={item.drop_pincode} onOpen={openShipment} />
    </RefreshRow></Entrance>;
  }, [rib, openShipment]);

  return (
    <>
      {!shipments.length ? <Entrance><EmptyState text="No shipments yet." /></Entrance> : null}
      {featured ? <Entrance>
        <RefreshRow revision={featured}>
          <Card band>
            <Copy muted>Active parcel</Copy>
            <View style={styles.heroHeader}>
              <HeroFigure value={'#' + featured.number} />
              <Pill text={shipmentLabel(statusOf(featured))} accent={rib.config.bandInk} />
            </View>
            <Checkpoints status={statusOf(featured)} rib={rib} />
            <Copy muted>{featuredEvent && Number.isFinite(Date.parse(featuredEvent.at))
              ? 'Updated ' + rib.timestamp(featuredEvent.at)
              : 'No tracking updates yet.'}</Copy>
            <OnBand.Provider value={false}>
              <Action primary label="Track parcel" onPress={() => openShipment(featured.number)} />
            </OnBand.Provider>
          </Card>
        </RefreshRow>
      </Entrance> : null}
      <Figures items={[
        { label: 'On the way', value: moving.length, caption: recentOnly, icon: Truck, open: () => openBucket('moving') },
        { label: 'Delivered (30d)', value: delivered.length, caption: recentOnly, icon: PackageCheck, open: () => openBucket('delivered') },
      ]} />
      <RequestActions rib={rib} />
      <SoftBarChart key={period} title={period === 'Monthly' ? 'Deliveries per month' : 'Recent shipments by status'}
        bars={period === 'Monthly' ? monthBars : statusBars} selectedIndex={period === 'Monthly' ? 5 : 0}
        period={period} periods={periods} onPeriod={setPeriod} unit={period === 'Monthly' ? 'delivered' : 'parcels'}
        accent={c.dark ? rib.config.tint : rib.config.accent} />
      {shipments.length ? <>
        <Entrance>
          <Copy heading>Shipments</Copy>
          <View style={styles.row}>
            {filters.map(value => <FilterChip key={value} label={value} selected={filter === value} onPress={() => setFilter(value)} />)}
          </View>
        </Entrance>
        {groups.map(({ day, items }) => <Entrance key={day}>
          <DateGroupCard date={day ? rib.date(day) : 'Date unavailable'} total={items.length} totalLabel="Parcels">
            {items.map(item => <View key={item.number}>{renderShipment({ item })}</View>)}
          </DateGroupCard>
        </Entrance>)}
        {!groups.length ? <Entrance><EmptyState text="No shipments match this filter." /></Entrance> : null}
      </> : null}
      {active || bucket ? (
        <DetailSheet close={closeSheet}>
          {active ? (
            <ListPage key={active.number}>
              <ShipmentDetail
                shipment={active}
                rib={rib}
                onTrack={() => track(active.track_token)}
                onShare={() => void share(active)}
                error={error}
                sharing={sharing}
                shared={shared}
              />
            </ListPage>
          ) : (
            <EntranceGroup>
              <FlatList
                style={styles.flex}
                contentContainerStyle={styles.list}
                data={bucket === 'moving' ? moving : delivered}
                keyExtractor={shipmentKey}
                renderItem={renderShipment}
                ListHeaderComponent={<Copy heading>{bucket === 'moving' ? 'On the way' : 'Delivered · 30 days'}</Copy>}
                ListEmptyComponent={<Copy>No matching shipments in recent history.</Copy>}
              />
            </EntranceGroup>
          )}
        </DetailSheet>
      ) : null}
    </>
  );
}
