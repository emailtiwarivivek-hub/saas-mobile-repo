import { useRef, useState } from 'react';
import { ActivityIndicator, Animated, StyleSheet, ScrollView, View } from 'react-native';
import { Text, AnimatedText } from '../../text';
import { Check } from 'lucide-react-native';
import { showToast } from '../../toast';
import type { GymClass, Home } from '../../lib/portal';
import { message } from '../../lib/api';
import { Card, EmptyState, Pressable, Copy, Notice } from '../../ui';
import type { Portal } from '../customer-home/interactor';
import { Section } from '../customer-home/view';

import { Entrance, useTransition } from '../../motion';
import { inkOn, type, useTheme } from '../../theme';

function BookingButton({ booked, busy, change, loading = false }: { booked: boolean; busy: boolean; change: () => void; loading?: boolean }) {
  const c = useTheme();
  const progress = useTransition(booked ? 1 : 0, false);
  return <Pressable accessibilityRole="button" accessibilityLabel={booked ? 'Cancel booking' : 'Book class'}
    accessibilityState={{ disabled: busy, busy: loading }} disabled={busy} onPress={change}>
    <Animated.View style={{ minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 24,
      width: progress.interpolate({ inputRange: [0, 1], outputRange: [72, 104] }),
      backgroundColor: progress.interpolate({ inputRange: [0, 1], outputRange: [c.primary, c.tile] }) }}>
      {loading ? <ActivityIndicator size="small" color={booked ? c.ink : inkOn(c.primary)} style={{ position: 'absolute' }} /> : null}
      <AnimatedText aria-hidden style={[type.label, { color: inkOn(c.primary), opacity: loading ? 0 : Animated.subtract(1, progress) }]}>Book</AnimatedText>
      <Animated.View aria-hidden style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', opacity: loading ? 0 : progress }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Check size={14} color={c.success} strokeWidth={3} /><Text style={[type.label, { color: c.ink }]}>Booked</Text></View>
        <Text style={{ fontSize: 12, color: c.muted }}>Cancel</Text>
      </Animated.View>
    </Animated.View>
  </Pressable>;
}

export function CustomerClassesRouter({
  rib,
  home,
  refresh, preview = false,
}: {
  rib: Portal;
  home: Home;
  preview?: boolean;
  refresh: () => Promise<unknown>;
}) {
  const [busy, setBusy] = useState(false),
    lock = useRef(false),
    [pending, setPending] = useState(''),
    [error, setError] = useState('');
  const bookings = home.class_bookings ?? [];
  const clock = rib.clock();
  const end = new Date(Date.parse(clock.day) + 7 * 86400000).toISOString().slice(0, 10);
  const key = (item: GymClass) => item.class_id + '/' + item.on_date;
  const occurrences = new Map(
    [...bookings, ...(home.classes ?? [])]
      .filter((x) => x.on_date >= clock.day && x.on_date <= end)
      .map((x) => [key(x), x]),
  );
  const sorted = [...occurrences.values()].sort((a, b) =>
    (a.on_date + a.starts_at).localeCompare(b.on_date + b.starts_at),
  );
  async function change(item: GymClass, id?: string) {
    if (lock.current) return;
    const now = rib.clock();
    if (item.on_date < now.day || (item.on_date === now.day && item.starts_at.slice(0, 5) <= now.time)) {
      setError('This class has started.');
      await refresh();
      return;
    }
    lock.current = true;
    setBusy(true);
    setPending(key(item));
    setError('');
    try {
      const path = rib.base + '/class-bookings';
      if (id) await rib.deps.api.request(path + '/' + encodeURIComponent(id), 'DELETE');
      else await rib.deps.api.request(path, 'POST', { class_id: item.class_id, on_date: item.on_date });
      await refresh();
      showToast(id ? 'Booking cancelled · ' + item.name : 'Booked · ' + item.name);
    } catch (e) {
      setError(message(e));
    } finally {
      lock.current = false;
      setBusy(false);
      setPending('');
    }
  }
  if (preview) {
    const future = sorted.filter(x => x.on_date > clock.day || x.starts_at.slice(0, 5) > clock.time);
    const next = future.find(x => bookings.some(b => key(x) === key(b))) ?? future[0];
    if (!next) return null;
    const booking = bookings.find(b => key(b) === key(next));
    const soon = future.filter(x => Date.parse(x.on_date) - Date.parse(clock.day) < 3 * 86400000);
    return <><Section title={booking ? 'Next booked class' : 'Next class'} revisions={[next]} rows={[
      <View key={key(next)} style={{gap: 4}}>
        <Copy heading>{next.name}</Copy><Copy>{rib.date(next.on_date)} · {next.starts_at.slice(0,5)} · {next.minutes} min</Copy>
        <Copy muted>{[next.trainer, next.site, next.capacity + ' places'].filter(Boolean).join(' · ')}</Copy>
        {!booking && <BookingButton busy={busy} loading={pending === key(next)} booked={false} change={() => void change(next)} />}
        <Notice text={error} />
      </View>
    ]} />
    {!!soon.length && <Entrance><Copy heading>Next three days</Copy><ScrollView horizontal contentContainerStyle={{gap: 8, paddingVertical: 8}}>
      {soon.map(x => <Card key={key(x)}><Copy muted>{rib.date(x.on_date)} · {x.starts_at.slice(0,5)}</Copy><Copy heading>{x.name}</Copy></Card>)}
    </ScrollView></Entrance>}</>;
  }
  return (
    <>
      <Notice text={error} />
      {!sorted.length && <EmptyState text="No classes this week." />}
      {[...new Set(sorted.map((x) => x.on_date))].map((day) => (
        <Section
          key={day}
          title={rib.date(day)}
          revisions={sorted.filter(x => x.on_date === day).map(x => JSON.stringify([x, bookings.find(b => key(b) === key(x))?.id]))}
          rows={sorted
            .filter((x) => x.on_date === day)
            .map((item) => {
              const booking = bookings.find((b) => key(b) === key(item));
              const started = day === clock.day && item.starts_at.slice(0, 5) <= clock.time;
              return (
                <View key={key(item)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <View style={{ flex: 1, gap: 4 }}>
                    <Copy heading>
                      {item.starts_at.slice(0, 5)} · {item.name}
                    </Copy>
                    <Copy muted>
                      {[item.trainer, item.site, item.minutes + ' min', booking ? 'Booked' : null]
                        .filter(Boolean)
                        .join(' · ')}
                    </Copy>
                  </View>
                  {!started && (
                    <BookingButton booked={!!booking} busy={busy} loading={pending === key(item)}
                      change={() => void change(item, booking?.id)}
                    />
                  )}
                </View>
              );
            })}
        />
      ))}
    </>
  );
}
