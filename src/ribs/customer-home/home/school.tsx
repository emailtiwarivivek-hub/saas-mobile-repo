/** School: Home, timetable and fees. */
import { useRef, useState } from 'react';
import { CalendarDays } from 'lucide-react-native';
import { Entrance, CountUp, RefreshRow } from '../../../motion';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Line } from 'react-native-svg';
import { Text } from '../../../text';
import type { Due, Home, Lesson } from '../../../lib/portal';
import { buildReceiptHtml, shareReceipt } from '../../../lib/receipt';
import { Action, EmptyState, Pressable, Card, Copy, HeroFigure, LedgerRow, Notice, PeriodPill } from '../../../ui';
import { inkOn, space, type, useTheme } from '../../../theme';
import { Figures, Section } from '../view';
import { pastels, verticalConfig } from '../../../verticals';
import { type Portal } from '../interactor';
import { dayDiff, total } from './shared';
import { SoftBarChart, TrendAreaChart } from './chart';

const percent = (value: number) => Number(value.toFixed(1)) + '%';
const school = verticalConfig('school');
const weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const byTime = (a: Lesson, b: Lesson) => a.starts_at.localeCompare(b.starts_at);
const subjectTint = (subject: string, dark: boolean) => {
  const tints = dark ? school.tints!.dark : school.tints!.light;
  let h = 0;
  for (const ch of subject) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return tints[h % tints.length];
};
function LessonRow({ lesson, highlight }: { lesson: Lesson; highlight: boolean }) {
  const c = useTheme();
  return (
    <View style={[styles.lesson, {
      backgroundColor: subjectTint(lesson.subject, c.dark),
      borderColor: highlight ? (c.dark ? school.tint : school.accent) : c.line,
    }]}>
      <LessonText lesson={lesson} highlight={highlight} />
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
function lessonRows(lessons: Lesson[], next?: Lesson) {
  return lessons.map((l) => <LessonRow key={[l.weekday, l.starts_at, l.subject].join('/')} lesson={l} highlight={l === next} />);
}
export function TimetableRouter({ rib, home }: { rib: Portal; home: Home }) {
  const c = useTheme();
  const clock = rib.clock();
  const today = new Date(clock.day).getUTCDay() || 7;
  const [picked, setPicked] = useState<number | null>(null);
  const week = home.timetable_week ?? [];
  if (!week.length && !home.timetable_today?.length) return <EmptyState text="No timetable available." />;
  const days = weekdays
    .map((name, i) => ({
      weekday: i + 1,
      name,
      lessons: [...(i + 1 === today && home.timetable_today?.length ? home.timetable_today : week.filter((l) => l.weekday === i + 1))].sort(byTime),
    }))
    .filter((d) => d.weekday <= 5 || d.lessons.length > 0);
  const defaultDay =
    days.find((d) => d.weekday >= today && d.lessons.length > 0) ??
    days.find((d) => d.lessons.length > 0) ??
    days[0];
  const active = (picked !== null ? days.find((d) => d.weekday === picked) : undefined) ?? defaultDay;
  const next = active.weekday === today ? active.lessons.find((l) => l.starts_at.slice(0, 5) >= clock.time) : undefined;
  const countLabel = active.lessons.length + (active.lessons.length === 1 ? ' lesson' : ' lessons');
  return (
    <>
      <Entrance>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dayStrip}>
          {days.map((d) => {
            const isSelected = d.weekday === active.weekday;
            const fg = isSelected ? inkOn(c.primary) : c.ink;
            return (
              <View key={d.weekday} style={styles.daySlot}>
                <Pressable
                  accessibilityRole="tab"
                  aria-selected={isSelected}
                  accessibilityState={{ selected: isSelected }}
                  accessibilityLabel={`${d.name}, ${d.lessons.length} ${d.lessons.length === 1 ? 'lesson' : 'lessons'}`}
                  onPress={() => setPicked(d.weekday)}
                  style={[styles.dayPill, {
                    borderRadius: c.buttonRadius,
                    backgroundColor: isSelected ? c.primary : c.paper,
                    borderColor: isSelected ? c.primary : c.line,
                  }]}
                >
                  <Text numberOfLines={1} style={[type.label, { color: fg, fontWeight: isSelected ? '600' : '500' }]}>
                    {d.name.slice(0, 3)}
                  </Text>
                  <Text style={[type.label, type.mono, { color: isSelected ? fg : c.muted }]}>
                    {d.lessons.length}
                  </Text>
                </Pressable>
              </View>
            );
          })}
        </ScrollView>
      </Entrance>
      <Section
        title={`${active.name} · ${countLabel}`}
        key={active.weekday}
        revisions={active.lessons}
        rows={active.lessons.length ? lessonRows(active.lessons, next) : [<Copy key="empty" muted>No lessons scheduled.</Copy>]}
      />
    </>
  );
}
export function FeesRouter({ rib, home }: { rib: Portal; home: Home }) {
  const c = useTheme();
  const today = rib.clock().day;
  const dues = home.fees_due ?? [];
  const amount = total(dues);
  const busyRef = useRef(false);
  const [busyNumber, setBusyNumber] = useState<number | null>(null);
  const [pdfError, setPdfError] = useState('');
  const [readyNumber, setReadyNumber] = useState<number | null>(null);

  async function shareFee(d: Due) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusyNumber(d.number);
    setPdfError('');
    setReadyNumber(null);
    try {
      const html = buildReceiptHtml({
        business: rib.profile.business,
        title: 'Fee statement',
        number: d.number,
        date: 'Due ' + rib.date(d.due_on),
        lines: [{ label: d.title, amount: rib.money(d.amount) }],
        total: rib.money(d.amount),
        footer: [rib.profile.name, d.amount > 0 && d.due_on < today ? 'Overdue' : undefined].filter(Boolean).join(' · ') || undefined,
      });
      await shareReceipt(html, `fee-${d.number}.pdf`);
      setReadyNumber(d.number);
    } catch (e) {
      setPdfError(e instanceof Error && e.message ? e.message : 'Could not share fee statement.');
    } finally {
      busyRef.current = false;
      setBusyNumber(null);
    }
  }

  return (
    <>
      {!dues.length && !home.fee_schedules?.length && <EmptyState text="No fees to show." />}
      {dues.length > 0 && (
        <Entrance>
          <Card>
            <Copy heading>Fees due</Copy>
            <HeroFigure value={<CountUp amount={amount} format={rib.money} />} accessibilityLabel={rib.money(amount) + ' due'} />
            <Copy muted>Pay at school office</Copy>
            {dues.map((d) => (
              <Entrance key={d.number}>
                <RefreshRow revision={d}>
                  <View style={[styles.feeRow, { borderTopColor: c.line }]}>
                    <LedgerRow
                      title={d.title}
                      meta={'#' + d.number + ' · Due ' + rib.date(d.due_on)}
                      amount={rib.money(d.amount)}
                      chip={d.amount > 0 && d.due_on < today ? 'Overdue' : undefined}
                      chipColor={c.danger}
                    />
                    <View style={styles.inline}>
                      <Action compact label="Share PDF" loading={busyNumber === d.number} disabled={busyNumber !== null} onPress={() => void shareFee(d)} />
                      {readyNumber === d.number ? <Text accessibilityLiveRegion="polite" style={[type.label, { color: c.success }]}>✓ PDF ready</Text> : null}
                    </View>
                  </View>
                </RefreshRow>
              </Entrance>
            ))}
            <Notice text={pdfError} />
          </Card>
        </Entrance>
      )}
      <Section
        title="Fee schedules"
        revisions={home.fee_schedules}
        rows={home.fee_schedules?.map((f) => (
          <View key={f.title + '/' + f.next_due_on}>
            <Copy>{f.title} · {rib.money(f.amount)}</Copy>
            <Copy muted>Next due {rib.date(f.next_due_on)} · Every {f.every_months === 1 ? 'month' : f.every_months + ' months'}</Copy>
          </View>
        ))}
      />
    </>
  );
}

const dayMs = 86400000;
const weekDate = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' });
type Attendance = NonNullable<Home['attendance']>;
type ExamMark = NonNullable<Home['exam_marks']>[number];

function AttendanceCard({ rib, attendance, today }: { rib: Portal; attendance: Attendance; today: string }) {
  const c = useTheme();
  const [calendar, setCalendar] = useState(false);
  const start = new Date(Date.parse(today) - 29 * dayMs).toISOString().slice(0, 10);
  const records = new Map(attendance.days.filter((d) => d.on_date >= start && d.on_date <= today).map((d) => [d.on_date, d.status]));
  const colors = {
    present: c.dark ? school.tint : school.accent,
    late: pastels[c.dark ? 'dark' : 'light'].ink[5],
    absent: c.danger,
    leave: c.muted,
  };
  const weeks = new Map<string, { attended: number; recorded: number }>();
  for (const [day, status] of records) {
    const monday = new Date(Date.parse(day) - ((new Date(day).getUTCDay() + 6) % 7) * dayMs).toISOString().slice(0, 10);
    const week = weeks.get(monday) ?? { attended: 0, recorded: 0 };
    week.recorded++;
    if (status === 'present' || status === 'late') week.attended++;
    weeks.set(monday, week);
  }
  const points = [...weeks].sort(([a], [b]) => a.localeCompare(b)).map(([day, week]) => ({
    label: weekDate.format(new Date(day)),
    value: 100 * week.attended / week.recorded,
  }));
  return (
    <Entrance><Card>
      <View style={styles.inline}>
        <View style={styles.body}><Copy heading>Attendance trend</Copy></View>
        <PeriodPill label={calendar ? '30-Day Calendar' : 'Weekly %'}
          accessibilityLabel={calendar ? 'Show weekly attendance' : 'Show 30-day attendance calendar'}
          onPress={() => setCalendar((show) => !show)} />
      </View>
      {calendar ? (
        <>
          <Copy muted>Last 30 days · {records.size} recorded {records.size === 1 ? 'day' : 'days'}</Copy>
          <View style={styles.calendar}>
            {Array.from({ length: 30 }, (_, i) => {
              const day = new Date(Date.parse(start) + i * dayMs).toISOString().slice(0, 10);
              const status = records.get(day);
              return (
                <View key={day} style={styles.dayDot} accessible accessibilityLabel={rib.date(day) + ', ' + (status ?? 'unrecorded')}>
                  <View style={[styles.dot, {
                    backgroundColor: status ? colors[status] : c.tile,
                    borderColor: day === today ? c.ink : c.line,
                    borderWidth: day === today ? 2 : 1,
                  }]} />
                </View>
              );
            })}
          </View>
          <View style={styles.legend}>
            {Object.entries(colors).map(([status, color]) => (
              <View key={status} style={styles.inline}>
                <View style={[styles.legendDot, { backgroundColor: color }]} />
                <Copy muted>{status}</Copy>
              </View>
            ))}
          </View>
        </>
      ) : points.length ? (
        <>
          <Copy muted>Weeks with recorded attendance</Copy>
          <TrendAreaChart bare points={points} formatValue={percent} />
        </>
      ) : <Copy muted>No weekly attendance recorded.</Copy>}
    </Card></Entrance>
  );
}

function markDetails(mark: ExamMark) {
  if (mark.absent) return 'Absent';
  if (mark.marks === null) return 'Unmarked';
  return mark.marks + ' / ' + mark.max_marks;
}

function markResult({ absent, marks, max_marks, pass_marks }: ExamMark) {
  if (absent || marks === null || max_marks <= 0) return undefined;
  return marks >= pass_marks ? 'Pass' : 'Below pass mark';
}

function ExamMarks({ marks }: { marks: ExamMark[] }) {
  const c = useTheme();
  const { fontScale } = useWindowDimensions();
  const [plotWidth, setPlotWidth] = useState(0);
  const exam = marks[0].exam;
  const latest = marks.filter((mark) => mark.exam === exam);
  const bars = latest.map((mark, index) => {
    const { marks: earned, max_marks: max, absent } = mark;
    const scored = !absent && earned !== null && max > 0;
    const value = scored ? Math.min(1, Math.max(0, earned / max)) : 0;
    const figure = markDetails(mark);
    const caption = [mark.subject, scored ? percent(value * 100) : undefined, markResult(mark), 'Pass mark ' + mark.pass_marks].filter(Boolean).join(' · ');
    return { key: String(index), label: mark.subject, value, figure, caption, accessibilityLabel: figure + ', ' + caption };
  });
  const column = Math.max(0, (plotWidth - (bars.length - 1) * space.sm) / bars.length);
  const lineWidth = Math.min(column, 36);
  const edge = c.dark ? 1 : 0;
  return (
    <>
      <View>
        <SoftBarChart title={'Latest exam · ' + exam} bars={bars} />
        {/* Match SoftBarChart's plot area and use its scale floor of 1 for score ratios. */}
        <View pointerEvents="none" aria-hidden style={[styles.passPlot, {
          left: space.lg + edge, right: space.lg + edge, bottom: space.lg + edge + 6 + 14 * fontScale,
        }]}
          onLayout={(event) => setPlotWidth(event.nativeEvent.layout.width)}>
          {column > 0 ? (
            <Svg width={plotWidth} height={96}>
              {latest.map((mark, i) => {
                if (mark.max_marks <= 0) return null;
                const y = Math.min(95.5, 96 - Math.min(92, Math.max(0, 92 * mark.pass_marks / mark.max_marks)));
                const x = i * (column + space.sm) + (column - lineWidth) / 2;
                return <Line key={i} x1={x} x2={x + lineWidth} y1={y} y2={y} stroke={c.muted} strokeWidth={1} strokeDasharray="3 3" />;
              })}
            </Svg>
          ) : null}
        </View>
      </View>
      <Section title="Earlier marks" rows={marks.filter((mark) => mark.exam !== exam).map((mark, i) => (
        <View key={mark.exam + '/' + mark.subject + '/' + i}>
          <Copy heading>{mark.subject}</Copy>
        <Copy muted>{[mark.exam, markDetails(mark), markResult(mark)].filter(Boolean).join(' · ')}</Copy>
        </View>
      ))} />
    </>
  );
}

export function SchoolHome({ rib, home, timetable, fees }: { rib: Portal; home: Home; fees: () => void; timetable: () => void }) {
  const clock = rib.clock();
  const today = new Date(clock.day).getUTCDay() || 7;
  const week = home.timetable_week ?? [];
  const lessons = [...(home.timetable_today?.length ? home.timetable_today : week.filter((lesson) => lesson.weekday === today))].sort(byTime);
  const nextToday = lessons.find((lesson) => lesson.starts_at.slice(0, 5) >= clock.time);
  let next = nextToday;
  for (let offset = 1; !next && offset <= 7; offset++) {
    const weekday = ((today - 1 + offset) % 7) + 1;
    next = week.filter((lesson) => lesson.weekday === weekday).sort(byTime)[0];
  }
  const attendance = home.attendance;
  const recorded = new Set(attendance?.days.filter((day) => day.on_date <= clock.day && dayDiff(clock.day, day.on_date) < 30).map((day) => day.on_date)).size;
  const amount = total(home.fees_due ?? []);
  return (
    <>
      {next ? (
        <Entrance><Card band>
          <Copy muted>{nextToday ? 'Next lesson · Today' : 'Next lesson · ' + weekdays[next.weekday - 1]}</Copy>
          <Copy heading>{next.subject}</Copy>
          <Copy>{next.starts_at.slice(0, 5)}–{next.ends_at.slice(0, 5)}</Copy>
          {next.teacher || next.room ? <Copy muted>{[next.teacher, next.room && 'Room ' + next.room].filter(Boolean).join(' · ')}</Copy> : null}
          <Action primary label="Full timetable" onPress={timetable} />
        </Card></Entrance>
      ) : null}
      <Figures items={[
        { label: 'Attendance', icon: CalendarDays,
          value: recorded > 0 && attendance ? <CountUp amount={attendance.pct} format={percent} /> : '—',
          a11yValue: recorded > 0 && attendance ? percent(attendance.pct) : 'No attendance recorded',
          caption: recorded + (recorded === 1 ? ' recorded day' : ' recorded days'),
          detail: recorded > 0 && attendance ? attendance.days.map((day) => <Copy key={day.on_date}>{rib.date(day.on_date)} · {day.status}</Copy>) : undefined },
        { label: 'Fees due', value: <CountUp amount={amount} format={rib.shortMoney} />, a11yValue: rib.money(amount),
          caption: 'Pay at school office', open: fees },
      ]} />
      {attendance ? <AttendanceCard rib={rib} attendance={attendance} today={clock.day} /> : null}
      {home.exam_marks?.length ? <ExamMarks key={home.exam_marks[0].exam} marks={home.exam_marks} /> : null}
      <Section title="Today’s lessons" revisions={lessons}
        rows={next && !lessons.length ? [<Copy key="empty" muted>No lessons scheduled today.</Copy>] : lessonRows(lessons, nextToday)} />
      {home.fees_due?.length || home.fee_schedules?.length ? <FeesRouter rib={rib} home={home} /> : null}
      {week.length > 0 && (
        <Entrance><Pressable onPress={timetable} accessibilityRole="button"><Card>
          <Copy heading>Week at a glance</Copy>
          <View style={styles.inline}>
            {weekdays.map((name, i) => {
              const count = week.filter((lesson) => lesson.weekday === i + 1).length;
              return i >= 5 && count === 0 ? null : (
                <View key={name} style={styles.daySummary}>
                  <Copy muted>{name.slice(0, 3)}</Copy><Copy heading>{count}</Copy>
                </View>
              );
            })}
          </View>
          <Copy muted>Lessons per day</Copy>
        </Card></Pressable></Entrance>
      )}
      {!next && !lessons.length && !home.fee_schedules?.length && !attendance && !home.fees_due?.length && !home.exam_marks?.length && (
        <EmptyState text="No school updates today." action={<Action compact label="View timetable" onPress={timetable} />} />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1 },
  inline: { flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap' },
  lesson: { borderRadius: space.sm, borderCurve: 'continuous', borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: space.md, paddingVertical: space.sm, gap: space.xs },
  feeRow: { borderTopWidth: StyleSheet.hairlineWidth, paddingBottom: space.sm },
  dayStrip: { flexGrow: 1, gap: space.xs },
  daySlot: { flex: 1, minWidth: 44 },
  dayPill: { minHeight: 48, paddingVertical: space.sm, paddingHorizontal: space.xs, alignItems: 'center',
    justifyContent: 'center', borderWidth: StyleSheet.hairlineWidth, borderCurve: 'continuous' },
  daySummary: { flex: 1, alignItems: 'center', gap: space.xs },
  calendar: { flexDirection: 'row', flexWrap: 'wrap', rowGap: space.sm },
  dayDot: { width: '10%', alignItems: 'center' },
  dot: { width: 16, height: 16, borderRadius: 8 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  passPlot: { position: 'absolute', height: 96 },
});
