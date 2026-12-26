/** Gym: Home. */
import { useDeferredValue, useRef, useState } from 'react';
import { Activity, Check } from '../../../icons';
import { StyleSheet, View } from 'react-native';
import { CountUp, Entrance, RefreshRow } from '../../../motion';
import type { Due, Home } from '../../../lib/portal';
import { buildReceiptHtml, sharedLabel, shareLabel, shareReceipt } from '../../../lib/receipt';
import { Action, Card, Copy, DateGroupCard, EmptyState, LedgerRow, Notice } from '../../../ui';
import { hiddenFigure, space, type, useBalanceHidden, useTheme } from '../../../theme';
import { Text } from '../../../text';
import { SolidCalendar, SolidDumbbell, SolidWallet } from '../../../solid-icons';
import { RequestActions } from '../../customer-notifications/router';
import { Figures, Section } from '../view';
import { byClassTime, CustomerClassesRouter, hasStarted } from '../../customer-classes/router';
import { MyWorkouts } from '../../customer-fitness/router';
import type { Portal } from '../interactor';
import { dayDiff, bounded, dueText, groupByDay, shortDay, total } from './shared';
import { SoftBarChart } from './chart';
import { BusinessArt } from './art';
import { PayDue, payable } from './pay';
import { Deck, DeckPill, type DeckCard } from './deck';

// Eight labels share the width, so day and month as numbers.
const weekLabel = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'numeric', timeZone: 'UTC' });
const weekLabels = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const activityPeriods = ['8 Weeks', 'This week'] as const;
const dayMs = 86400000;
const checkInLimit = 20;
const visitLabel = (count: number) => count + (count === 1 ? ' visit' : ' visits');

function GymDueRow({ rib, due, today, online }: { rib: Portal; due: Due; today: string; online?: boolean }) {
  const c = useTheme();
  const hidden = useBalanceHidden();
  const busyRef = useRef(false);
  const [busy, setBusy] = useState(false);
  const [shared, setShared] = useState(false);
  const [error, setError] = useState('');
  const overdue = due.amount > 0 && due.due_on < today;

  async function onShare() {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setShared(false);
    setError('');
    try {
      const html = buildReceiptHtml({
        business: rib.profile.business,
        title: 'Due statement',
        number: due.number,
        date: 'Due ' + rib.date(due.due_on),
        lines: [{ label: due.title, amount: rib.money(due.amount) }],
        total: rib.money(due.amount),
        footer: [rib.profile.name, overdue ? 'Overdue' : undefined].filter(Boolean).join(' · ') || undefined,
      });
      await shareReceipt(html, `due-${due.number}.pdf`);
      setShared(true);
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : 'Could not share due statement.');
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  return (
    <View>
      <LedgerRow
        title={due.title}
        meta={`#${due.number} · ${dueText(rib, due.due_on)}`}
        amount={hidden ? hiddenFigure : rib.money(due.amount)}
        chip={overdue ? (
          <View style={[styles.pill, { backgroundColor: c.danger + '1a', borderColor: c.danger + '40' }]}>
            <Text style={[type.label, { color: c.danger, fontWeight: '600' }]}>Overdue</Text>
          </View>
        ) : undefined}
        footer={<>
          {online && payable(due) ? <PayDue rib={rib} due={due} /> : null}
          <Action compact label={shareLabel} loading={busy} onPress={() => void onShare()} />
          {shared ? <Text accessibilityLiveRegion="polite" style={[type.label, { color: c.success }]}>✓ {sharedLabel}</Text> : null}
        </>}
      />
      <Notice text={error} />
    </View>
  );
}

/** Monday-first cells for the current week, from real check-in counts only. */
function thisWeek(rib: Portal, today: string, days: ReadonlyMap<string, number>) {
  const monday = Date.parse(today) - ((new Date(today).getUTCDay() + 6) % 7) * dayMs;
  const cells = Array.from({ length: 7 }, (_, i) => {
    const day = new Date(monday + i * dayMs).toISOString().slice(0, 10);
    return {
      day, label: weekLabels[i], dateNum: Number(day.slice(8)), date: rib.date(day),
      count: day > today ? 0 : days.get(day) ?? 0, future: day > today, isToday: day === today,
    };
  });
  return { monday, weekStart: new Date(monday).toISOString().slice(0, 10), cells };
}

/** The gym signature: this week's visits as a Mon–Sun strip. Today is Blade blue; visited days are marked. */
function WeekStrip({ rib, weeks, days, today, checkInCount, hasCheckIns }: {
  rib: Portal;
  weeks: Home['visits_by_week'];
  days: ReadonlyMap<string, number>;
  today: string;
  checkInCount: number;
  hasCheckIns: boolean;
}) {
  const c = useTheme();
  const { weekStart, cells } = thisWeek(rib, today, days);
  const weekTotal = weeks?.find((week) => week.week === weekStart)?.visits;
  const shown = cells.reduce((sum, cell) => sum + cell.count, 0);
  // The check-in list stops at the latest 20, so the week's total comes from the weekly figures when they exist.
  const limited = weekTotal === undefined ? checkInCount >= checkInLimit : weekTotal > shown;
  const totalLabel = weekTotal !== undefined ? String(weekTotal) : bounded(shown, checkInLimit);
  const caption = !hasCheckIns
    ? 'Visit days are not available; the total is from your weekly visits.'
    : limited ? 'Visit days from your recent check-ins.' : 'Days you checked in this week.';
  return (
    <Entrance><Card>
      <View style={styles.stripHead}>
        <Copy heading>This week</Copy>
        <Text accessibilityLabel={totalLabel + ' visits this week'} style={[type.label, type.mono, { color: c.ink, fontWeight: '600' }]}>
          {totalLabel} {weekTotal === 1 || (weekTotal === undefined && shown === 1) ? 'visit' : 'visits'}
        </Text>
      </View>
      <View style={styles.strip}>
        {cells.map((cell) => {
          const visited = cell.count > 0;
          const fg = cell.isToday ? c.ctaInk : cell.future ? c.subtle : c.ink;
          const label = [cell.date, cell.isToday ? 'today' : cell.future ? 'upcoming' : undefined,
            visited ? visitLabel(cell.count) : cell.future ? undefined : 'no visit'].filter(Boolean).join(', ');
          return (
            <View key={cell.day} accessible accessibilityLabel={label}
              style={[styles.cell, {
                backgroundColor: cell.isToday ? '#ff6b3d' : visited ? c.chip : c.paper, borderWidth: cell.isToday || visited ? 0 : 1,
                borderColor: cell.isToday ? c.primary : visited ? c.chipInk : c.line,
              }]}>
              <Text style={[type.caption, { color: cell.isToday ? fg : c.muted, fontWeight: '600' }]}>{cell.label}</Text>
              <Text style={[type.text, type.mono, { color: fg, fontWeight: '600' }]}>{cell.dateNum}</Text>
              <Text style={[type.caption, type.mono, { color: cell.isToday ? fg : c.chipInk, fontWeight: '600', minHeight: 16 }]}>
                {visited ? cell.count : ''}
              </Text>
            </View>
          );
        })}
      </View>
      <Copy muted>{caption}</Copy>
    </Card></Entrance>
  );
}

function GymActivity({ rib, weeks, days, today, checkInCount }: {
  rib: Portal;
  weeks: Home['visits_by_week'];
  days: ReadonlyMap<string, number>;
  today: string;
  checkInCount: number;
}) {
  const [period, setPeriod] = useState<string>(activityPeriods[0]);
  const { monday, weekStart, cells } = thisWeek(rib, today, days);
  const weekTotal = weeks?.find((week) => week.week === weekStart)?.visits;
  const daily = cells.map((cell) => ({
    key: cell.day, label: cell.label, tagLabel: cell.date, value: cell.count,
    figure: cell.future ? 'Upcoming' : visitLabel(cell.count), caption: cell.date,
  }));
  const limited = weekTotal === undefined ? checkInCount >= checkInLimit : weekTotal > daily.reduce((sum, bar) => sum + bar.value, 0);
  const dailyBars = limited ? daily.map((bar) => ({ ...bar, caption: bar.caption + ' · Recent check-ins only' })) : daily;
  const weekly = weeks?.slice(-8).map(({ week, visits }) => ({
    key: week, label: weekLabel.format(new Date(week)), tagLabel: shortDay.format(new Date(week)), value: visits, figure: visitLabel(visits), caption: 'Week of ' + rib.date(week),
  })) ?? [];
  const active = weekly.length ? period : activityPeriods[1];
  const selectedDay = Math.round((Date.parse(today) - monday) / dayMs);
  return (
    <SoftBarChart
      key={active}
      title="Gym activity"
      bars={active === activityPeriods[0] ? weekly : dailyBars}
      selectedIndex={active === activityPeriods[1] ? selectedDay : undefined}
      period={active}
      periods={activityPeriods}
      onPeriod={weekly.length ? setPeriod : undefined}
    />
  );
}

export function GymHome({ rib, home, classes, refresh }: {
  rib: Portal; home: Home; refresh: () => Promise<unknown>; classes: () => void;
}) {
  const c = useTheme();
  const hidden = useBalanceHidden();
  const clock = rib.clock();
  const today = clock.day;
  const cards: DeckCard[] = (home.class_bookings ?? [])
    .filter(item => !hasStarted(item, clock))
    .sort(byClassTime)
    .slice(0, 4)
    .map(item => ({
      id: 'class/' + item.id,
      title: item.name,
      icon: SolidCalendar,
      pill: <DeckPill label="Booked" />,
      status: 'Booked',
      stops: [
        { caption: rib.date(item.on_date), place: item.starts_at.slice(0, 5) },
        { caption: item.trainer ? 'With ' + item.trainer : undefined, place: item.site ?? undefined },
      ],
      open: classes,
      revision: item,
    }));
  const nextBooking = (home.class_bookings ?? []).filter(item => !hasStarted(item, clock)).sort(byClassTime)[0];
  const membership = home.membership;
  if (membership) {
    const days = dayDiff(membership.ends_on, today);
    const status = membership.status.charAt(0).toUpperCase() + membership.status.slice(1);
    cards.unshift({
      id: 'membership/' + membership.starts_on,
      title: membership.plan_name,
      icon: SolidDumbbell,
      pill: <DeckPill label={status} />,
      status,
      stops: [
        { caption: membership.starts_on > today ? 'Starts' : 'Started', place: rib.date(membership.starts_on) },
        { caption: membership.starts_on > today ? 'Ends' : membership.ends_on < today ? 'Ended' :
          membership.ends_on === today ? 'Last day' : days + (days === 1 ? ' day left' : ' days left'),
          place: rib.date(membership.ends_on) },
      ],
      revision: membership,
    });
  }
  const dues = home.dues ?? [];
  const owing = total(dues);
  const checkIns = groupByDay(home.checkins ?? [], (visit) => visit.at, rib)
    .sort((a, b) => b.day.localeCompare(a.day));
  const visitCounts = new Map(checkIns.map(({ day, items }) => [day, items.length]));
  // The check-in list stops at the latest 20, so the count comes from the weekly totals: this week and the three before.
  const fourWeeks = home.visits_by_week?.slice(-4);
  const visits = checkIns.filter(({ day }) => day <= today && (!fourWeeks?.length || day >= fourWeeks[0].week)).flatMap(({ items }) => items);
  const visitCount = fourWeeks?.length ? fourWeeks.reduce((sum, week) => sum + week.visits, 0) : visits.length;
  const visitsLabel = (count: number) => String(fourWeeks?.length ? count : bounded(count, checkInLimit));
  // Up to 20 check-ins far below the screen: drawn right after the rest of Home.
  const showCheckIns = useDeferredValue(true, false);
  const hasActivity = home.checkins !== undefined || !!home.visits_by_week?.length;
  return (
    <>
      <RequestActions rib={rib} first={[{ label: 'Book a class', icon: SolidCalendar, onPress: classes,
        detail: nextBooking ? 'Next: ' + nextBooking.name + ' · ' + rib.date(nextBooking.on_date) + ' ' + nextBooking.starts_at.slice(0, 5)
          : membership ? membership.plan_name : undefined }]} />
      <Entrance>
        <Text accessibilityRole="header" style={[c.heading, { color: c.ink, marginBottom: space.sm }]}>My membership</Text>
        {cards.length ? <Deck layout={rib.config.layout} noun="card" cards={cards} /> :
          <Card style={styles.row}>
            <BusinessArt layout={rib.config.layout} width={96} />
            <View style={styles.body}>
              <Copy heading>No membership</Copy>
              <Copy muted>No upcoming bookings.</Copy>
            </View>
          </Card>}
      </Entrance>
      {hasActivity ? (
        <WeekStrip rib={rib} weeks={home.visits_by_week} days={visitCounts} today={today}
          checkInCount={home.checkins?.length ?? 0} hasCheckIns={home.checkins !== undefined} />
      ) : null}
      <Figures items={[
        { label: 'Visits', caption: fourWeeks?.length ? 'Last 4 weeks' : 'Latest check-ins', icon: SolidDumbbell,
          value: <CountUp amount={visitCount} format={(count) => visitsLabel(Math.round(count))} />, a11yValue: visitsLabel(visitCount),
          detail: visits.length ? <>
            {visitCount > visits.length ? <Copy muted>Your latest {visits.length} check-ins</Copy> : null}
            {visits.map((v) => <Copy key={v.id}>{[rib.timestamp(v.at), v.site].filter(Boolean).join(' · ')}</Copy>)}
          </> : undefined },
        { label: 'Dues', value: hidden ? hiddenFigure : <CountUp amount={owing} format={rib.shortMoney} />, a11yValue: hidden ? hiddenFigure : rib.money(owing),
          caption: owing === 0 ? 'All clear' : home.online_payment_available ? 'Pay online or at the desk' : 'Pay at front desk',
          icon: owing === 0 ? <Check size={16} color={c.success} /> : SolidWallet,
          detail: dues.length ? <Section title="Outstanding" rows={dues.map((due) => <GymDueRow key={due.number} rib={rib} due={due} today={today} online={home.online_payment_available} />)} /> : undefined },
      ]} />
      {hasActivity ? <GymActivity rib={rib} weeks={home.visits_by_week} days={visitCounts} today={today} checkInCount={home.checkins?.length ?? 0} /> : null}
      <MyWorkouts rib={rib} home={home} />
      <CustomerClassesRouter rib={rib} home={home} refresh={refresh} preview open={classes} />
      <Section
        title={<>Dues · {hidden ? hiddenFigure : <CountUp amount={owing} format={rib.money} />}</>}
        revisions={dues}
        rows={dues.map((due) => <GymDueRow key={due.number} rib={rib} due={due} today={today} online={home.online_payment_available} />)}
      />
      {showCheckIns && checkIns.length ? (
        <Entrance>
          <View style={styles.stack}>
            <Copy heading>Recent check-ins</Copy>
            {checkIns.map(({ day, items }) => (
              <Entrance key={day}>
                <DateGroupCard date={rib.date(day)} total={items.length} totalLabel="Visits">
                  {items.map((visit) => (
                    <Entrance key={visit.id}>
                      <RefreshRow revision={visit}>
                        <LedgerRow icon={Activity} iconBg={c.chip} iconColor={c.chipInk} title={visit.site || 'Gym check-in'} meta={rib.clock(Date.parse(visit.at)).time} />
                      </RefreshRow>
                    </Entrance>
                  ))}
                </DateGroupCard>
              </Entrance>
            ))}
          </View>
        </Entrance>
      ) : null}
      {!home.membership && !dues.length && !checkIns.length && !home.class_bookings?.length && !home.classes?.length && (
        <EmptyState text="No membership activity yet." action={<Action compact label="View classes" onPress={classes} />} />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  body: { flex: 1 },
  stack: { gap: space.md },
  pill: { borderWidth: 0, borderRadius: 999, paddingHorizontal: space.sm, paddingVertical: 2 },
  stripHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md },
  strip: { flexDirection: 'row', gap: space.xs },
  cell: { flex: 1, minHeight: 64, borderWidth: 0, borderRadius: 12, borderCurve: 'continuous',
    alignItems: 'center', justifyContent: 'center', paddingVertical: space.xs, gap: 2 },
});
