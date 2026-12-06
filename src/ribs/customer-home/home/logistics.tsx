/** Courier: Home. */
import { Entrance, RefreshRow } from '../../../motion';
import { useState } from 'react';
import { Platform, Share, View } from 'react-native';
import { ChevronRight, Share2 } from 'lucide-react-native';
import { Text } from '../../../text';
import type { Home } from '../../../lib/portal';
import { openWebPage, webPageUrl } from '../../../lib/web';
import { Action, Card, Copy, DetailSheet, Dot, EmptyState, ListPage, Notice, Pill, Pressable } from '../../../ui';
import { inkOn, size, space, type, useTheme } from '../../../theme';
import { Figures, Section } from '../view';
import { shipmentLabel, type Portal } from '../interactor';
import { dayDiff } from './shared';

type Shipment = NonNullable<Home['shipments']>[number];
const trackRoute = (token: string) => 't/' + encodeURIComponent(token);

function eventsOf(shipment: Shipment) {
  if (shipment.events?.length) {
    return [...shipment.events].reverse().sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  }
  return shipment.latest_event ? [shipment.latest_event] : [];
}

function Checkpoints({ status, rib }: { status: string; rib: Portal }) {
  const c = useTheme();
  const steps = ['Booked', 'Picked up', 'In transit', 'Out for delivery', 'Delivered'];
  const current = steps.indexOf(shipmentLabel(status.replace(/-/g, '_')));
  if (current < 0) return <Copy muted>{shipmentLabel(status)}</Copy>;
  return <View style={{ flexDirection: 'row', gap: 4, marginVertical: 8 }}>
    {steps.map((step, i) => <View key={step} style={{ flex: 1, gap: 4 }}>
      <View style={{ height: 4, borderRadius: 2, backgroundColor: i <= current ? (c.onBand ? c.ink : c.dark ? rib.config.tint : rib.config.accent) : c.line }} />
      <Text style={{ fontSize: 12, color: i === current ? c.ink : c.muted, fontWeight: i === current ? '600' : '400' }}>{step}</Text>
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
        <Copy muted>{rib.timestamp(event.at)}</Copy>
      </View>
    </View>
  ))}</>;
}

function ShipmentDetail({ shipment, rib, onTrack, onShare, error }: {
  shipment: Shipment;
  rib: Portal;
  onTrack: () => void;
  onShare: () => void;
  error: string;
}) {
  const c = useTheme();
  const accent = c.dark ? rib.config.tint : rib.config.accent;
  const primaryInk = inkOn(c.primary);
  const events = eventsOf(shipment);
  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
        <Copy heading>Shipment #{shipment.number}</Copy>
        <Pill text={shipmentLabel(shipment.status)} accent={accent} />
      </View>
      <Checkpoints status={shipment.status} rib={rib} />
      <Card>
        {events.length ? <Timeline events={events} rib={rib} /> : <Copy muted>No tracking updates yet.</Copy>}
      </Card>
      <Notice text={error} />
      <View style={{ gap: space.sm, marginTop: space.xs }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Share tracking link"
          onPress={onShare}
          style={({ pressed }) => ({
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: size.control,
            paddingHorizontal: space.lg,
            borderRadius: Math.min(c.buttonRadius, 24),
            backgroundColor: c.primary,
            opacity: pressed ? 0.85 : 1,
          })}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <Share2 size={16} color={primaryInk} />
            <Text style={[type.label, { color: primaryInk }]}>Share tracking link</Text>
          </View>
        </Pressable>
        <Action label="Open full tracking" onPress={onTrack} />
      </View>
    </>
  );
}

export function ShipmentsHome({ rib, home }: { rib: Portal; home: Home }) {
  const c = useTheme();
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<number | null>(null);
  const [bucket, setBucket] = useState<'moving' | 'delivered' | null>(null);
  const shipments = home.shipments ?? [];
  const lastMove = (s: Shipment) => Date.parse(s.latest_event?.at ?? '') || 0;
  const moving = shipments.filter(s => ['picked_up', 'in_transit', 'out_for_delivery'].includes(s.status));
  // The parcel that moved most recently leads, so the one arriving today is on top.
  const featured = [...shipments].filter(s => !['delivered', 'returned', 'cancelled', 'failed'].includes(s.status))
    .sort((a, b) => lastMove(b) - lastMove(a))[0];
  const delivered = shipments.filter(s => s.status === 'delivered' && s.latest_event?.status === 'delivered' &&
    dayDiff(rib.clock().day, rib.clock(Date.parse(s.latest_event.at)).day) < 30);
  const active = selected !== null ? shipments.find(s => s.number === selected) : undefined;
  const movingLabel = shipments.length === 20 ? 'On the way · recent 20' : 'On the way';
  const deliveredLabel = shipments.length === 20 ? 'Delivered · 30 days (recent 20)' : 'Delivered · 30 days';

  const openShipment = (shipment: Shipment) => {
    setError('');
    setBucket(null);
    setSelected(shipment.number);
  };
  const openBucket = (next: 'moving' | 'delivered') => {
    setError('');
    setSelected(null);
    setBucket(next);
  };
  const closeSheet = () => {
    setError('');
    setSelected(null);
    setBucket(null);
  };
  const track = (token: string) => {
    setError('');
    void openWebPage(trackRoute(token)).catch(() => setError('Could not open shipment tracking.'));
  };
  const share = (shipment: Shipment) => {
    setError('');
    const url = webPageUrl(trackRoute(shipment.track_token));
    const title = 'Shipment #' + shipment.number;
    void Share.share(Platform.OS === 'ios' ? { title, url } : { title, message: url })
      .catch(() => setError('Could not share tracking link.'));
  };
  const shipmentRow = (s: Shipment) => (
    <Pressable
      key={s.number}
      accessibilityRole="button"
      accessibilityLabel={'View shipment ' + s.number + ', ' + shipmentLabel(s.status)}
      onPress={() => openShipment(s)}
      style={{ minHeight: 44, justifyContent: 'center' }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <View style={{ flex: 1 }}>
          <Copy heading>#{s.number} · {shipmentLabel(s.status)}</Copy>
          {s.latest_event && <Copy muted>{shipmentLabel(s.latest_event.status)} · {rib.timestamp(s.latest_event.at)}</Copy>}
        </View>
        <ChevronRight size={18} color={c.muted} />
      </View>
    </Pressable>
  );
  const summary = (rows: Shipment[]) => rows.length ? (
    <Card>
      {rows.map((s, i) => (
        <View key={s.number} style={i > 0 ? { borderTopWidth: 1, borderTopColor: c.line, paddingTop: 8 } : undefined}>
          {shipmentRow(s)}
        </View>
      ))}
    </Card>
  ) : <Copy>No matching shipments in recent history.</Copy>;

  return (
    <>
      {!home.shipments?.length && <EmptyState text="No shipments yet." />}
      {featured && (
        <Entrance key={featured.track_token}><RefreshRow revision={featured}><Pressable
          accessibilityRole="button"
          accessibilityLabel={'View shipment ' + featured.number + ', ' + shipmentLabel(featured.status)}
          onPress={() => openShipment(featured)}
        >
          <Card band>
            <View
              style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}
            >
              <Copy heading>#{featured.number}</Copy>
              <Pill text={shipmentLabel(featured.status)} accent={rib.config.bandInk} />
            </View>
            <Checkpoints status={featured.status} rib={rib} />
            <Timeline events={eventsOf(featured).slice(0, 3)} rib={rib} />
            <Copy muted>View details</Copy>
          </Card>
        </Pressable></RefreshRow></Entrance>
      )}
      {!!shipments.length && <Figures items={[
        { label: movingLabel, value: moving.length, open: () => openBucket('moving') },
        { label: deliveredLabel, value: delivered.length, open: () => openBucket('delivered') },
      ]} />}
      <Section title={featured ? 'Other shipments' : 'Recent shipments'} revisions={shipments.filter(s => s !== featured)}
        rows={shipments.filter(s => s !== featured).map(shipmentRow)} />
      {(active || bucket) && (
        <DetailSheet close={closeSheet}>
          <ListPage key={active ? 'shipment-' + active.number : 'bucket-' + bucket}>
            {active ? (
              <ShipmentDetail
                shipment={active}
                rib={rib}
                onTrack={() => track(active.track_token)}
                onShare={() => share(active)}
                error={error}
              />
            ) : (
              <>
                <Copy heading>{bucket === 'moving' ? movingLabel : deliveredLabel}</Copy>
                {summary(bucket === 'moving' ? moving : delivered)}
              </>
            )}
          </ListPage>
        </DetailSheet>
      )}
    </>
  );
}
