/** School: Home, timetable and fees. */
import { useRef, useState } from 'react';
import { Download } from 'lucide-react-native';
import { Entrance, CountUp, RefreshRow } from '../../../motion';
import { ActivityIndicator, View } from 'react-native';
import { Text } from '../../../text';
import type { Due, Home, Lesson } from '../../../lib/portal';
import { buildReceiptHtml, shareReceipt } from '../../../lib/receipt';
import { Action, EmptyState, Pressable, Card, Copy, Notice } from '../../../ui';
import { inkOn, shadow, type, useTheme } from '../../../theme';
import { Banner, Figures, Section } from '../view';
import { pastels, verticalConfig } from '../../../verticals';
import { type Portal } from '../interactor';
import { total } from './shared';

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
function lessonRows(lessons: Lesson[], next?: Lesson) {
  return lessons.map((l) => <LessonRow key={[l.weekday, l.starts_at, l.subject].join('/')} lesson={l} highlight={l === next} />);
}
export function TimetableRouter({ rib, home }: { rib: Portal; home: Home }) {
  const c = useTheme();
  const clock = rib.clock();
  const today = new Date(clock.day).getUTCDay() || 7;
  const [picked, setPicked] = useState<number | null>(null);
  const week = home.timetable_week ?? [];
  if (!week.length) return <EmptyState text="No timetable available." />;
  const days = weekdays
    .map((name, i) => ({
      weekday: i + 1,
      name,
      lessons: week.filter((l) => l.weekday === i + 1).sort(byTime),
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
        <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: 4 }}>
          {days.map((d) => {
            const isSelected = d.weekday === active.weekday;
            const fg = isSelected ? inkOn(c.primary) : c.ink;
            return (
              <View key={d.weekday} style={{ flex: 1 }}>
                <Pressable
                  accessibilityRole="tab"
                  aria-selected={isSelected}
                  accessibilityState={{ selected: isSelected }}
                  accessibilityLabel={`${d.name}, ${d.lessons.length} ${d.lessons.length === 1 ? 'lesson' : 'lessons'}`}
                  onPress={() => setPicked(d.weekday)}
                  style={[
                    {
                      minHeight: 48,
                      paddingVertical: 8,
                      paddingHorizontal: 4,
                      borderRadius: c.buttonRadius,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: isSelected ? c.primary : c.paper,
                    },
                    c.dark ? { borderWidth: isSelected ? 0 : 1, borderColor: c.line } : !isSelected && shadow,
                  ]}
                >
                  <Text numberOfLines={1} style={[type.label, { color: fg, fontWeight: isSelected ? '600' : '500' }]}>
                    {d.name.slice(0, 3)}
                  </Text>
                  <Text style={[type.mono, { fontSize: 11, lineHeight: 14, fontWeight: '500', color: isSelected ? fg : c.muted }]}>
                    {d.lessons.length}
                  </Text>
                </Pressable>
              </View>
            );
          })}
        </View>
      </Entrance>
      <Section
        title={`${active.name} · ${countLabel}`}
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
  const busyRef = useRef(false);
  const [busyNumber, setBusyNumber] = useState<number | null>(null);
  const [pdfError, setPdfError] = useState('');

  async function shareFee(d: Due) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusyNumber(d.number);
    setPdfError('');
    try {
      const html = buildReceiptHtml({
        business: rib.profile.business,
        title: 'Fee statement',
        number: d.number,
        date: 'Due ' + rib.date(d.due_on),
        lines: [{ label: d.title, amount: rib.money(d.amount) }],
        total: rib.money(d.amount),
        footer: [rib.profile.name, d.due_on < today ? 'Overdue' : undefined].filter(Boolean).join(' · ') || undefined,
      });
      await shareReceipt(html, `fee-${d.number}.pdf`);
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
      {!!dues.length && (
        <Entrance>
          <Card>
            <Copy heading>Fees due</Copy>
            <Text style={[type.mono, { fontSize: 16, lineHeight: 22, fontWeight: '600', color: c.dark ? school.tint : school.accent }]}>
              {rib.money(total(dues))} due
            </Text>
            {dues.map((d) => {
              const overdue = d.due_on < today;
              const busy = busyNumber === d.number;
              return (
                <Entrance key={d.number}>
                  <RefreshRow revision={d}>
                    <View style={{ paddingTop: 8, flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
                      <View style={{ flex: 1, gap: 2 }}>
                        <Copy>
                          {d.title} · {rib.money(d.amount)}
                        </Copy>
                        <Copy muted>
                          #{d.number}
                          {overdue ? ' · Due ' + rib.date(d.due_on) : ''}
                        </Copy>
                      </View>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <View
                          style={{
                            paddingHorizontal: 10,
                            paddingVertical: 4,
                            borderRadius: c.buttonRadius,
                            backgroundColor: overdue ? c.danger + '1f' : c.tile,
                          }}
                        >
                          <Text style={[type.label, type.mono, { fontSize: 12, lineHeight: 16, color: overdue ? c.danger : c.muted }]}>
                            {overdue ? 'Overdue' : 'Due ' + rib.date(d.due_on)}
                          </Text>
                        </View>
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={'Share PDF statement for ' + d.title + ', #' + d.number}
                          accessibilityState={{ busy, disabled: busyNumber !== null }}
                          disabled={busyNumber !== null}
                          hitSlop={6}
                          onPress={() => void shareFee(d)}
                          style={{
                            minHeight: 32,
                            paddingHorizontal: 10,
                            borderRadius: c.buttonRadius,
                            flexDirection: 'row',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 4,
                            backgroundColor: c.tile,
                            borderWidth: c.dark ? 1 : 0,
                            borderColor: c.line,
                            opacity: busy ? 0.7 : 1,
                          }}
                        >
                          {busy ? (
                            <ActivityIndicator size="small" color={c.ink} />
                          ) : (
                            <Download size={13} color={c.ink} strokeWidth={2.2} />
                          )}
                          <Text style={[type.label, { fontSize: 12, lineHeight: 16, fontWeight: '600', color: c.ink }]}>PDF</Text>
                        </Pressable>
                      </View>
                    </View>
                  </RefreshRow>
                </Entrance>
              );
            })}
            <Notice text={pdfError} />
          </Card>
        </Entrance>
      )}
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
    present: c.dark ? school.tint : school.accent,
    late: pastels[c.dark ? 'dark' : 'light'].ink[5],
    absent: c.danger,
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
