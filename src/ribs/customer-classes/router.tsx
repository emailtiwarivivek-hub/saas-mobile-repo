import { useMutation } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../../text';
import { showToast } from '../../toast';
import type { GymClass, Home } from '../../lib/portal';
import { message } from '../../lib/api';
import { addToCalendar } from '../../lib/calendar';
import { businessInstant } from '../../lib/reminders';
import { Action, Card, EmptyState, Pressable, Copy, Notice, SectionLink } from '../../ui';
import type { Portal } from '../customer-home/interactor';

import { Entrance, RefreshRow } from '../../motion';
import { inkOn, space, type, useTheme } from '../../theme';

const weekdayFormat = new Intl.DateTimeFormat(undefined, { weekday: 'short', timeZone: 'UTC' });
const dayMs = 86400000;
const classKey = (item: GymClass) => item.class_id + '/' + item.on_date;
export const hasStarted = (item: GymClass, clock: ReturnType<Portal['clock']>) =>
  item.on_date < clock.day || (item.on_date === clock.day && item.starts_at.slice(0, 5) <= clock.time);
export const byClassTime = (a: GymClass, b: GymClass) =>
  (a.on_date + a.starts_at).localeCompare(b.on_date + b.starts_at);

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
  return <Action compact label="Full" disabled onPress={() => {}} />;
}

function BookingButton({ booked, busy, change, loading }: { booked: boolean; busy: boolean; change: () => void; loading: boolean }) {
  return <Action compact primary={!booked} label={booked ? 'Cancel booking' : 'Book class'} disabled={busy} loading={loading} onPress={change} />;
}

function CalendarAction({ rib, item, disabled }: { rib: Portal; item: GymClass; disabled: boolean }) {
  const share = useMutation({
    mutationFn: () => addToCalendar(
      item.name,
      new Date(businessInstant(item.on_date, item.starts_at, rib.profile.timezone)),
      item.minutes,
      item.site,
      [rib.profile.tenant_id, item.class_id, item.on_date].join('/') + '@blade',
    ),
    onSuccess: () => showToast('Calendar file ready'),
  });
  return <View style={styles.leading}>
    <Action compact label="Add to calendar" disabled={disabled} loading={share.isPending} onPress={() => share.mutate()} />
    <Notice text={share.isError ? message(share.error) : ''} />
  </View>;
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
  const bookingsByClass = new Map(bookings.map((booking) => [classKey(booking), booking]));
  const clock = rib.clock();
  const firstDay = Date.parse(clock.day);
  const end = new Date(firstDay + 7 * dayMs).toISOString().slice(0, 10);
  const occurrences = new Map(
    [...bookings, ...(home.classes ?? [])]
      .filter((x) => x.on_date >= clock.day && x.on_date <= end)
      .map((x) => [classKey(x), x]),
  );
  const sorted = [...occurrences.values()].sort(byClassTime);
  async function change(item: GymClass, id?: string) {
    if (lock.current) return;
    if (hasStarted(item, rib.clock())) {
      setError('This class has started.');
      await refresh().catch(() => undefined);
      return;
    }
    lock.current = true;
    setBusy(true);
    setPending(classKey(item));
    setError('');
    try {
      const path = rib.base + '/class-bookings';
      if (id) await rib.deps.api.request(path + '/' + encodeURIComponent(id), 'DELETE');
      else await rib.deps.api.request(path, 'POST', { class_id: item.class_id, on_date: item.on_date });
      showToast(id ? 'Booking cancelled · ' + item.name : 'Booked · ' + item.name);
      await refresh();
    } catch (e) {
      setError(message(e));
    } finally {
      lock.current = false;
      setBusy(false);
      setPending('');
    }
  }
  if (preview) {
    const future = sorted.filter((item) => !hasStarted(item, clock));
    const next = future.find((x) => bookingsByClass.has(classKey(x))) ?? future[0];
    if (!next) return null;
    const booking = bookingsByClass.get(classKey(next));
    const nextSpots = spotsOf(next, !!booking);
    const nextMeta = [next.trainer, next.site].filter(Boolean).join(' · ');
    const soon = future.filter((x) => Date.parse(x.on_date) - firstDay < 3 * dayMs);
    return (
      <>
        <Entrance><Card>
          <View style={styles.header}>
            <View style={styles.body}><Copy heading>{booking ? 'Next booked class' : 'Next class'}</Copy></View>
            {open ? <SectionLink label="See all ›" onPress={open} /> : null}
          </View>
          <RefreshRow revision={JSON.stringify([next, booking?.id])}>
            <View style={styles.details}>
              <Copy heading>{next.name}</Copy>
              <Copy muted>{rib.date(next.on_date)} · {next.starts_at.slice(0, 5)} · {next.minutes} min</Copy>
              {nextMeta ? <Copy muted>{nextMeta}</Copy> : null}
              {nextSpots && !nextSpots.full ? <SpotsText spots={nextSpots} accent={accent} /> : null}
            </View>
          </RefreshRow>
          <View style={styles.leading}>
            {nextSpots?.full ? <FullPill /> : (
              <BookingButton booked={!!booking} busy={busy} loading={pending === classKey(next)} change={() => void change(next, booking?.id)} />
            )}
          </View>
          {booking ? <CalendarAction key={booking.id} rib={rib} item={next} disabled={busy} /> : null}
          <Notice text={error} />
        </Card></Entrance>
        {soon.length > 0 && (
          <Entrance>
            <Copy heading>Next three days</Copy>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.previewStrip}>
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
                    key={classKey(x)}
                    accessibilityRole="button"
                    accessibilityLabel={x.name + ', ' + rib.date(x.on_date) + ' ' + x.starts_at.slice(0, 5)}
                    onPress={open}
                  >
                    {card}
                  </Pressable>
                ) : (
                  <View key={classKey(x)}>{card}</View>
                );
              })}
            </ScrollView>
          </Entrance>
        )}
      </>
    );
  }
  const days = Array.from({ length: 8 }, (_, i) =>
    new Date(firstDay + i * dayMs).toISOString().slice(0, 10),
  );
  const bookedDays = new Set(bookings.map((b) => b.on_date));
  const defaultDay =
    sorted.find((item) => !hasStarted(item, clock))?.on_date ??
    days.find((d) => sorted.some((x) => x.on_date === d)) ??
    clock.day;
  const selectedDay = picked && days.includes(picked) ? picked : defaultDay;
  const dayClasses = sorted.filter((x) => x.on_date === selectedDay);
  return (
    <>
      <Notice text={error} />
      <Entrance>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dayStrip}>
          {days.map((day) => {
            const selected = day === selectedDay;
            const hasBooking = bookedDays.has(day);
            const weekday = weekdayFormat.format(new Date(day));
            const dateNum = Number(day.slice(8));
            const fg = selected ? inkOn(c.primary) : c.ink;
            return (
              <View key={day} style={styles.daySlot}>
                <Pressable
                  accessibilityRole="button"
                  aria-selected={selected}
                  accessibilityState={{ selected }}
                  accessibilityLabel={weekday + ', ' + rib.date(day) + (hasBooking ? ', booked' : '')}
                  onPress={() => setPicked(day)}
                  style={[styles.dayPill, {
                    borderRadius: c.buttonRadius,
                    backgroundColor: selected ? c.primary : c.paper,
                    borderColor: selected ? c.primary : c.line,
                  }]}
                >
                  <Text style={[type.label, { color: selected ? fg : c.muted }]}>{weekday}</Text>
                  <Text style={[type.text, type.mono, { fontWeight: '600', color: fg }]}>{dateNum}</Text>
                </Pressable>
                <View
                  accessible={false}
                  style={[styles.bookingDot, { backgroundColor: hasBooking ? accent : 'transparent' }]}
                />
              </View>
            );
          })}
        </ScrollView>
      </Entrance>
      {dayClasses.length ? (
        <>
          <Entrance key={selectedDay}><Copy heading>{rib.date(selectedDay)}</Copy></Entrance>
          {dayClasses.map((item) => {
            const id = classKey(item);
            const booking = bookingsByClass.get(id);
            const started = hasStarted(item, clock);
            const spots = spotsOf(item, !!booking);
            return (
              <Entrance key={id}>
                <RefreshRow revision={JSON.stringify([item, booking?.id])}>
                  <Card>
                    <View style={styles.details}>
                      <Copy heading>{item.name}</Copy>
                      <Copy muted>
                        {[item.starts_at.slice(0, 5), item.minutes + ' min', item.trainer, item.site].filter(Boolean).join(' · ')}
                      </Copy>
                      {booking ? <Text style={[type.label, { color: c.success }]}>✓ Booked</Text> : null}
                      {spots && (started || !spots.full) ? <SpotsText spots={spots} accent={accent} /> : null}
                    </View>
                    {!started ? (
                      <View style={styles.leading}>
                        {spots?.full ? <FullPill /> : (
                          <BookingButton booked={!!booking} busy={busy} loading={pending === id} change={() => void change(item, booking?.id)} />
                        )}
                      </View>
                    ) : null}
                    {booking && !started ? <CalendarAction rib={rib} item={item} disabled={busy} /> : null}
                  </Card>
                </RefreshRow>
              </Entrance>
            );
          })}
        </>
      ) : (
        <EmptyState text="No classes on this day." />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  body: { flex: 1 },
  details: { gap: space.xs },
  leading: { alignSelf: 'flex-start' },
  dayStrip: { gap: space.sm, paddingVertical: space.xs },
  previewStrip: { gap: space.sm, paddingVertical: space.sm },
  daySlot: { alignItems: 'center', gap: space.xs },
  dayPill: { minWidth: 52, minHeight: 60, paddingHorizontal: space.md, paddingVertical: space.sm,
    alignItems: 'center', justifyContent: 'center', borderWidth: StyleSheet.hairlineWidth, borderCurve: 'continuous' },
  bookingDot: { width: space.sm, height: space.sm, borderRadius: space.xs },
});
