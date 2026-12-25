/** School: Home, timetable and fees. */
import { useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ChevronDown, ChevronRight } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Entrance, CountUp, RefreshRow } from '../../../motion';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import Svg, { Line } from 'react-native-svg';
import { Text } from '../../../text';
import { SolidBook, SolidCalendar, SolidWallet } from '../../../solid-icons';
import { message } from '../../../lib/api';
import type { Due, Home, Homework, Lesson } from '../../../lib/portal';
import { buildReceiptHtml, sharedLabel, shareLabel, shareReceipt } from '../../../lib/receipt';
import { Action, EmptyState, Pressable, Card, Checkbox, Copy, DetailSheet, HeroFigure, LedgerRow, ListPage, Notice, PeriodPill, SectionLink } from '../../../ui';
import { hiddenFigure, space, type, useBalanceHidden, useTheme } from '../../../theme';
import { showToast } from '../../../toast';
import { RequestActions } from '../../customer-notifications/router';
import { Figures, Section } from '../view';
import { type Portal } from '../interactor';
import { dueText, lessonsOn, shortDay, total } from './shared';
import { SoftBarChart, TrendAreaChart } from './chart';
import { BusinessArt } from './art';
import { PayDue, payable } from './pay';
import { Deck, DeckPill, type DeckCard } from './deck';

const percent = (value: number) => Number(value.toFixed(1)) + '%';
const weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const byTime = (a: Lesson, b: Lesson) => a.starts_at.localeCompare(b.starts_at);
const lessonKey = (lesson: Lesson) => JSON.stringify([
  lesson.weekday, lesson.starts_at, lesson.ends_at, lesson.subject, lesson.teacher, lesson.room,
]);
function LessonRow({ lesson, highlight }: { lesson: Lesson; highlight: boolean }) {
  const c = useTheme();
  const meta = [lesson.teacher, lesson.room].filter(Boolean).join(' · ');
  return (
    <View
      accessible
      accessibilityLabel={[highlight ? 'Next lesson' : undefined, lesson.subject,
        lesson.starts_at.slice(0, 5) + ' to ' + lesson.ends_at.slice(0, 5), meta || undefined].filter(Boolean).join(', ')}
      style={[styles.lesson, {
        backgroundColor: highlight ? c.cta : c.paper,
        ...(highlight ? null : c.edge), borderRadius: c.cardRadius,
      }]}
    >
      <View style={styles.lessonTime}>
        <Text style={[type.mono, styles.lessonStart, { color: highlight ? c.ctaInk : c.ink }]}>
          {lesson.starts_at.slice(0, 5)}
        </Text>
        <Text style={[type.caption, type.mono, { color: highlight ? c.ctaInk : c.muted }]}>{lesson.ends_at.slice(0, 5)}</Text>
      </View>
      <View style={[styles.lessonRule, { backgroundColor: highlight ? c.ctaInk + '80' : c.line }]} />
      <View style={styles.body}>
        <Text style={[type.mono, c.heading, { color: highlight ? c.ctaInk : c.ink }]}>{lesson.subject}</Text>
        {meta ? <Text style={[type.text, type.mono, { color: highlight ? c.ctaInk : c.muted }]}>{meta}</Text> : null}
      </View>
      {highlight ? (
        <View style={[styles.pill, { backgroundColor: c.ctaInk }]}>
          <Text style={[type.label, { color: c.cta, fontWeight: '700' }]}>Next</Text>
        </View>
      ) : null}
    </View>
  );
}
function lessonRows(lessons: Lesson[], next?: Lesson) {
  return lessons.map((l) => <LessonRow key={lessonKey(l)} lesson={l} highlight={l === next} />);
}
export function TimetableRouter({ rib, home, day = null }: { rib: Portal; home: Home; day?: number | null }) {
  const c = useTheme();
  const clock = rib.clock();
  const today = new Date(clock.day).getUTCDay() || 7;
  const [picked, setPicked] = useState(day);
  const week = home.timetable_week ?? [];
  if (!week.length && !home.timetable_today?.length) return <EmptyState text="No timetable available." />;
  const days = weekdays
    .map((name, i) => ({
      weekday: i + 1,
      name,
      lessons: (i + 1 === today ? [...lessonsOn(home, today)] : week.filter((l) => l.weekday === i + 1)).sort(byTime),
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
            const fg = isSelected ? '#111111' : c.ink;
            const isToday = d.weekday === today;
            return (
              <View key={d.weekday} style={styles.daySlot}>
                <Pressable
                  accessibilityRole="tab"
                  aria-selected={isSelected}
                  accessibilityState={{ selected: isSelected }}
                  accessibilityLabel={`${d.name}${isToday ? ', today' : ''}, ${d.lessons.length} ${d.lessons.length === 1 ? 'lesson' : 'lessons'}`}
                  onPress={() => setPicked(d.weekday)}
                  style={[styles.dayCell, {
                    backgroundColor: isSelected ? '#ff6b3d' : d.lessons.length ? c.chip : c.paper, borderWidth: isSelected || d.lessons.length ? 0 : 1,
                    borderColor: isSelected || isToday ? c.primary : c.line,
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
      <Entrance key={active.weekday}>
        <Copy heading>{active.name} · {countLabel}</Copy>
        <View style={styles.stack}>
          {active.lessons.length ? lessonRows(active.lessons, next) : (
            <Card><Copy muted>No lessons scheduled.</Copy></Card>
          )}
        </View>
      </Entrance>
    </>
  );
}
export function FeesRouter({ rib, home }: { rib: Portal; home: Home }) {
  const c = useTheme();
  const hidden = useBalanceHidden();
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
            <HeroFigure hidden={hidden} value={<CountUp amount={amount} format={rib.money} />} accessibilityLabel={hidden ? 'Balance hidden' : rib.money(amount) + ' due'} />
            <Copy muted>{(home.online_payment_available ? 'Pay online or at the ' : 'Pay at the ') + rib.config.desk}</Copy>
            <View aria-hidden style={styles.perforation}>
              <Svg width="100%" height={2}><Line x1={0} y1={1} x2="100%" y2={1} stroke={c.line} strokeWidth={1.5} strokeDasharray="5 5" /></Svg>
            </View>
            {dues.map((d) => (
              <Entrance key={d.number}>
                <RefreshRow revision={d}>
                  <LedgerRow
                    title={d.title}
                    meta={'#' + d.number + ' · ' + dueText(rib, d.due_on)}
                    amount={hidden ? hiddenFigure : rib.money(d.amount)}
                    chip={d.amount > 0 && d.due_on < today ? (
                      <View style={[styles.pill, { backgroundColor: c.danger + '1a', borderColor: c.danger + '40' }]}>
                        <Text style={[type.label, { color: c.danger, fontWeight: '600' }]}>Overdue</Text>
                      </View>
                    ) : undefined}
                    footer={<>
                      {home.online_payment_available && payable(d) ? <PayDue rib={rib} due={d} /> : null}
                      <Action compact label={shareLabel} loading={busyNumber === d.number} disabled={busyNumber !== null} onPress={() => void shareFee(d)} />
                      {readyNumber === d.number ? <Text accessibilityLiveRegion="polite" style={[type.label, { color: c.success }]}>✓ {sharedLabel}</Text> : null}
                    </>}
                  />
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
          <LedgerRow key={f.title + '/' + f.next_due_on}
            icon={<SolidWallet size={18} color={c.chipInk} />} iconBg={c.chip}
            title={f.title}
            meta={'Next due ' + rib.date(f.next_due_on) + ' · Every ' + (f.every_months === 1 ? 'month' : f.every_months + ' months')}
            amount={hidden ? hiddenFigure : rib.money(f.amount)} />
        ))}
      />
    </>
  );
}

const dayMs = 86400000;
type AttendanceDay = NonNullable<Home['attendance']>['days'][number];
const weekdayOf = (day: string) => new Date(day).getUTCDay() || 7;
/** Marks on days the class has lessons; without a timetable, every mark. */
function schoolDays(home: Home, today: string) {
  const lessonDays = new Set(home.timetable_week?.map(lesson => lesson.weekday));
  return (home.attendance?.days ?? []).filter(day => day.on_date <= today && (!lessonDays.size || lessonDays.has(weekdayOf(day.on_date))));
}
/** Days attended out of the days the child was expected: leave counts neither way. */
function attendedPercent(days: AttendanceDay[]) {
  const expected = days.filter(day => day.status !== 'leave');
  return expected.length ? 100 * expected.filter(day => day.status !== 'absent').length / expected.length : null;
}
const attendanceLabels: Record<string, string> = { present: 'Present', late: 'Late', absent: 'Absent', leave: 'On leave' };
type ExamMark = NonNullable<Home['exam_marks']>[number];

function AttendanceCard({ rib, days, today }: { rib: Portal; days: AttendanceDay[]; today: string }) {
  const c = useTheme();
  const [calendar, setCalendar] = useState(false);
  const start = new Date(Date.parse(today) - 29 * dayMs).toISOString().slice(0, 10);
  const records = new Map(days.map((d) => [d.on_date, d.status]));
  const recentDays = [...records.keys()].filter(day => day >= start).length;
  const colors = {
    present: c.success,
    late: c.primary,
    absent: c.danger,
    leave: c.subtle,
  };
  const weeks = new Map<string, AttendanceDay[]>();
  for (const record of days) {
    const day = record.on_date;
    const monday = new Date(Date.parse(day) - ((new Date(day).getUTCDay() + 6) % 7) * dayMs).toISOString().slice(0, 10);
    weeks.set(monday, [...(weeks.get(monday) ?? []), record]);
  }
  const points = [...weeks].sort(([a], [b]) => a.localeCompare(b)).flatMap(([day, week]) => {
    const value = attendedPercent(week);
    return value === null ? [] : [{ label: shortDay.format(new Date(day)), value }];
  });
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
          <Copy muted>Last 30 days · {recentDays} school {recentDays === 1 ? 'day' : 'days'} marked</Copy>
          <View style={styles.calendar}>
            {Array.from({ length: 30 }, (_, i) => {
              const day = new Date(Date.parse(start) + i * dayMs).toISOString().slice(0, 10);
              const status = records.get(day);
              return (
                <View key={day} style={styles.dayDot} accessible accessibilityLabel={rib.date(day) + ', ' + (status ? attendanceLabels[status] : 'Not recorded')}>
                  <View style={[styles.dot, {
                    backgroundColor: status ? colors[status] : c.tile,
                    borderColor: day === today ? c.primary : c.line,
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
                <Copy muted>{attendanceLabels[status]}</Copy>
              </View>
            ))}
          </View>
        </>
      ) : points.length ? (
        <>
          <Copy muted>School days attended. Leave isn’t counted.</Copy>
          <TrendAreaChart bare points={points} formatValue={percent} lowerIsBetter={false} />
        </>
      ) : <Copy muted>No weekly attendance recorded.</Copy>}
    </Card></Entrance>
  );
}

function markDetails(mark: ExamMark) {
  if (mark.absent) return 'Absent';
  if (mark.marks === null) return 'Not marked yet';
  return mark.marks + ' / ' + mark.max_marks;
}

function markResult({ absent, marks, max_marks, pass_marks }: ExamMark) {
  if (absent || marks === null || max_marks <= 0) return undefined;
  return marks >= pass_marks ? 'Pass' : 'Below pass mark';
}

/** Some schools name an exam with only a code ("QA1665083"), which tells a parent nothing: show its subjects instead. */
function examName(marks: ExamMark[], exam: string) {
  if (!/^[a-z]*[-_]?\d{5,}$/i.test(exam.trim())) return exam;
  const subjects = [...new Set(marks.filter(mark => mark.exam === exam).map(mark => mark.subject))];
  return subjects.length > 2 ? subjects.length + ' subjects' : subjects.join(' and ');
}

function ExamMarks({ marks }: { marks: ExamMark[] }) {
  const exam = marks[0].exam;
  const latest = marks.filter((mark) => mark.exam === exam);
  const title = 'Latest exam · ' + examName(marks, exam);
  const bars = latest.map((mark, index) => {
    const { marks: earned, max_marks: max, absent } = mark;
    const scored = !absent && earned !== null && max > 0;
    const value = scored ? Math.min(1, Math.max(0, earned / max)) : 0;
    const figure = markDetails(mark);
    const caption = [mark.subject, scored ? percent(value * 100) : undefined, markResult(mark), 'Pass mark ' + mark.pass_marks].filter(Boolean).join(' · ');
    return { key: String(index), label: mark.subject, value, figure, caption, accessibilityLabel: figure + ', ' + caption,
      threshold: max > 0 ? mark.pass_marks / max : undefined };
  });
  return (
    <>
      {latest.some(mark => !mark.absent && mark.marks !== null) ? <SoftBarChart title={title} bars={bars} scaleMax={1} /> :
        <Section title={title} rows={latest.map(mark => <LedgerRow key={mark.subject} title={mark.subject} amount={markDetails(mark)} />)} />}
      <Section title="Earlier marks" rows={marks.filter((mark) => mark.exam !== exam).map((mark, i) => (
        <LedgerRow key={mark.exam + '/' + mark.subject + '/' + i}
          title={mark.subject}
          meta={[examName(marks, mark.exam), markResult(mark)].filter(Boolean).join(' · ')}
          amount={markDetails(mark)} />
      ))} />
    </>
  );
}

function HomeworkCard({ rib, homework, today }: { rib: Portal; homework: Homework[]; today: string }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const client = useQueryClient();
  const homeKey = ['portal', rib.profile.person_id, 'home'];
  const [selected, setSelected] = useState<string | null>(null);
  const [showDone, setShowDone] = useState(false);
  const saving = useRef(false);
  const change = useMutation({
    mutationFn: ({ id, done }: { id: string; done: boolean }) => rib.setHomeworkDone(id, done),
    onSuccess: async ({ done }, { id }) => {
      await client.cancelQueries({ queryKey: homeKey, exact: true });
      client.setQueryData<Home>(homeKey, data => data && ({
        ...data, homework: data.homework?.map(item => item.id === id ? { ...item, done } : item),
      }));
      void client.invalidateQueries({ queryKey: homeKey, exact: true });
      showToast(done ? 'Homework marked done' : 'Homework marked to do');
    },
    onSettled: () => { saving.current = false; },
  });
  const toggle = (id: string, done: boolean) => {
    if (saving.current) return;
    saving.current = true;
    change.mutate({ id, done });
  };
  const date = new Date(today);
  date.setUTCDate(date.getUTCDate() + (7 - (date.getUTCDay() || 7)));
  const weekEnd = date.toISOString().slice(0, 10);
  const groups = { Overdue: [] as Homework[], Today: [] as Homework[], 'This week': [] as Homework[], Later: [] as Homework[], Done: [] as Homework[] };
  const pending = change.isPending ? change.variables : undefined;
  for (const item of homework) {
    const done = pending?.id === item.id ? pending.done : item.done;
    const group = done ? 'Done' : item.due_on < today ? 'Overdue' : item.due_on === today ? 'Today' : item.due_on <= weekEnd ? 'This week' : 'Later';
    groups[group].push(item);
  }
  const active = homework.find(item => item.id === selected);
  const error = change.error ? message(change.error) : '';
  const renderRow = (item: Homework, done: boolean) => <Entrance key={item.id}>
    <View style={[styles.homeworkRow, { borderColor: c.line },
      !done && item.due_on < today && { borderLeftWidth: 3, borderLeftColor: c.danger, paddingLeft: space.sm }]}>
      <Pressable accessibilityRole="button" style={styles.homeworkTitle} onPress={() => setSelected(item.id)}>
        <View style={styles.body}>
          <Copy>{item.title}</Copy>
          <Copy muted>{item.subject} · Due {rib.date(item.due_on)}</Copy>
        </View>
        <ChevronRight size={18} color={c.muted} />
      </Pressable>
      <Checkbox label="Done" accessibilityLabel={'Done, ' + item.title} checked={done} disabled={change.isPending} change={checked => toggle(item.id, checked)} />
    </View>
  </Entrance>;

  return <>
    <Entrance><Card>
      <Copy heading>Homework</Copy>
      {change.isPending ? <ActivityIndicator color={c.ink} accessibilityLabel="Saving homework" style={{ alignSelf: 'flex-start' }} /> : null}
      <Notice text={error} />
      {!homework.length ? <Copy muted>No homework yet.</Copy> : null}
      {Object.entries(groups).map(([label, items]) => items.length ? <View key={label} style={{ gap: space.xs }}>
        {label === 'Done' ? <Pressable accessibilityRole="button" accessibilityState={{ expanded: showDone }}
          style={styles.homeworkTitle} onPress={() => setShowDone(!showDone)}>
          <View style={styles.body}><Copy heading>Done ({items.length})</Copy></View>
          {showDone ? <ChevronDown size={18} color={c.muted} /> : <ChevronRight size={18} color={c.muted} />}
        </Pressable> : <Text accessibilityRole="header" style={[type.label, { color: label === 'Overdue' ? c.danger : c.muted }]}>{label}</Text>}
        {label !== 'Done' || showDone ? items.map(item => renderRow(item, label === 'Done')) : null}
      </View> : null)}
    </Card></Entrance>
    {active ? <DetailSheet close={() => setSelected(null)}>
      <View style={{ flex: 1, paddingBottom: insets.bottom }}><ListPage><Copy heading>Homework</Copy><Card>
        <Copy heading>{active.title}</Copy>
        <Copy muted>{active.subject} · Due {rib.date(active.due_on)}</Copy>
        <Copy>{active.details || 'No extra details.'}</Copy>
      </Card></ListPage></View>
    </DetailSheet> : null}
  </>;
}

export function SchoolHome({ rib, home, timetable, fees }: {
  rib: Portal; home: Home; fees: () => void; timetable: (weekday?: number) => void;
}) {
  const c = useTheme();
  const hidden = useBalanceHidden();
  const clock = rib.clock();
  const today = new Date(clock.day).getUTCDay() || 7;
  const week = home.timetable_week ?? [];
  const lessons = [...lessonsOn(home, today)].sort(byTime);
  const remaining = lessons.filter((lesson) => lesson.starts_at.slice(0, 5) >= clock.time);
  const nextToday = remaining[0];
  let upcoming = remaining;
  for (let offset = 1; !upcoming.length && offset <= 7; offset++) {
    const weekday = ((today - 1 + offset) % 7) + 1;
    upcoming = week.filter((lesson) => lesson.weekday === weekday).sort(byTime);
  }
  const cards: DeckCard[] = [...new Map(upcoming.map(lesson => [lessonKey(lesson), lesson]))].slice(0, 5)
    .map(([id, lesson]) => {
      const status = nextToday ? 'Today' : weekdays[lesson.weekday - 1];
      return {
        id,
        title: lesson.subject,
        icon: SolidBook,
        pill: <DeckPill label={status} />,
        status,
        stops: [
          { caption: lesson.teacher ?? undefined, place: lesson.starts_at.slice(0, 5) + ' – ' + lesson.ends_at.slice(0, 5) },
          { place: lesson.room ? 'Room ' + lesson.room : undefined },
        ],
        plain: true,
        open: () => timetable(lesson.weekday),
        revision: lesson,
      };
    });
  const attendance = home.attendance;
  const recordedDays = schoolDays(home, clock.day);
  const recorded = recordedDays.length;
  const attended = attendedPercent(recordedDays);
  const onLeave = recordedDays.filter(day => day.status === 'leave').length;
  const amount = total(home.fees_due ?? []);
  const nextLesson = upcoming[0];
  const timetableDetail = nextLesson
    ? (nextToday ? 'Next ' : weekdays[nextLesson.weekday - 1].slice(0, 3) + ' ') + nextLesson.starts_at.slice(0, 5) + ' ' + nextLesson.subject
    : lessons.length ? lessons.length + (lessons.length === 1 ? ' lesson today' : ' lessons today') : undefined;
  const firstDue = home.fees_due?.filter(due => due.amount > 0).map(due => due.due_on).sort()[0];
  const feesDetail = !firstDue ? 'All clear' : firstDue < clock.day ? 'Overdue' : dueText(rib, firstDue);
  return (
    <>
      <RequestActions rib={rib} first={[
        { label: 'Timetable', detail: timetableDetail, icon: SolidCalendar, onPress: () => timetable() },
        { label: 'Fees', detail: feesDetail, icon: SolidWallet, onPress: fees },
      ]} />
      <Entrance>
        <View style={[styles.inline, { justifyContent: 'space-between' }]}>
          <Text accessibilityRole="header" style={[c.heading, { color: c.ink }]}>Next lessons</Text>
          <SectionLink label="Full timetable" onPress={() => timetable()} />
        </View>
        {cards.length ? <Deck layout={rib.config.layout} noun="lesson" cards={cards} /> :
          <Card style={styles.inline}>
            <BusinessArt layout={rib.config.layout} width={96} />
            <View style={styles.body}>
              <Copy heading>No upcoming lessons</Copy>
              <Copy muted>No lessons scheduled.</Copy>
            </View>
          </Card>}
      </Entrance>
      <Figures items={[
        { label: 'Attendance', icon: SolidCalendar,
          value: attended !== null ? <CountUp amount={attended} format={percent} /> : '—',
          a11yValue: attended !== null ? percent(attended) : 'No attendance recorded',
          caption: recorded + (recorded === 1 ? ' school day' : ' school days') + (onLeave ? ' · ' + onLeave + ' on leave' : ''),
          detail: recorded > 0 ? recordedDays.map(day => <Copy key={day.on_date}>{rib.date(day.on_date)} · {attendanceLabels[day.status]}</Copy>) : undefined },
        { label: 'Fees due', icon: SolidWallet, value: hidden ? hiddenFigure : <CountUp amount={amount} format={rib.shortMoney} />, a11yValue: hidden ? hiddenFigure : rib.money(amount),
          caption: amount === 0 ? 'All clear' : (home.online_payment_available ? 'Pay online or at the ' : 'Pay at the ') + rib.config.desk, open: fees },
      ]} />
      {attendance ? <AttendanceCard rib={rib} days={recordedDays} today={clock.day} /> : null}
      {home.exam_marks?.length ? <ExamMarks key={home.exam_marks[0].exam} marks={home.exam_marks} /> : null}
      <Section title="Today’s lessons" revisions={lessons}
        rows={upcoming.length && !lessons.length ? [<Copy key="empty" muted>No lessons scheduled today.</Copy>] : lessonRows(lessons, nextToday)} />
      {home.homework ? <HomeworkCard rib={rib} homework={home.homework} today={clock.day} /> : null}
      {week.length > 0 && (
        <Entrance><Pressable onPress={() => timetable()} accessibilityRole="button"
          accessibilityLabel={'Week at a glance, lessons per day, ' + weekdays.map((name, i) =>
            name + ' ' + week.filter((lesson) => lesson.weekday === i + 1).length).join(', ')}>
          <Card>
            <Copy heading>Week at a glance</Copy>
            <View style={styles.strip}>
              {weekdays.map((name, i) => {
                const count = week.filter((lesson) => lesson.weekday === i + 1).length;
                const isToday = i + 1 === today;
                return (
                  <View key={name} accessible={false} style={[styles.weekCell, {
                    backgroundColor: isToday ? '#ff6b3d' : count ? c.chip : c.paper, borderWidth: isToday || count ? 0 : 1,
                    borderColor: isToday ? c.primary : count ? c.chipInk : c.line,
                  }]}>
                    <Text style={[type.caption, { color: isToday ? '#111111' : c.muted, fontWeight: '600' }]}>{name.slice(0, 3)}</Text>
                    <Text style={[type.text, type.mono, { color: isToday ? '#111111' : count ? c.ink : c.subtle, fontWeight: '600' }]}>{count}</Text>
                  </View>
                );
              })}
            </View>
            <Copy muted>Lessons per day</Copy>
          </Card>
        </Pressable></Entrance>
      )}
      {!upcoming.length && !lessons.length && !home.fee_schedules?.length && !attendance && !home.fees_due?.length && !home.exam_marks?.length && !home.homework && (
        <EmptyState text="No school updates today." action={<Action compact label="View timetable" onPress={() => timetable()} />} />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, gap: 2 },
  stack: { gap: space.sm, marginTop: space.sm },
  homeworkRow: { borderTopWidth: 1 },
  homeworkTitle: { flexDirection: 'row', gap: space.sm, alignItems: 'center', minHeight: 44, paddingVertical: space.xs },
  inline: { flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap' },
  pill: { alignSelf: 'flex-start', borderWidth: 0, borderRadius: 999, paddingHorizontal: space.sm, paddingVertical: 2 },
  lesson: { flexDirection: 'row', alignItems: 'center', gap: space.md, borderWidth: 0, borderCurve: 'continuous',
    paddingHorizontal: space.md, paddingVertical: space.sm, minHeight: 60 },
  lessonTime: { width: 52, gap: 2 },
  lessonStart: { fontSize: 17, lineHeight: 22, fontWeight: '600' },
  lessonRule: { width: 1, alignSelf: 'stretch' },
  perforation: { height: 2, marginVertical: space.xs },
  dayStrip: { flexGrow: 1, gap: space.xs },
  daySlot: { flex: 1, minWidth: 44 },
  dayCell: { minHeight: 56, paddingVertical: space.sm, paddingHorizontal: space.xs, alignItems: 'center',
    justifyContent: 'center', borderWidth: 0, borderRadius: 12, borderCurve: 'continuous', gap: 2 },
  strip: { flexDirection: 'row', gap: space.xs },
  weekCell: { flex: 1, minHeight: 56, borderWidth: 0, borderRadius: 12, borderCurve: 'continuous',
    alignItems: 'center', justifyContent: 'center', paddingVertical: space.xs, gap: 2 },
  calendar: { flexDirection: 'row', flexWrap: 'wrap', rowGap: space.sm },
  dayDot: { width: '10%', alignItems: 'center' },
  dot: { width: 16, height: 16, borderRadius: 8 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
});
