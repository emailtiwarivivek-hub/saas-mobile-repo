/** Courier: Home. */
import { Entrance, RefreshRow } from '../../../motion';
import { useState } from 'react';
import { View } from 'react-native';
import { Text } from '../../../text';
import type { Home } from '../../../lib/portal';
import { openWebPage } from '../../../lib/web';
import { Action, EmptyState, Pressable, Card, Copy, Dot, Notice, Pill } from '../../../ui';
import { useTheme } from '../../../theme';
import { Figures, Scene, Section } from '../view';
import { shipmentLabel, type Portal } from '../interactor';
import { dayDiff } from './shared';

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
  return <>{events.map((event, index) => (
    <View key={event.at + '/' + index} style={{ flexDirection: 'row', gap: 12 }}>
      <View style={{ alignItems: 'center', paddingTop: 8 }}>
        <Dot color={c.ink} />
        {index < events.length - 1 && <View style={{ flex: 1, width: 2, backgroundColor: c.line, marginBottom: -16 }} />}
      </View>
      <View style={{ flex: 1 }}>
        <Copy>{shipmentLabel(event.status)}</Copy>
        <Copy muted>{rib.timestamp(event.at)}</Copy>
      </View>
    </View>
  ))}</>;
}
export function ShipmentsHome({ rib, home }: { rib: Portal; home: Home }) {
  const [error, setError] = useState('');
  const shipments = home.shipments ?? [];
  const lastMove = (s: typeof shipments[number]) => Date.parse(s.latest_event?.at ?? '') || 0;
  const moving = shipments.filter(s => ['picked_up', 'in_transit', 'out_for_delivery'].includes(s.status));
  // The parcel that moved most recently leads, so the one arriving today is on top.
  const featured = [...shipments].filter(s => !['delivered','returned','cancelled','failed'].includes(s.status))
    .sort((a, b) => lastMove(b) - lastMove(a))[0];
  const delivered = shipments.filter(s => s.status === 'delivered' && s.latest_event?.status === 'delivered' &&
    dayDiff(rib.clock().day, rib.clock(Date.parse(s.latest_event.at)).day) < 30);
  const track = (token: string) => void openWebPage('t/' + encodeURIComponent(token)).catch(() => setError('Could not open shipment tracking.'));
  const summary = (rows: typeof shipments) => rows.length ? rows.map(s => <Action key={s.number}
    label={'Track #' + s.number} onPress={() => track(s.track_token)} />) : <Copy>No matching shipments in recent history.</Copy>;
  return (
    <>
      <Notice text={error} />
      {!home.shipments?.length && <EmptyState text="No shipments yet." />}
      {featured && (
        <Entrance key={featured.track_token}><RefreshRow revision={featured}><Pressable
          accessibilityRole="link"
          accessibilityLabel={'Track shipment ' + featured.number + ', ' + shipmentLabel(featured.status)}
          onPress={() => track(featured.track_token)}
        >
          <Scene config={rib.config} />
          <Card band style={{ marginTop: -28, marginHorizontal: 12 }}>
            <View
              style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}
            >
              <Copy heading>#{featured.number}</Copy>
              <Pill text={shipmentLabel(featured.status)} accent={rib.config.bandInk} />
            </View>
            <Checkpoints status={featured.status} rib={rib} />
            <Timeline events={featured.events?.length
              ? [...featured.events].sort((a, b) => Date.parse(a.at) - Date.parse(b.at))
              : featured.latest_event ? [featured.latest_event] : []} rib={rib} />
            <Copy muted>Track shipment ↗</Copy>
          </Card>
        </Pressable></RefreshRow></Entrance>
      )}
      {!!shipments.length && <Figures items={[
        { label: shipments.length === 20 ? 'On the way · recent 20' : 'On the way', value: moving.length, detail: summary(moving) },
        { label: shipments.length === 20 ? 'Delivered · 30 days (recent 20)' : 'Delivered · 30 days', value: delivered.length, detail: summary(delivered) },
      ]} />}
      <Section title={featured ? 'Other shipments' : 'Recent shipments'} revisions={shipments.filter(s => s !== featured)}
        rows={shipments.filter(s => s !== featured).map(s => <Pressable key={s.number} accessibilityRole="link"
          onPress={() => track(s.track_token)} style={{minHeight: 44, justifyContent: 'center'}}>
          <Copy heading>#{s.number} · {shipmentLabel(s.status)}</Copy>
          {s.latest_event && <Copy muted>{shipmentLabel(s.latest_event.status)} · {rib.timestamp(s.latest_event.at)}</Copy>}
        </Pressable>)} />
    </>
  );
}
