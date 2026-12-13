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

const weekdayFormat = new Intl.DateTimeFormat(undefined, { weekday: 'short', timeZone: 'UTC' });

function spotsOf(item: GymClass, bookedByMe: boolean) {
  if (typeof item.booked !== 'number') return null;
  const left = Math.max(0, item.capacity - item.booked);
  const full = left === 0 && !bookedByMe;
  return {
    full,
    low: left > 0 && left <= 3,
    text: left === 0 ? 'Full' : left === 1 ? '1 spot left' : left + ' spots left',
  };
}

function SpotsText({ spots, accent }: { spots: NonNullable<ReturnType<typeof spotsOf>>; accent: string }) {
  const c = useTheme();
  return <Text style={[type.label, type.mono, { color: spots.low ? accent : c.muted }]}>{spots.text}</Text>;
}

function FullPill() {
  const c = useTheme();
  return (
    <Pressable
      disabled
      accessibilityRole="button"
      accessibilityLabel="Full"
      accessibilityState={{ disabled: true }}
      style={{
        minHeight: 48,
        minWidth: 72,
        paddingHorizontal: 16,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 24,
        backgroundColor: c.tile,
        ...c.edge,
      }}
    >
      <Text style={[type.label, { color: c.muted }]}>Full</Text>
    </Pressable>
  );
}

function BookingButton({ booked, busy, change, loading = false }: { booked: boolean; busy: boolean; change: () => void; loading?: boolean }) {
  const c = useTheme();
  const progress = useTransition(booked ? 1 : 0, false);
  return <Pressable accessibilityRole="button" accessibilityLabel={booked ? 'Cancel booking' : 'Book class'}
    accessibilityState={{ disabled: busy, busy: loading }} disabled={busy} onPress={change}>
    <Animated.View style={{ minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 24,
      width: progress.interpolate({ inputRange: [0, 1], outputRange: [72, 104] }),
      backgroundColor: progress.interpolate({ inputRange: [0, 1], outputRange: [c.primary, c.tile] }),
      borderWidth: c.dark ? 0 : 1, borderColor: progress.interpolate({ inputRange: [0, 1], outputRange: [c.primary, c.line] }) }}>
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
  refresh,
  preview = false,
  open,
}: {
  rib: Portal;
  home: Home;
  preview?: boolean;
  refresh: () => Promise<unknown>;
  open?: () => void;
}) {
  const c = useTheme();
  const accent = c.dark ? rib.config.tint : rib.config.accent;
  const [busy, setBusy] = useState(false),
    lock = useRef(false),
    [pending, setPending] = useState(''),
    [error, setError] = useState(''),
    [picked, setPicked] = useState<string | null>(null);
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
    const future = sorted.filter((x) => x.on_date > clock.day || x.starts_at.slice(0, 5) > clock.time);
    const next = future.find((x) => bookings.some((b) => key(x) === key(b))) ?? future[0];
    if (!next) return null;
    const booking = bookings.find((b) => key(b) === key(next));
    const nextSpots = spotsOf(next, !!booking);
    const nextMeta = [next.trainer, next.site].filter(Boolean).join(' · ');
    const soon = future.filter((x) => Date.parse(x.on_date) - Date.parse(clock.day) < 3 * 86400000);
    return (
      <>
        <Section
          title={booking ? 'Next booked class' : 'Next class'}
          revisions={[next]}
          rows={[
            <View key={key(next)} style={{ gap: 4 }}>
              <Copy heading>{next.name}</Copy>
              <Copy>
                {rib.date(next.on_date)} · {next.starts_at.slice(0, 5)} · {next.minutes} min
              </Copy>
              {!!nextMeta && <Copy muted>{nextMeta}</Copy>}
              {nextSpots && <SpotsText spots={nextSpots} accent={accent} />}
              {!booking && (
                <View style={{ alignItems: 'flex-start', paddingTop: 4 }}>
                  {nextSpots?.full ? (
                    <FullPill />
                  ) : (
                    <BookingButton busy={busy} loading={pending === key(next)} booked={false} change={() => void change(next)} />
                  )}
                </View>
              )}
              <Notice text={error} />
            </View>,
          ]}
        />
        {!!soon.length && (
          <Entrance>
            <Copy heading>Next three days</Copy>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 8 }}>
              {soon.map((x) => {
                const card = (
                  <Card>
                    <Copy muted>
                      {rib.date(x.on_date)} · {x.starts_at.slice(0, 5)}
                    </Copy>
                    <Copy heading>{x.name}</Copy>
                  </Card>
                );
                return open ? (
                  <Pressable
                    key={key(x)}
                    accessibilityRole="button"
                    accessibilityLabel={x.name + ', ' + rib.date(x.on_date) + ' ' + x.starts_at.slice(0, 5)}
                    onPress={open}
                  >
                    {card}
                  </Pressable>
                ) : (
                  <View key={key(x)}>{card}</View>
                );
              })}
            </ScrollView>
          </Entrance>
        )}
      </>
    );
  }
  const days = Array.from({ length: 8 }, (_, i) =>
    new Date(Date.parse(clock.day) + i * 86400000).toISOString().slice(0, 10),
  );
  const bookedDays = new Set(bookings.map((b) => b.on_date));
  const defaultDay =
    days.find((d) => sorted.some((x) => x.on_date === d && (x.on_date > clock.day || (x.on_date === clock.day && x.starts_at.slice(0, 5) > clock.time)))) ??
    days.find((d) => sorted.some((x) => x.on_date === d)) ??
    clock.day;
  const selectedDay = picked && days.includes(picked) ? picked : defaultDay;
  const dayClasses = sorted.filter((x) => x.on_date === selectedDay);
  return (
    <>
      <Notice text={error} />
      <Entrance>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 4 }}>
          {days.map((day) => {
            const selected = day === selectedDay;
            const hasBooking = bookedDays.has(day);
            const weekday = weekdayFormat.format(new Date(day));
            const dateNum = Number(day.slice(8));
            const fg = selected ? inkOn(c.primary) : c.ink;
            const sub = selected ? inkOn(c.primary) : c.muted;
            return (
              <View key={day} style={{ alignItems: 'center', gap: 4 }}>
                <Pressable
                  accessibilityRole="button"
                  aria-selected={selected}
                  accessibilityState={{ selected }}
                  accessibilityLabel={weekday + ', ' + rib.date(day) + (hasBooking ? ', booked' : '')}
                  onPress={() => setPicked(day)}
                  style={[
                    {
                      minWidth: 52,
                      minHeight: 60,
                      paddingHorizontal: 12,
                      paddingVertical: 10,
                      borderRadius: 999,
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 2,
                      backgroundColor: selected ? c.primary : c.paper,
                    },
                    !selected && { borderWidth: 1, borderColor: c.line },
                  ]}
                >
                  <Text style={[type.label, { color: sub }]}>{weekday}</Text>
                  <Text style={[type.mono, { fontSize: 16, lineHeight: 20, fontWeight: '600', color: fg }]}>{dateNum}</Text>
                </Pressable>
                <View
                  accessible={false}
                  style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: hasBooking ? accent : 'transparent' }}
                />
              </View>
            );
          })}
        </ScrollView>
      </Entrance>
      {dayClasses.length ? (
        <Section
          key={selectedDay}
          title={rib.date(selectedDay)}
          revisions={dayClasses.map((x) => JSON.stringify([x, bookings.find((b) => key(b) === key(x))?.id]))}
          rows={dayClasses.map((item) => {
            const booking = bookings.find((b) => key(b) === key(item));
            const started = selectedDay === clock.day && item.starts_at.slice(0, 5) <= clock.time;
            const spots = spotsOf(item, !!booking);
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
                  {spots && <SpotsText spots={spots} accent={accent} />}
                </View>
                {!started &&
                  (spots?.full ? (
                    <FullPill />
                  ) : (
                    <BookingButton
                      booked={!!booking}
                      busy={busy}
                      loading={pending === key(item)}
                      change={() => void change(item, booking?.id)}
                    />
                  ))}
              </View>
            );
          })}
        />
      ) : (
        <EmptyState text="No classes on this day." />
      )}
    </>
  );
}
