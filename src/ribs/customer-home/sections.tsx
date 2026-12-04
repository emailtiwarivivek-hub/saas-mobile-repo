import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import type { Due, Home, Lesson, OrderSummary } from '../../lib/portal';
import { openWebPage } from '../../lib/web';
import { Action, Card, Copy, Dot, Notice, Pill, StatCard } from '../../ui';
import { useTheme } from '../../theme';
import { Ticket } from '../customer-orders/router';
import { Banner, Section } from './view';
import { verticalConfig } from '../../verticals';
import { openOrder, shipmentLabel, type Portal } from './interactor';

const notebook = verticalConfig('school');
const weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const total = (dues: Due[]) => dues.reduce((sum, d) => sum + d.amount, 0);
const byTime = (a: Lesson, b: Lesson) => a.starts_at.localeCompare(b.starts_at);
function LessonRow({ lesson, highlight }: { lesson: Lesson; highlight: boolean }) {
  const c = useTheme();
  return (
    <View
      style={{
        borderLeftWidth: highlight ? 4 : 2,
        borderColor: highlight ? (c.dark ? notebook.tint : notebook.accent) : c.line,
        backgroundColor: highlight ? (c.dark ? notebook.accent : notebook.tint) : undefined,
        padding: 8,
        gap: 4,
      }}
    >
      <Copy muted>
        {highlight ? 'Next lesson · ' : ''}
        {lesson.starts_at.slice(0, 5)}–{lesson.ends_at.slice(0, 5)}
      </Copy>
      <Copy heading={highlight}>{lesson.subject}</Copy>
      {(lesson.teacher || lesson.room) && (
        <Copy muted>{[lesson.teacher, lesson.room].filter(Boolean).join(' · ')}</Copy>
      )}
    </View>
  );
}
const dueRows = (rib: Portal, dues?: Due[]) =>
  dues?.map((d) => (
    <>
      <Copy>
        {d.title} · {rib.money(d.amount)}
      </Copy>
      <Copy muted>
        #{d.number} · Due {rib.date(d.due_on)}
      </Copy>
    </>
  ));
function lessonRows(lessons: Lesson[], next?: Lesson) {
  return lessons.map((l) => <LessonRow lesson={l} highlight={l === next} />);
}
export function TimetableRouter({ home }: { home: Home }) {
  if (!home.timetable_week?.length) return <Copy muted>No timetable available.</Copy>;
  return (
    <>
      {weekdays.map((day, i) => (
        <Section
          key={day}
          title={day}
          rows={lessonRows(home.timetable_week!.filter((l) => l.weekday === i + 1).sort(byTime))}
        />
      ))}
    </>
  );
}
export function FeesRouter({ rib, home }: { rib: Portal; home: Home }) {
  return (
    <>
      {!home.fees_due?.length && !home.fee_schedules?.length && <Copy muted>No fees to show.</Copy>}
      <Section title="Fees due" rows={dueRows(rib, home.fees_due)} />
      <Section
        title="Fee schedules"
        rows={home.fee_schedules?.map((f) => (
          <>
            <Copy>
              {f.title} · {rib.money(f.amount)}
            </Copy>
            <Copy muted>
              Next due {rib.date(f.next_due_on)} · Every {f.every_months} month(s)
            </Copy>
          </>
        ))}
      />
    </>
  );
}
export function FoodHome({
  rib,
  home,
  orders,
  cash,
  orderFood,
  tokens,
  hotel,
  prioritizeOrder,
}: {
  rib: Portal;
  home: Home;
  orders: OrderSummary[];
  cash: boolean;
  orderFood: () => void;
  tokens: Record<number, string>;
  hotel: boolean;
  prioritizeOrder: boolean;
}) {
  const live = orders.filter(openOrder),
    recent = orders.filter((o) => !openOrder(o));
  const stay = home.stays?.find((s) => s.status === 'current');
  const orderAction = (
    <Action primary label={hotel ? 'Order room service' : 'Order food'} onPress={orderFood} />
  );
  const wallet = cash
    ? 'Pay at the counter'
    : home.wallet_balance !== undefined
      ? rib.money(home.wallet_balance)
      : null;
  const tickets = live.map((o) => (
    <Ticket key={o.number} rib={rib} order={o} live token={tokens[o.number]} />
  ));
  return (
    <>
      {prioritizeOrder && tickets}
      {hotel && stay && (
        <Banner
          rib={rib}
          title="Current stay"
          value={'Room ' + stay.room}
          detail={[rib.timestamp(stay.check_in), stay.check_out ? rib.timestamp(stay.check_out) : null]
            .filter(Boolean)
            .join(' — ')}
        >
          <Text style={{ color: 'white', fontSize: 18 }}>Bill so far · {rib.money(stay.bill)}</Text>
          {orderAction}
        </Banner>
      )}
      {!prioritizeOrder && tickets}
      {!live.length && !(hotel && stay) && wallet !== null ? (
        <Banner rib={rib} title={cash ? 'Payment' : 'Wallet balance'} value={wallet}>
          {orderAction}
        </Banner>
      ) : (
        !(hotel && stay) && (
          <Card>
            {wallet !== null && <Copy>{cash ? wallet : 'Wallet · ' + wallet}</Copy>}
            {orderAction}
          </Card>
        )
      )}
      {hotel && (
        <>
          <Section
            title="Upcoming stays"
            rows={home.stays
              ?.filter((s) => s.status === 'upcoming')
              .map((s) => (
                <Copy>
                  Room {s.room} · {rib.timestamp(s.check_in)}
                  {s.check_out ? ' — ' + rib.timestamp(s.check_out) : ''}
                </Copy>
              ))}
          />
          <Section title="Stay charges" rows={chargeRows(rib, home)} />
        </>
      )}
      <Section
        title="Today’s meals"
        rows={home.plan_meals?.map((m) => (
          <Copy>
            {m.period} · {m.outlet} · {rib.timestamp(m.created_at)}
          </Copy>
        ))}
      />
      {(home.plan_starts_on || home.plan_ends_on) && (
        <Card>
          <Copy heading>Meal plan</Copy>
          {home.plan_starts_on && <Copy>Starts {rib.date(home.plan_starts_on)}</Copy>}
          {home.plan_ends_on && <Copy>Ends {rib.date(home.plan_ends_on)}</Copy>}
        </Card>
      )}
      {home.points_balance !== undefined && (
        <StatCard label="Points" value={home.points_balance} />
      )}
      {!!recent.length && <Copy heading>Recent orders</Copy>}
      {recent.map((o) => (
        <Ticket key={o.number} rib={rib} order={o} token={tokens[o.number]} />
      ))}
      {!orders.length &&
        !home.plan_meals?.length &&
        !stay &&
        wallet === null &&
        home.points_balance === undefined &&
        !home.plan_starts_on &&
        !home.plan_ends_on &&
        !home.stays?.length &&
        !home.stay_charges?.length && <Copy muted>No activity yet.</Copy>}
    </>
  );
}
const chargeRows = (rib: Portal, h: Home) =>
  h.stay_charges?.map((c) => (
    <Copy>
      #{c.number} · {rib.money(c.amount)} · {rib.timestamp(c.created_at)}
    </Copy>
  ));
export function GymHome({ rib, home }: { rib: Portal; home: Home }) {
  const m = home.membership;
  const days = m ? Math.max(0, (Date.parse(m.ends_on) - Date.parse(rib.clock().day)) / 86400000) : 0;
  const duration = m ? Math.max(1, (Date.parse(m.ends_on) - Date.parse(m.starts_on)) / 86400000) : 1;
  return (
    <>
      {m && (
        <Banner
          rib={rib}
          title={m.plan_name}
          value={m.status.charAt(0).toUpperCase() + m.status.slice(1)}
          detail={'Ends ' + rib.date(m.ends_on) + ' · ' + days + ' days left'}
          progress={Math.min(1, days / duration)}
        />
      )}
      {!!home.dues?.length && (
        <Section title={'Dues · ' + rib.money(total(home.dues))} rows={dueRows(rib, home.dues)} />
      )}
      <Section
        title="Recent check-ins"
        rows={home.checkins?.map((c) => (
          <Copy>
            {rib.timestamp(c.at)}
            {c.site ? ' · ' + c.site : ''}
          </Copy>
        ))}
      />
      {!m && !home.dues?.length && !home.checkins?.length && <Copy muted>No membership activity yet.</Copy>}
    </>
  );
}
export function SchoolHome({ rib, home }: { rib: Portal; home: Home }) {
  const c = useTheme(),
    clock = rib.clock();
  const today = new Date(clock.day).getUTCDay() || 7;
  let weekday = today;
  let lessons = [...(home.timetable_today ?? [])];
  for (let offset = 0; !lessons.length && offset < 7; offset++) {
    weekday = ((today - 1 + offset) % 7) + 1;
    lessons = (home.timetable_week ?? []).filter((lesson) => lesson.weekday === weekday);
  }
  lessons.sort(byTime);
  const next = weekday === today ? lessons.find((l) => l.starts_at.slice(0, 5) >= clock.time) : lessons[0];
  const dayLabel = weekday === today ? 'Today' : weekdays[weekday - 1];
  const recorded = new Set(home.attendance?.days.map((day) => day.on_date)).size;
  const colors = {
    present: c.dark ? '#8fbae5' : '#315a89',
    late: c.dark ? '#bdd0df' : '#91adc4',
    absent: c.ink,
    leave: c.muted,
  };
  return (
    <>
      {!!lessons.length && (
        <Section
          title={dayLabel + '’s lessons' + (home.class_name ? ' · ' + home.class_name : '')}
          rows={lessonRows(lessons, next)}
        />
      )}
      {home.attendance && (
        <Card>
          <Copy heading>Attendance{recorded >= 5 ? ' · ' + home.attendance.pct + '%' : ''}</Copy>
          <Copy muted>Last 30 days · {recorded} recorded {recorded === 1 ? 'day' : 'days'}</Copy>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
            {Array.from({ length: 30 }, (_, i) => {
              const day = new Date(Date.parse(clock.day) - (29 - i) * 86400000).toISOString().slice(0, 10);
              const record = home.attendance!.days.find((d) => d.on_date === day);
              return (
                <View
                  accessible
                  accessibilityLabel={day + ' ' + (record?.status ?? 'unrecorded')}
                  key={day}
                  style={{
                    width: 12,
                    height: 12,
                    borderRadius: 6,
                    backgroundColor: record ? colors[record.status] : 'transparent',
                    borderWidth: 1,
                    borderColor: c.line,
                  }}
                />
              );
            })}
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {Object.entries(colors).map(([status, color]) => (
              <View key={status} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <View style={{ backgroundColor: color, width: 10, height: 10, borderRadius: 5 }} />
                <Copy muted>{status}</Copy>
              </View>
            ))}
          </View>
        </Card>
      )}
      {!!home.fees_due?.length && (
        <StatCard label="Fees due" value={rib.money(total(home.fees_due))} />
      )}
      <Section
        title="Latest marks"
        rows={home.exam_marks?.map((m) => (
          <Copy>
            {m.exam} · {m.subject} ·{' '}
            {m.absent ? 'Absent' : m.marks === null ? 'Unmarked' : m.marks + ' / ' + m.max_marks}
          </Copy>
        ))}
      />
      {!lessons.length && !home.attendance && !home.fees_due?.length && !home.exam_marks?.length && (
        <Copy muted>No school updates today.</Copy>
      )}
    </>
  );
}
export function HospitalHome({ rib, home }: { rib: Portal; home: Home }) {
  const clock = rib.clock(),
    active = (home.prescriptions ?? []).filter(
      (p) => p.starts_on <= clock.day && (!p.ends_on || p.ends_on >= clock.day),
    );
  const doses = active
    .flatMap((p) => p.times.map((time) => ({ p, time })))
    .sort((a, b) => a.time.localeCompare(b.time));
  const next = doses.find((d) => d.time >= clock.time);
  const a = home.admission;
  return (
    <>
      {next && (
        <Banner
          rib={rib}
          title="Next dose"
          value={next.time}
          detail={[next.p.medicine, next.p.dose, next.p.notes, next.p.route, next.p.food]
            .filter(Boolean)
            .join(' · ')}
        />
      )}
      <Section
        title="Today’s prescriptions"
        rows={active.map((p) => (
          <>
            <Copy heading>{p.medicine}</Copy>
            <Copy>{[p.dose, p.notes, p.route, p.food, p.times.join(', ')].filter(Boolean).join(' · ')}</Copy>
          </>
        ))}
      />
      {a && (
        <Card>
          <Copy heading>Admission</Copy>
          <Copy>{[a.ward, 'Bed ' + a.bed].filter(Boolean).join(' · ')}</Copy>
          <Copy muted>
            {rib.timestamp(a.started_at)} · {rib.money(a.bill)}
          </Copy>
        </Card>
      )}
      <Section
        title="Bills"
        rows={home.bills?.map((b) => (
          <>
            <Copy>
              {b.title} · {rib.money(b.amount)}
            </Copy>
            <Copy>
              Due {rib.money(b.due)} · {rib.date(b.due_on)}
            </Copy>
          </>
        ))}
      />
      <Section title="Stay charges" rows={chargeRows(rib, home)} />
      {!active.length && !a && !home.bills?.length && !home.stay_charges?.length && (
        <Copy muted>No care updates today.</Copy>
      )}
    </>
  );
}
export function ShipmentsHome({ rib, home }: { rib: Portal; home: Home }) {
  const c = useTheme();
  const [error, setError] = useState('');
  return (
    <>
      <Notice text={error} />
      {!home.shipments?.length && <Copy muted>No shipments yet.</Copy>}
      {home.shipments?.map((s) => (
        <Pressable
          key={s.track_token}
          accessibilityRole="link"
          accessibilityLabel={'Track shipment ' + s.number + ', ' + shipmentLabel(s.status)}
          onPress={() =>
            void openWebPage('t/' + encodeURIComponent(s.track_token)).catch(() =>
              setError('Could not open shipment tracking.'),
            )
          }
        >
          <Card>
            <View
              style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}
            >
              <Copy heading>#{s.number}</Copy>
              <Pill text={shipmentLabel(s.status)} accent={rib.config.accent} />
            </View>
            {(s.events?.length
              ? [...s.events].sort((a, b) => Date.parse(a.at) - Date.parse(b.at))
              : s.latest_event ? [s.latest_event] : []
            ).map((event, index, events) => (
              <View key={event.at + '/' + index} style={{ flexDirection: 'row', gap: 12 }}>
                <View style={{ alignItems: 'center', paddingTop: 8 }}>
                  <Dot color={rib.config.accent} />
                  {index < events.length - 1 && (
                    <View style={{ flex: 1, width: 2, backgroundColor: c.line, marginBottom: -16 }} />
                  )}
                </View>
                <View style={{ flex: 1 }}>
                  <Copy>{shipmentLabel(event.status)}</Copy>
                  <Copy muted>{rib.timestamp(event.at)}</Copy>
                </View>
              </View>
            ))}
            <Copy muted>Track shipment ↗</Copy>
          </Card>
        </Pressable>
      ))}
    </>
  );
}
