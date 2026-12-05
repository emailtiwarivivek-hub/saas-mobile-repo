import { Entrance, CountUp, RefreshRow } from '../../motion';
import { createElement, useState } from 'react';
import { ChevronRight } from 'lucide-react-native';
import { ScrollView, View } from 'react-native';
import { Text } from '../../text';
import type { Due, Home, Lesson, Menu, OrderSummary } from '../../lib/portal';
import { openWebPage } from '../../lib/web';
import { Action, EmptyState, Pressable, Card, Copy, Dot, Notice, Pill } from '../../ui';
import { useTheme } from '../../theme';
import { Ticket } from '../customer-orders/router';
import { Banner, Figures, Hero, Scene, Section } from './view';
import type { Item } from '../customer-menu/interactor';
import { iconFor } from '../customer-menu/router';
import { CustomerClassesRouter } from '../customer-classes/router';
import { pastels, verticalConfig } from '../../verticals';
import { openOrder, shipmentLabel, type Portal } from './interactor';

const dayDiff = (later: string, earlier: string) => Math.max(0, (Date.parse(later) - Date.parse(earlier)) / 86400000);
const bounded = (count: number, limit: number) => count === limit ? count + '+' : count;
const percent = (value: number) => Number(value.toFixed(1)) + '%';
const school = verticalConfig('school');
const weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const total = (dues: Due[]) => dues.reduce((sum, d) => sum + d.amount, 0);
const byTime = (a: Lesson, b: Lesson) => a.starts_at.localeCompare(b.starts_at);
const subjectTint = (subject: string, dark: boolean) => {
  const tints = dark ? school.tints!.dark : school.tints!.light;
  let h = 0;
  for (const ch of subject) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return tints[h % tints.length];
};
function LessonRow({ lesson, highlight }: { lesson: Lesson; highlight: boolean }) {
  const c = useTheme();
  if (highlight) return <Card band style={{ padding: 16, gap: 4 }}><LessonText lesson={lesson} highlight /></Card>;
  return (
    <View style={{ borderRadius: 8, backgroundColor: subjectTint(lesson.subject, c.dark), paddingHorizontal: 12, paddingVertical: 8, gap: 4 }}>
      <LessonText lesson={lesson} highlight={false} />
    </View>
  );
}
function LessonText({ lesson, highlight }: { lesson: Lesson; highlight: boolean }) {
  return (
    <>
      <Copy muted>
        {highlight ? 'Next lesson · ' : ''}
        {lesson.starts_at.slice(0, 5)}–{lesson.ends_at.slice(0, 5)}
      </Copy>
      <Copy heading={highlight}>{lesson.subject}</Copy>
      {(lesson.teacher || lesson.room) && (
        <Copy muted>{[lesson.teacher, lesson.room].filter(Boolean).join(' · ')}</Copy>
      )}
    </>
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
  return lessons.map((l) => <LessonRow key={[l.weekday, l.starts_at, l.subject].join('/')} lesson={l} highlight={l === next} />);
}
export function TimetableRouter({ home }: { home: Home }) {
  if (!home.timetable_week?.length) return <EmptyState text="No timetable available." />;
  return (
    <>
      {weekdays.map((day, i) => (
        <Section
          key={day}
          title={day}
          revisions={home.timetable_week!.filter(l => l.weekday === i + 1).sort(byTime)}
          rows={lessonRows(home.timetable_week!.filter((l) => l.weekday === i + 1).sort(byTime))}
        />
      ))}
    </>
  );
}
export function FeesRouter({ rib, home }: { rib: Portal; home: Home }) {
  return (
    <>
      {!home.fees_due?.length && !home.fee_schedules?.length && <EmptyState text="No fees to show." />}
      <Section title="Fees due" revisions={home.fees_due} rows={dueRows(rib, home.fees_due)} />
      <Section
        title="Fee schedules"
        revisions={home.fee_schedules}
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
/** Food and hotel figures, upcoming stays and meal plan details for Profile. */
export function FoodFigures({ rib, home, orders, outlet, hotel, orderHistory }: {
  rib: Portal; home: Home; orders: OrderSummary[]; outlet?: Menu['outlets'][number]; hotel: boolean; orderHistory: () => void;
}) {
  const stay = home.stays?.find((s) => s.status === 'current');
  const balance = home.wallet_balance;
  const payment = outlet ? outlet.payment_mode === 'account' ? 'Charge to account' : 'Pay at the counter' : undefined;
  const today = rib.clock().day;
  const month = orders.filter(o => rib.clock(Date.parse(o.created_at)).day.slice(0, 7) === today.slice(0, 7)).length;
  const nights = stay?.check_out && dayDiff(rib.clock(Date.parse(stay.check_out)).day, today);
  return (
    <>
      <Figures items={hotel ? [
        typeof nights === 'number' && { label: 'Stay', value: nights, unit: nights === 1 ? 'night left' : 'nights left', detail: <Copy>Room {stay!.room} · Check-out {rib.timestamp(stay!.check_out!)}</Copy> },
        stay && { label: 'Bill so far', value: <CountUp amount={stay.bill} format={rib.shortMoney}/>, a11yValue: rib.money(stay.bill), detail: <><Copy>Room {stay.room} · {rib.money(stay.bill)}</Copy><Section title="Stay charges" rows={chargeRows(rib, home.stay_charges?.filter(charge => charge.stay_id === stay.id))} /></> },
        home.room_orders && { label: 'Room orders', value: bounded(home.room_orders.length,10), open: orderHistory },
      ] : [
        balance !== undefined && { label: 'Wallet', value: <CountUp amount={balance} format={rib.shortMoney}/>, a11yValue: rib.money(balance),
          detail: <Copy>{rib.money(balance)}{payment ? ' · ' + payment + ' at ' + (outlet?.outlet ?? rib.profile.business) : ''}</Copy> },
        home.points_balance !== undefined && { label: 'Points', value: home.points_balance, detail: <Copy>{home.points_balance} points at {rib.profile.business}</Copy> },
        orders.length > 0 && { label: 'Orders this month', value: bounded(month,10), open: orderHistory },
      ]} />
      {hotel && <Section title="Stay charges" rows={chargeRows(rib, home.stay_charges?.filter(charge => !stay || charge.stay_id !== stay.id))} />}
      {hotel && <Section title="Upcoming stays" rows={home.stays?.filter(s => s.status === 'upcoming').map(s => (
        <Copy key={s.id}>
          Room {s.room} · {rib.timestamp(s.check_in)}{s.check_out ? ' — ' + rib.timestamp(s.check_out) : ''}
        </Copy>
      ))} />}
      <Section title="Today’s meals" rows={home.plan_meals?.map(meal => (
        <Copy key={meal.number}>{meal.period} · {meal.outlet} · {rib.timestamp(meal.created_at)}</Copy>
      ))} />
      {(home.plan_starts_on || home.plan_ends_on) && (
        <Entrance><Card>
          <Copy heading>Meal plan</Copy>
          <Copy>{[
            home.plan_starts_on && 'Starts ' + rib.date(home.plan_starts_on),
            home.plan_ends_on && 'Ends ' + rib.date(home.plan_ends_on),
          ].filter(Boolean).join(' · ')}</Copy>
        </Card></Entrance>
      )}
    </>
  );
}
/** Names of dishes in the customer's past orders (cancelled ones left out), for "Buy again" in the shop grid. */
export const orderedNames = (orders: OrderSummary[]) =>
  new Set(orders.filter(o => o.status !== 'cancelled').flatMap(o => (o.items ?? []).map(i => i.name)));
/** Café and hotel Home: the newest live order, how many more are on the way, an invitation to order and Order again. */
export function FoodHome({
  rib,
  orders,
  outlet,
  orderFood,
  orderHistory,
  openDetail,
  hotel,
  reorder,
  shopCategory,
  outlets,
  shopOutlet,
}: {
  rib: Portal;
  orders: OrderSummary[];
  outlet?: Menu['outlets'][number];
  outlets: Menu['outlets'];
  shopOutlet: (id: string) => void;
  orderFood: () => void;
  orderHistory: () => void;
  shopCategory: (category: string) => void;
  openDetail: (number: number) => void;
  hotel: boolean;
  reorder: (item: Item) => void;
}) {
  const c = useTheme();
  const live = orders.filter(openOrder);
  const newest = live[0];
  const moreCount = live.length - 1;
  const account = outlet?.payment_mode === 'account';
  const payment = outlet ? account ? 'Charge to account' : 'Pay at the counter' : undefined;
  const frequencies = new Map<string, number>();
  for (const order of orders) {
    if (order.status === 'cancelled') continue;
    for (const item of order.items ?? []) frequencies.set(item.name, (frequencies.get(item.name) ?? 0) + item.qty);
  }
  const favorites = outlet?.open ? outlet.items.filter(i => i.available && frequencies.has(i.name) &&
    outlet.items.filter(other => other.name === i.name).length === 1)
    .sort((a,b) => frequencies.get(b.name)! - frequencies.get(a.name)!) : [];
  // Several outlets are the shelves; with one outlet its categories are.
  const shelves = outlets.length > 1
    ? outlets.map(o => ({ label: o.outlet, icon: o.outlet + ' ' + (o.items[0]?.category ?? ''), press: () => shopOutlet(o.outlet_id) }))
    : [...new Set(outlet?.items.map(i => i.category))].map(x => ({ label: x, icon: x, press: () => shopCategory(x) }));
  return (
    <>
      {newest && <Ticket key={newest.number} rib={rib} order={newest} summary onPress={() => openDetail(newest.number)} />}
      {moreCount > 0 && (
        <Entrance>
          <Pressable accessibilityRole="button" onPress={orderHistory}>
            <Card style={{ flexDirection: 'row', alignItems: 'center', minHeight: 48, paddingVertical: 8 }}>
              <View style={{ flex: 1 }}>
                <Copy>{moreCount} more {moreCount === 1 ? 'order' : 'orders'} in progress</Copy>
              </View>
              <ChevronRight size={20} color={c.muted} />
            </Card>
          </Pressable>
        </Entrance>
      )}
      <Hero rib={rib}
        title={hotel ? 'Need anything in your room?' : live.length ? 'Fancy something to go with it?' : 'Hungry? Let\'s fix that'}
        detail={[outlet?.outlet || rib.profile.business, payment].filter(Boolean).join(' · ')}
        action={hotel ? 'Room service menu' : 'Let\'s order'} onPress={orderFood} />
      {!!favorites.length && <Entrance><Text style={[sectionTitle, { color: c.ink }]}>Order again</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 8 }}>
          {favorites.map(item => <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={'Order ' + item.name + ' again, ' + rib.money(item.price)} onPress={() => reorder(item)}
            style={{ width: 128, gap: 4, padding: 8, borderRadius: 10, borderWidth: 1, borderColor: c.line, backgroundColor: c.paper }}>
            <View style={{ height: 88, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: c.tile }}>
              {createElement(iconFor(item.category + ' ' + item.name), { size: 34, color: c.muted, strokeWidth: 1.5 })}
            </View>
            <Text numberOfLines={2} style={{ fontSize: 13, lineHeight: 17, fontWeight: '600', color: c.ink, minHeight: 34 }}>{item.name}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 13, lineHeight: 17, fontWeight: '700', color: c.ink, fontVariant: ['tabular-nums'] }}>{rib.money(item.price)}</Text>
              <Text style={{ fontSize: 12, fontWeight: '700', color: c.dark ? rib.config.tint : rib.config.accent }}>{item.groups.length ? 'Choose' : 'ADD'}</Text>
            </View>
          </Pressable>)}
        </ScrollView>
      </Entrance>}
      {!!shelves.length && <Entrance><Text style={[sectionTitle, { color: c.ink, marginBottom: 8 }]}>Shop by category</Text>
        {/* Four to a row, like a quick-commerce home: a soft tile with the shelf's picture, the name under it. */}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 12 }}>
          {shelves.map((shelf, n) => <View key={shelf.label} style={{ width: '25%', paddingHorizontal: 4 }}><Pressable accessibilityRole="button" accessibilityLabel={'Shop ' + shelf.label} onPress={shelf.press}
            style={{ alignItems: 'center', gap: 6 }}>
            <View style={{ alignSelf: 'stretch', aspectRatio: 1, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: pastels[c.dark ? 'dark' : 'light'].fill[n % 6] }}>
              {createElement(iconFor(shelf.icon), { size: 30, color: pastels[c.dark ? 'dark' : 'light'].ink[n % 6], strokeWidth: 1.75 })}
            </View>
            <Text numberOfLines={2} style={{ fontSize: 12, lineHeight: 15, fontWeight: '600', textAlign: 'center', color: c.ink }}>{shelf.label}</Text>
          </Pressable></View>)}
        </View>
      </Entrance>}
    </>
  );
}
const sectionTitle = { fontSize: 18, lineHeight: 23, fontWeight: '800', letterSpacing: -0.2 } as const;
const chargeRows = (rib: Portal, charges: Home['stay_charges']) =>
  charges?.map((c) => (
    <Copy key={c.number}>
      #{c.number} · {rib.money(c.amount)} · {rib.timestamp(c.created_at)}
    </Copy>
  ));
export function GymHome({ rib, home, classes, refresh }: { rib: Portal; home: Home; refresh: () => Promise<unknown>; classes: () => void }) {
  const m = home.membership;
  const days = m ? Math.max(0, (Date.parse(m.ends_on) - Date.parse(rib.clock().day)) / 86400000) : 0;
  const today = rib.clock().day;
  const visits = home.checkins?.filter(v => dayDiff(today, rib.clock(Date.parse(v.at)).day) < 30);
  const visitDays = new Set(visits?.map(v => rib.clock(Date.parse(v.at)).day));
  const c = useTheme();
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
      <Figures items={[
        m && { label: 'Membership', value: days, unit: days === 1 ? 'day left' : 'days left', detail: <Copy>{m.plan_name} · {rib.date(m.starts_on)} – {rib.date(m.ends_on)}</Copy> },
        home.dues && { label: 'Dues', value: <CountUp amount={total(home.dues)} format={rib.shortMoney}/>, a11yValue: rib.money(total(home.dues)), detail: <Section title="Outstanding" rows={dueRows(rib,home.dues)} /> },
        visits && { label: 'Last 30 days', value: bounded(visits.length,20), unit: 'visits', detail: visits.map(v => <Copy key={v.id}>{rib.timestamp(v.at)} {v.site}</Copy>) },
      ]} />
      <CustomerClassesRouter rib={rib} home={home} refresh={refresh} preview />
      {!!visits?.length && <Entrance><Card><Copy heading>Last two weeks</Copy>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {Array.from({length: 14}, (_, index) => {
            const date = new Date(Date.parse(today) - (13-index)*86400000).toISOString().slice(0,10);
            const hit = visitDays.has(date);
            return <View key={date} accessible accessibilityLabel={date + (hit ? ', checked in' : ', no recorded visit')}>
              <Dot color={hit ? (c.dark ? rib.config.tint : rib.config.accent) : c.line} /></View>;
          })}
        </View><Copy muted>Filled dots show recorded visits.</Copy>
      </Card></Entrance>}
      {!!home.dues?.length && (
        <Section title={<>Dues · <CountUp amount={total(home.dues)} format={rib.money} /></>} revisions={home.dues} rows={dueRows(rib, home.dues)} />
      )}
      <Section
        title="Recent check-ins"
        revisions={home.checkins}
        rows={home.checkins?.map((c) => (
          <Copy key={c.at}>
            {rib.timestamp(c.at)}
            {c.site ? ' · ' + c.site : ''}
          </Copy>
        ))}
      />
      {!m && !home.dues?.length && !home.checkins?.length && !home.class_bookings?.length && !home.classes?.length && <EmptyState text="No membership activity yet." action={<Action compact label="View classes" onPress={classes} />} />}
    </>
  );
}
export function SchoolHome({ rib, home, timetable, fees }: { rib: Portal; home: Home; fees: () => void; timetable: () => void }) {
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
      {next && <Banner rib={rib} title={(dayLabel === 'Today' ? 'Next lesson · ' : dayLabel + ' · ') + next.starts_at.slice(0, 5)}
        value={next.subject} detail={[next.teacher, next.room && 'Room ' + next.room].filter(Boolean).join(' · ') || undefined} />}
      <Figures items={[
        home.attendance && { label: recorded >= 5 ? 'Attendance' : 'Days recorded',
          value: recorded >= 5 ? <CountUp amount={home.attendance.pct} format={percent}/> : recorded,
          a11yValue: recorded >= 5 ? percent(home.attendance.pct) : undefined,
          detail: home.attendance.days.map(d => <Copy key={d.on_date}>{rib.date(d.on_date)} · {d.status}</Copy>) },
        home.fees_due && { label: 'Fees due', value: <CountUp amount={total(home.fees_due)} format={rib.shortMoney}/>, a11yValue: rib.money(total(home.fees_due)), open: fees },
        !!lessons.length && { label: weekday === today ? 'Lessons today' : 'Lessons ' + weekdays[weekday - 1], value: lessons.length, open: timetable },
      ]} />
      {!!lessons.length && (
        <Section
          title={dayLabel + '’s lessons'}
          revisions={lessons} rows={lessonRows(lessons, next)}
        />
      )}
      <Section
        title="Latest marks"
        revisions={home.exam_marks}
        rows={home.exam_marks?.map((m) => {
          const scored = !m.absent && m.marks !== null;
          const passed = scored && m.marks! >= m.pass_marks;
          return <View key={m.exam + '/' + m.subject} style={{gap: 4}}>
            <Copy heading>{m.subject}</Copy><Copy muted>{m.exam} · {m.absent ? 'Absent' : !scored ? 'Unmarked' :
              m.marks + ' / ' + m.max_marks + (passed ? ' · Pass' : ' · Below pass mark')}</Copy>
            {scored && <View style={{height: 4, borderRadius: 2, backgroundColor: c.line}}>
              <View style={{height: 4, borderRadius: 2, width: `${Math.min(100, 100*m.marks!/m.max_marks)}%`,
                backgroundColor: passed ? (c.dark ? school.tint : school.accent) : c.muted}} />
            </View>}
          </View>;
        })}
      />
      {(!!home.fees_due?.length || !!home.fee_schedules?.length) && <FeesRouter rib={rib} home={home} />}
      {home.attendance && (
        <Entrance><Card>
          <Copy heading>Attendance{recorded >= 5 && <> · <CountUp amount={home.attendance.pct} format={percent} /></>}</Copy>
          <Copy muted>Last 30 days · {recorded} recorded {recorded === 1 ? 'day' : 'days'}</Copy>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 8 }}>
            {Array.from({ length: 30 }, (_, i) => {
              const day = new Date(Date.parse(clock.day) - (29 - i) * 86400000).toISOString().slice(0, 10);
              const record = home.attendance!.days.find((d) => d.on_date === day);
              const isToday = day === clock.day;
              return (
                <View key={day} style={{ width: '10%', alignItems: 'center' }}
                  accessible accessibilityLabel={day + ' ' + (record?.status ?? 'unrecorded')}>
                  <View style={{
                    width: 16,
                    height: 16,
                    borderRadius: 8,
                    justifyContent: 'center', alignItems: 'center',
                    borderWidth: isToday ? 2 : 1,
                    borderColor: isToday ? c.ink : c.line,
                    backgroundColor: record && !isToday ? colors[record.status] : 'transparent',
                  }}
                >{isToday && record && <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors[record.status] }} />}</View>
                </View>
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
        </Card></Entrance>
      )}
      {!!home.timetable_week?.length && <Entrance><Pressable onPress={timetable} accessibilityRole="button"><Card>
        <Copy heading>Week at a glance</Copy><View style={{flexDirection: 'row', gap: 4}}>
          {weekdays.map((name, i) => {
            const count = home.timetable_week!.filter(l => l.weekday === i + 1).length;
            if (i >= 5 && count === 0) return null;
            return <View key={name} style={{flex: 1, alignItems: 'center', gap: 4}}>
              <Copy muted>{name.slice(0,3)}</Copy><Copy heading>{count}</Copy>
            </View>;
          })}
        </View><Copy muted>Lessons per day</Copy>
      </Card></Pressable></Entrance>}
      {!lessons.length && !home.fee_schedules?.length && !home.attendance && !home.fees_due?.length && !home.exam_marks?.length && (
        <EmptyState text="No school updates today." action={<Action compact label="View timetable" onPress={timetable} />} />
      )}
    </>
  );
}
export function HospitalHome({ rib, home }: { rib: Portal; home: Home }) {
  const clock = rib.clock();
  const activeOn = (day: string) => (home.prescriptions ?? []).filter(
    (p) => p.starts_on <= day && (p.ends_on === null || p.ends_on >= day),
  );
  const active = activeOn(clock.day);
  const scheduled = (prescriptions: typeof active) => prescriptions
    .flatMap((p) => p.times.map((time) => ({ p, time })))
    .sort((a, b) => a.time.localeCompare(b.time));
  const doses = scheduled(active);
  const laterToday = doses.find(d => d.time >= clock.time);
  const tomorrow = new Date(Date.parse(clock.day) + 86400000).toISOString().slice(0, 10);
  const next = laterToday ?? scheduled(activeOn(tomorrow))[0];
  const doseDetail = (p: typeof active[number]) => [p.medicine, p.dose, p.route, p.food, p.notes].filter(Boolean).join(' · ');
  const a = home.admission;
  const billDue = home.bills?.reduce((sum, bill) => sum + bill.due, 0) ?? 0;
  return (
    <>
      {next && (
        <Banner
          rib={rib}
          title={laterToday ? "Next dose" : "Next dose tomorrow"}
          value={next.time}
          detail={[next.p.medicine, next.p.dose, next.p.notes, next.p.route, next.p.food]
            .filter(Boolean)
            .join(' · ')}
        />
      )}
      <Figures items={[
        doses.length > 0 && { label: 'Doses today', value: doses.length, detail: doses.map(d => <Copy key={d.time + d.p.medicine}>{d.time} · {doseDetail(d.p)}</Copy>) },
        home.bills && { label: 'Bill due', value: <CountUp amount={billDue} format={rib.shortMoney}/>, a11yValue: rib.money(billDue),
          detail: home.bills.map(b => <Copy key={b.number}>#{b.number} · {b.title} · {rib.money(b.due)} due {rib.date(b.due_on)}</Copy>) },
        a && { label: 'Days admitted', value: dayDiff(clock.day,rib.clock(Date.parse(a.started_at)).day)+1,
          detail: <Copy>{[a.ward,'Bed ' + a.bed,'Since ' + rib.timestamp(a.started_at)].filter(Boolean).join(' · ')}</Copy> },
      ]} />
      <Section title="Today’s dose schedule" revisions={doses.map(d => JSON.stringify(d))} rows={doses.map(({time,p},i) =>
        <View key={time + '/' + i} style={{flexDirection: 'row', gap: 12}}>
          <Copy heading>{time}</Copy><View style={{flex: 1}}><Copy heading>{p.medicine}</Copy>
          <Copy muted>{[p.dose,p.route,p.food,p.notes].filter(Boolean).join(' · ')}</Copy></View>
        </View>)} />
      <Section
        title="Prescription dates"
        revisions={active} rows={active.map((p) => (
          <>
            <Copy heading>{p.medicine}</Copy>
            {!p.times.length && <Copy muted>{[p.dose, p.route, p.food, p.notes].filter(Boolean).join(' · ')}</Copy>}
            <Copy>{rib.date(p.starts_on) + (p.ends_on ? ' – ' + rib.date(p.ends_on) : ' onward')}</Copy>
          </>
        ))}
      />
      {a && (
        <Entrance><Card>
          <Copy heading>Admission</Copy>
          <Copy>{[a.ward, 'Bed ' + a.bed].filter(Boolean).join(' · ')}</Copy>
          <Copy muted>
            Since {rib.timestamp(a.started_at)} · {rib.money(a.bill)}
          </Copy>
        </Card></Entrance>
      )}
      <Section
        title="Bills"
        revisions={home.bills}
        rows={home.bills?.map((b) => (
          <>
            <Copy>
              #{b.number} · {b.title} · {rib.money(b.amount)}
            </Copy>
            <Copy>
              Due {rib.money(b.due)} · {rib.date(b.due_on)}
            </Copy>
          </>
        ))}
      />
      <Section title="Stay charges" revisions={home.stay_charges} rows={chargeRows(rib, home.stay_charges)} />
      {!active.length && !a && !home.bills?.length && !home.stay_charges?.length && (
        <EmptyState text="No care updates today." />
      )}
    </>
  );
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
          <Scene layout={rib.config.layout} />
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
