/** Gym: Home. */
import { useRef, useState } from 'react';
import { Activity, Check } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { CountUp, Entrance, RefreshRow } from '../../../motion';
import type { Due, Home } from '../../../lib/portal';
import { buildReceiptHtml, shareReceipt } from '../../../lib/receipt';
import { Action, Card, Copy, DateGroupCard, EmptyState, HeroFigure, LedgerRow, Notice, Pill } from '../../../ui';
import { hiddenFigure, space, type, useBalanceHidden, useTheme } from '../../../theme';
import { Text } from '../../../text';
import { RequestActions } from '../../customer-notifications/router';
import { Figures, Section } from '../view';
import { CustomerClassesRouter } from '../../customer-classes/router';
import { MyWorkouts } from '../../customer-fitness/router';
import type { Portal } from '../interactor';
import { dayDiff, bounded, groupByDay, total } from './shared';
import { DonutRing, SoftBarChart } from './chart';

const weekLabels = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const activityPeriods = ['8 Weeks', 'This week'] as const;
const dayMs = 86400000;
const checkInLimit = 20;
const visitLabel = (count: number) => count + (count === 1 ? ' visit' : ' visits');

function MembershipBand({ rib, membership, today, classes }: {
  rib: Portal;
  membership: NonNullable<Home['membership']>;
  today: string;
  classes: () => void;
}) {
  const c = useTheme();
  const days = dayDiff(membership.ends_on, today);
  const duration = Math.max(1, dayDiff(membership.ends_on, membership.starts_on));
  const status = membership.status.charAt(0).toUpperCase() + membership.status.slice(1);
  return (
    <>
      <View style={styles.row}>
        <View style={styles.body}>
          <View style={styles.badge}><Pill text={status} accent={c.ink} /></View>
          <Copy heading>{membership.plan_name}</Copy>
          <HeroFigure value={days} unit={days === 1 ? 'day left' : 'days left'} />
          <Copy muted>{rib.date(membership.starts_on)} – {rib.date(membership.ends_on)}</Copy>
        </View>
        <DonutRing progress={days / duration} accent={c.ink} trackColor={c.line} accessibilityLabel="Membership time remaining" />
      </View>
      <Action primary label="Book a class" onPress={classes} />
    </>
  );
}

function GymDueRow({ rib, due, today }: { rib: Portal; due: Due; today: string }) {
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
        meta={`#${due.number} · Due ${rib.date(due.due_on)}`}
        amount={hidden ? hiddenFigure : rib.money(due.amount)}
        chip={overdue ? 'Overdue' : undefined}
        chipColor={c.danger}
      />
      <View style={styles.row}>
        <Action compact label="Share PDF" loading={busy} onPress={() => void onShare()} />
        {shared ? <Text accessibilityLiveRegion="polite" style={[type.label, { color: c.success }]}>✓ PDF ready</Text> : null}
      </View>
      <Notice text={error} />
    </View>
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
  const monday = Date.parse(today) - ((new Date(today).getUTCDay() + 6) % 7) * dayMs;
  const weekStart = new Date(monday).toISOString().slice(0, 10);
  const weekTotal = weeks?.find((week) => week.week === weekStart)?.visits;
  const daily = Array.from({ length: 7 }, (_, i) => {
    const day = new Date(monday + i * dayMs).toISOString().slice(0, 10);
    const value = day > today ? 0 : days.get(day) ?? 0;
    const date = rib.date(day);
    return { key: day, label: weekLabels[i], tagLabel: date, value, figure: day > today ? 'Upcoming' : visitLabel(value), caption: date };
  });
  const limited = weekTotal === undefined ? checkInCount >= checkInLimit : weekTotal > daily.reduce((sum, bar) => sum + bar.value, 0);
  const dailyBars = limited ? daily.map((bar) => ({ ...bar, caption: bar.caption + ' · Recent check-ins only' })) : daily;
  const weekly = weeks?.slice(-8).map(({ week, visits }) => ({
    key: week, label: week.slice(5).replace('-', '/'), value: visits, figure: visitLabel(visits), caption: 'Week of ' + rib.date(week),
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

export function GymHome({ rib, home, classes, refresh }: { rib: Portal; home: Home; refresh: () => Promise<unknown>; classes: () => void }) {
  const c = useTheme();
  const hidden = useBalanceHidden();
  const today = rib.clock().day;
  const dues = home.dues ?? [];
  const owing = total(dues);
  const checkIns = groupByDay(home.checkins ?? [], (visit) => visit.at, rib)
    .sort((a, b) => b.day.localeCompare(a.day));
  const visitCounts = new Map(checkIns.map(({ day, items }) => [day, items.length]));
  const visits = checkIns.filter(({ day }) => day <= today && dayDiff(today, day) < 30).flatMap(({ items }) => items);
  const visitsLabel = bounded(visits.length, checkInLimit);
  const hasActivity = home.checkins !== undefined || !!home.visits_by_week?.length;
  return (
    <>
      {home.membership ? (
        <Entrance><Card band>
          <MembershipBand rib={rib} membership={home.membership} today={today} classes={classes} />
        </Card></Entrance>
      ) : null}
      <Figures items={[
        { label: 'Visits (30d)', icon: Activity, value: <CountUp amount={visits.length} format={(count) => String(bounded(Math.round(count), checkInLimit))} />,
          a11yValue: String(visitsLabel), detail: visits.length ? visits.map((v) => <Copy key={v.id}>{rib.timestamp(v.at)} {v.site}</Copy>) : undefined },
        { label: 'Dues', value: hidden ? hiddenFigure : <CountUp amount={owing} format={rib.shortMoney} />, a11yValue: hidden ? hiddenFigure : rib.money(owing),
          caption: owing === 0 ? 'All clear' : 'Pay at front desk',
          icon: owing === 0 ? <Check size={16} color={c.success} /> : undefined,
          detail: dues.length ? <Section title="Outstanding" rows={dues.map((due) => <GymDueRow key={due.number} rib={rib} due={due} today={today} />)} /> : undefined },
      ]} />
      {hasActivity ? <GymActivity rib={rib} weeks={home.visits_by_week} days={visitCounts} today={today} checkInCount={home.checkins?.length ?? 0} /> : null}
      <MyWorkouts rib={rib} home={home} />
      <RequestActions rib={rib} />
      <CustomerClassesRouter rib={rib} home={home} refresh={refresh} preview open={classes} />
      <Section
        title={<>Dues · {hidden ? hiddenFigure : <CountUp amount={owing} format={rib.money} />}</>}
        revisions={dues}
        rows={dues.map((due) => <GymDueRow key={due.number} rib={rib} due={due} today={today} />)}
      />
      {checkIns.length ? (
        <Entrance>
          <View style={styles.stack}>
            <Copy heading>Recent check-ins</Copy>
            {checkIns.map(({ day, items }) => (
              <Entrance key={day}>
                <DateGroupCard date={rib.date(day)} total={items.length} totalLabel="Visits">
                  {items.map((visit) => (
                    <Entrance key={visit.id}>
                      <RefreshRow revision={visit}>
                        <LedgerRow icon={Activity} title={visit.site || 'Gym check-in'} meta={rib.clock(Date.parse(visit.at)).time} />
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
  body: { flex: 1, gap: space.sm },
  badge: { alignSelf: 'flex-start' },
  stack: { gap: space.md },
});
