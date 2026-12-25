import { useMutation } from '@tanstack/react-query';
import { useRef, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../../text';
import { showToast } from '../../toast';
import type { GymClass, Home } from '../../lib/portal';
import { message } from '../../lib/api';
import { addToCalendar } from '../../lib/calendar';
import { businessInstant } from '../../lib/reminders';
import { Action, EmptyState, Pressable, Copy, Notice, SectionLink } from '../../ui';
import type { Portal } from '../customer-home/interactor';

import { Entrance, RefreshRow } from '../../motion';
import { space, type, useTheme } from '../../theme';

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

function SpotsText({ spots, onMint = false }: { spots: NonNullable<ReturnType<typeof spotsOf>>; onMint?: boolean }) {
  const c = useTheme();
  // On the booked row's charcoal fill the orange/muted tones wash out, so spots take the
  // ink used for all text on it; low spots still stand out by weight.
  const color = onMint ? c.ctaInk : spots.low ? '#e4572e' : c.muted;
  return <Text style={[type.label, type.mono, { color, fontWeight: spots.low ? (onMint ? '700' : '600') : '500' }]}>{spots.text}</Text>;
}

function BookedPill() {
  const c = useTheme();
  // Only ever shown on the charcoal booked row: a paper pill with ink text reads in both modes
  // (pale amber/dark text in light, deep amber/light text in dark), unlike a translucent charcoal tint.
  return <View style={[styles.pill, { backgroundColor: c.paper }]}>
    <Text style={[type.label, { color: c.ink, fontWeight: '600' }]}>✓ Booked</Text>
  </View>;
}

/** One class as a ledger row: tabular time column, name and trainer, spots or booked status.
 *  A booked class is the active row, so it takes the strong fill (`c.cta`: black, white in dark
 *  mode) with `c.ctaInk` text throughout — a pale tint washed out in
 *  light mode and left near-white dark-mode text unreadable. Upcoming rows stay white paper with a grey hairline.
 *  Footer actions keep their paper fill (see Action), so they read on the charcoal in both modes. */
function ClassLedgerRow({ item, booked, started, dateLabel, footer }: {
  item: GymClass; booked: boolean; started?: boolean; dateLabel?: string; footer?: ReactNode;
}) {
  const c = useTheme();
  const spots = spotsOf(item, booked);
  const meta = [item.trainer, item.site].filter(Boolean).join(' · ');
  const ink = booked ? c.ctaInk : c.ink;
  const muted = booked ? c.ctaInk : c.muted;
  return (
    <View style={[styles.ledger, { backgroundColor: booked ? c.cta : c.paper, borderRadius: c.cardRadius, ...(booked ? null : c.edge) }]}>
      <View style={styles.ledgerMain}>
        <View style={styles.timeCol}>
          <Text style={[type.mono, styles.time, { color: started && !booked ? c.muted : started ? c.ctaInk + 'e6' : ink }]}>{item.starts_at.slice(0, 5)}</Text>
          <Text style={[type.caption, type.mono, { color: muted }]}>{item.minutes} min</Text>
        </View>
        <View style={[styles.rule, { backgroundColor: booked ? c.ctaInk + '80' : c.line }]} />
        <View style={styles.body}>
          {/* Copy has no colour override, so name/meta render as Text in Copy's own styles. */}
          <Text accessibilityRole="header" style={[type.mono, c.heading, { color: ink }]}>{item.name}</Text>
          {dateLabel ? <Text style={[type.label, type.mono, { color: muted }]}>{dateLabel}</Text> : null}
          {meta ? <Text style={[type.mono, { ...type.text, fontSize: c.bodySize, lineHeight: Math.round(c.bodySize * 1.5) }, { color: muted }]}>{meta}</Text> : null}
          {spots && (started || !spots.full) ? <SpotsText spots={spots} onMint={booked} /> : null}
        </View>
        {booked ? <BookedPill /> : null}
      </View>
      {footer ? <View style={[styles.ledgerFooter, { borderTopColor: booked ? c.ctaInk + '33' : c.line }]}>{footer}</View> : null}
    </View>
  );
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
  const c = useTheme();
  // Only rendered for a booked class, i.e. on the grey row: Notice text takes the theme ink
  // (near-white in dark mode), so an error sits on a paper chip to stay readable on charcoal.
  return <View style={styles.leading}>
    <Action compact label="Add to calendar" disabled={disabled} loading={share.isPending} onPress={() => share.mutate()} />
    {share.isError ? (
      <View style={[styles.footerNotice, { backgroundColor: c.paper }]}>
        <Notice text={message(share.error)} />
      </View>
    ) : null}
  </View>;
}

/** Why there is nothing to book: the server only lists classes on days the membership covers. */
function noClassesText(rib: Portal, membership: Home['membership'], lastDay: string) {
  if (!membership || membership.status === 'ended')
    return 'You need a running membership to book classes. The front desk can start or renew it.';
  if (membership.status === 'upcoming')
    return 'Your membership starts on ' + rib.date(membership.starts_on) + '. Classes from that day show here up to a week ahead.';
  const ending = membership.ends_on < lastDay
    ? ' Your membership ends on ' + rib.date(membership.ends_on) + '. Renew at the front desk to book classes after that.' : '';
  return (membership.status === 'frozen'
    ? 'Your membership is paused, so there are no classes to book right now. The front desk can restart it.'
    : 'No classes to book in the next seven days.') + ending;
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
    const soon = future.filter((x) => Date.parse(x.on_date) - firstDay < 3 * dayMs);
    const nextFooter = <>
      {nextSpots?.full ? <FullPill /> : (
        <BookingButton booked={!!booking} busy={busy} loading={pending === classKey(next)} change={() => void change(next, booking?.id)} />
      )}
      {booking ? <CalendarAction key={booking.id} rib={rib} item={next} disabled={busy} /> : null}
    </>;
    return (
      <>
        <Entrance>
          <View style={styles.header}>
            <View style={styles.body}><Copy heading>{booking ? 'Next booked class' : 'Next class'}</Copy></View>
            {open ? <SectionLink label="See all ›" onPress={open} /> : null}
          </View>
          <RefreshRow revision={JSON.stringify([next, booking?.id])}>
            <ClassLedgerRow item={next} booked={!!booking} dateLabel={rib.date(next.on_date)} footer={nextFooter} />
          </RefreshRow>
          <Notice text={error} />
        </Entrance>
        {soon.length > 0 && (
          <Entrance>
            <Copy heading>Next three days</Copy>
            <View style={styles.stack}>
              {soon.map((x) => {
                const row = <ClassLedgerRow item={x} booked={bookingsByClass.has(classKey(x))} dateLabel={rib.date(x.on_date)} />;
                return open ? (
                  <Pressable
                    key={classKey(x)}
                    accessibilityRole="button"
                    accessibilityLabel={x.name + ', ' + rib.date(x.on_date) + ' ' + x.starts_at.slice(0, 5)}
                    onPress={open}
                  >
                    {row}
                  </Pressable>
                ) : (
                  <View key={classKey(x)}>{row}</View>
                );
              })}
            </View>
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
            const fg = selected ? '#111111' : c.ink;
            const isToday = day === clock.day;
            return (
              <View key={day} style={styles.daySlot}>
                <Pressable
                  accessibilityRole="button"
                  aria-selected={selected}
                  accessibilityState={{ selected }}
                  accessibilityLabel={weekday + ', ' + rib.date(day) + (isToday ? ', today' : '') + (hasBooking ? ', booked' : '')}
                  onPress={() => setPicked(day)}
                  style={[styles.dayCell, {
                    backgroundColor: selected ? '#ff6b3d' : hasBooking ? c.chip : c.paper, borderWidth: selected || hasBooking ? 0 : 1,
                    borderColor: selected || isToday ? c.primary : c.line,
                  }]}
                >
                  <Text style={[type.label, { color: selected ? fg : c.muted }]}>{weekday}</Text>
                  <Text style={[type.text, type.mono, { fontWeight: '600', color: fg }]}>{dateNum}</Text>
                </Pressable>
                <View
                  accessible={false}
                  style={[styles.bookingDot, { backgroundColor: hasBooking ? c.success : 'transparent' }]}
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
            const footer = !started ? <>
              {spots?.full ? <FullPill /> : (
                <BookingButton booked={!!booking} busy={busy} loading={pending === id} change={() => void change(item, booking?.id)} />
              )}
              {booking ? <CalendarAction rib={rib} item={item} disabled={busy} /> : null}
            </> : undefined;
            return (
              <Entrance key={id}>
                <RefreshRow revision={JSON.stringify([item, booking?.id])}>
                  <ClassLedgerRow item={item} booked={!!booking} started={started} footer={footer} />
                </RefreshRow>
              </Entrance>
            );
          })}
        </>
      ) : (
        <EmptyState text={sorted.length ? 'No classes on this day.' : noClassesText(rib, home.membership, end)} />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: space.md, marginBottom: space.sm },
  body: { flex: 1, gap: 2 },
  stack: { gap: space.sm, marginTop: space.sm },
  leading: { alignSelf: 'flex-start' },
  pill: { alignSelf: 'flex-start', borderWidth: 0, borderRadius: 999, paddingHorizontal: space.sm, paddingVertical: 2 },
  footerNotice: { marginTop: space.sm, borderRadius: 12, borderCurve: 'continuous', paddingHorizontal: space.md, paddingVertical: space.sm },
  ledger: { borderWidth: 0, borderCurve: 'continuous', overflow: 'hidden' },
  ledgerMain: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, minHeight: 64 },
  ledgerFooter: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.sm,
    borderTopWidth: StyleSheet.hairlineWidth, paddingHorizontal: space.md, paddingVertical: space.sm },
  timeCol: { width: 52, gap: 2 },
  time: { fontSize: 17, lineHeight: 22, fontWeight: '600' },
  rule: { width: 3, alignSelf: 'stretch', borderRadius: 2 },
  dayStrip: { gap: space.sm, paddingVertical: space.xs },
  daySlot: { alignItems: 'center', gap: space.xs },
  dayCell: { minWidth: 52, minHeight: 60, paddingHorizontal: space.md, paddingVertical: space.sm,
    alignItems: 'center', justifyContent: 'center', borderWidth: 0, borderRadius: 12, borderCurve: 'continuous' },
  bookingDot: { width: space.sm, height: space.sm, borderRadius: space.xs },
});
