/** Hospital: Home. */
import { memo, useMemo, useRef, useState } from 'react';
import { Check } from 'lucide-react-native';
import { Entrance, CountUp, RefreshRow } from '../../../motion';
import { StyleSheet, View } from 'react-native';
import { Text } from '../../../text';
import { SolidBed, SolidPill, SolidReceipt } from '../../../solid-icons';
import type { Home } from '../../../lib/portal';
import { buildReceiptHtml, pdfLabel, shareReceipt, type ReceiptLine } from '../../../lib/receipt';
import { Action, Card, Copy, DateGroupCard, HeroFigure, LedgerRow, Notice } from '../../../ui';
import { hiddenFigure, inkOn, space, type, useBalanceHidden, useTheme } from '../../../theme';
import { RequestActions } from '../../customer-notifications/router';
import { Figures, Section } from '../view';
import { reminderKind, useRemindersEnabled } from '../../customer-reminders/preferences';
import { type Portal } from '../interactor';
import { DonutRing, SoftBarChart } from './chart';
import { dayDiff, groupByDay } from './shared';
import { BusinessArt } from './art';
import { CounterPass } from './barcode';
import { Deck, DeckPill, type DeckCard } from './deck';

type HospitalBill = NonNullable<Home['bills']>[number];

const HospitalBillRow = memo(function HospitalBillRow({ rib, number, title, amount, due, dueOn, overdue }: {
  rib: Portal; number: number; title: string; amount: number; due: number; dueOn: string; overdue: boolean;
}) {
  const c = useTheme();
  const hidden = useBalanceHidden();
  const busyRef = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [shared, setShared] = useState(false);

  async function onShare() {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError('');
    setShared(false);
    try {
      const paid = Math.round((amount - due) * 100) / 100;
      const lines: ReceiptLine[] = [{ label: title, amount: rib.money(amount) }];
      if (paid > 0) lines.push({ label: 'Amount paid', amount: '−' + rib.money(paid) });
      const html = buildReceiptHtml({
        business: rib.profile.business,
        title: 'Bill statement',
        number,
        date: 'Due ' + dueOn,
        lines,
        total: rib.money(due),
        footer:
          [rib.profile.name, 'Amount due: ' + rib.money(due), overdue ? 'Overdue' : undefined]
            .filter(Boolean)
            .join(' · ') || undefined,
      });
      await shareReceipt(html, `bill-${number}.pdf`);
      setShared(true);
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : 'Could not share bill statement.');
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  return (
    <View style={styles.billRow}>
      <LedgerRow icon={<SolidReceipt size={18} color={c.chipInk} />} iconBg={c.chip}
        title={`#${number} · ${title}`} amount={hidden ? hiddenFigure : rib.money(amount)}
        meta={`Due ${hidden ? hiddenFigure : rib.money(due)} · ${dueOn}`}
        chip={overdue ? (
          <View style={[styles.pill, { backgroundColor: c.danger + '1a', borderColor: c.danger + '40' }]}>
            <Text style={[type.label, { color: c.danger, fontWeight: '600' }]}>Overdue</Text>
          </View>
        ) : undefined}
        footer={<>
          <Action label={pdfLabel('#' + number)} compact loading={busy} onPress={onShare} />
          {shared ? <View accessibilityLiveRegion="polite" style={styles.row}>
            <Check size={16} color={c.success} />
            <Copy muted>Statement opened</Copy>
          </View> : null}
        </>} />
      <Notice text={error} />
    </View>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.sm },
  billRow: { paddingBottom: space.sm },
  target: { flexGrow: 1, flexBasis: '28%', borderWidth: 0, borderCurve: 'continuous', padding: space.md, gap: space.xs },
  allergy: { borderLeftWidth: 3, paddingLeft: space.sm },
  pill: { borderWidth: 0, borderRadius: 999, paddingHorizontal: space.sm, paddingVertical: 2 },
  stack: { gap: space.sm },
  body: { flex: 1 },
});

const foods: Record<string, string> = { after: 'After food', before: 'Before food', with: 'With food', 'empty stomach': 'Empty stomach', any: 'Any time' };
type Prescription = NonNullable<Home['prescriptions']>[number];
const doseMeta = (p: Prescription) => [p.dose, p.route, foods[p.food] ?? p.food, p.notes].filter(Boolean).join(' · ');
const doseCount = (count: number) => count + (count === 1 ? ' dose' : ' doses');
const windows = ['Morning', 'Afternoon', 'Evening', 'Night'];
function timeWindow(minutes: number) {
  const hour = minutes / 60;
  if (hour < 6 || hour >= 21) return 3;
  if (hour < 12) return 0;
  return hour < 18 ? 1 : 2;
}

function toMinutes(hhmm: string) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}
function nextLabel(mins: number) {
  if (!Number.isFinite(mins)) return undefined;
  if (mins <= 0) return 'Next · now';
  if (mins < 60) return `Next · in ${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `Next · in ${h}h ${m}m` : `Next · in ${h} ${h === 1 ? 'hour' : 'hours'}`;
}

function billRow(rib: Portal, bill: HospitalBill, today: string) {
  return <HospitalBillRow rib={rib} number={bill.number} title={bill.title} amount={bill.amount}
    due={bill.due} dueOn={rib.date(bill.due_on)} overdue={bill.due > 0 && bill.due_on < today} />;
}

function NutritionTargets({ diet }: { diet: NonNullable<Home['diet_plan']> }) {
  const c = useTheme();
  const targets = [
    { label: 'Energy', value: diet.calories, unit: 'kcal' },
    { label: 'Protein', value: diet.protein_g, unit: 'g' },
    { label: 'Fluids', value: diet.fluid_ml, unit: 'mL' },
  ];
  const dietDetail = [diet.diet_type, diet.consistency].filter(Boolean).join(' · ');
  if (!dietDetail && !diet.allergies && !diet.notes && targets.every(target => target.value == null)) return null;
  return <Entrance><Card>
    <Copy heading>Nutrition targets</Copy>
    {dietDetail ? <Copy muted>{dietDetail}</Copy> : null}
    <View style={styles.row}>
      {targets.map(({ label, value, unit }) => value != null ? (
        <View key={label} style={[styles.target, { backgroundColor: c.tile, borderColor: c.line, borderRadius: c.cardRadius }]}>
          <Copy muted>{label}</Copy>
          <HeroFigure value={value} unit={unit} size={type.heading.fontSize} />
        </View>
      ) : null)}
    </View>
    {diet.allergies ? (
      <View style={[styles.allergy, { borderLeftColor: c.danger }]}>
        <Copy>Allergies · {diet.allergies}</Copy>
      </View>
    ) : null}
    {diet.notes ? <Copy muted>{diet.notes}</Copy> : null}
  </Card></Entrance>;
}

export function HospitalHome({ rib, home, openPass }: { rib: Portal; home: Home; openPass: () => void }) {
  const c = useTheme();
  const hidden = useBalanceHidden();
  const reminders = useRemindersEnabled(rib);
  const money = (amount: number) => hidden ? hiddenFigure : rib.money(amount);
  const clock = rib.clock();
  const activeOn = (day: string) => (home.prescriptions ?? []).filter(
    (p) => p.starts_on <= day && (p.ends_on === null || p.ends_on >= day),
  );
  const active = activeOn(clock.day);
  const scheduled = (prescriptions: typeof active) => prescriptions
    .flatMap((p) => p.times.map((time) => ({ p, time })))
    .sort((a, b) => a.time.localeCompare(b.time));
  const doses = scheduled(active);
  const asNeeded = active.filter((p) => !p.times.length);
  const remaining = doses.filter(d => d.time >= clock.time);
  const laterToday = remaining[0];
  const tomorrow = new Date(Date.parse(clock.day) + 86400000).toISOString().slice(0, 10);
  const tomorrowDoses = scheduled(activeOn(tomorrow));
  const upcoming = [
    ...remaining.map(dose => ({ ...dose, day: clock.day })),
    ...tomorrowDoses.map(dose => ({ ...dose, day: tomorrow })),
  ].slice(0, 5);
  const a = home.admission;
  const billDue = home.bills?.reduce((sum, bill) => sum + Math.max(0, bill.due), 0) ?? 0;
  const elapsed = doses.filter(d => d.time < clock.time).length;
  const counts = windows.map(() => 0);
  for (const dose of doses) counts[timeWindow(toMinutes(dose.time))]++;
  const bars = windows.map((label, index) => ({
    label, value: counts[index], figure: doseCount(counts[index]), caption: label,
  }));
  const bills = useMemo(() => groupByDay(home.bills ?? [], bill => bill.due_on, rib)
    .sort((a, b) => b.day.localeCompare(a.day)), [home.bills, rib]);
  const charges = useMemo(() => groupByDay(home.stay_charges ?? [], charge => charge.created_at, rib)
    .sort((a, b) => b.day.localeCompare(a.day)), [home.stay_charges, rib]);
  const admittedAt = a ? Date.parse(a.started_at) : NaN;
  const admittedDay = Number.isFinite(admittedAt) ? rib.clock(admittedAt).day : undefined;
  const countdown = laterToday ? nextLabel(toMinutes(laterToday.time) - toMinutes(clock.time)) : undefined;
  const occurrences = new Map<string, number>();
  const cards: DeckCard[] = upcoming.map(({ p, time, day }, index) => {
    const dayLabel = day === clock.day ? 'Today' : 'Tomorrow';
    const status = (index === 0 ? countdown : undefined) ?? dayLabel;
    const key = JSON.stringify([day, time, p.medicine, p.starts_on, p.ends_on, p.dose, p.route, p.food, p.notes]);
    const occurrence = occurrences.get(key) ?? 0;
    occurrences.set(key, occurrence + 1);
    return {
      id: key + '/' + occurrence,
      title: p.medicine,
      icon: SolidPill,
      pill: <DeckPill label={status} />,
      status,
      stops: [
        { caption: dayLabel, place: time },
        { caption: [p.dose, p.route].filter(Boolean).join(' · '), place: foods[p.food] ?? p.food },
      ],
      plain: true,
      revision: p,
    };
  });
  const admissionStatus = admittedDay ? 'Day ' + (dayDiff(clock.day, admittedDay) + 1) : undefined;
  if (a) cards.push({
    id: 'admission/' + a.id,
    title: a.ward || 'Current admission',
    icon: SolidBed,
    pill: admissionStatus ? <DeckPill label={admissionStatus} /> : undefined,
    status: admissionStatus,
    stops: [
      { caption: 'Admitted', place: admittedDay ? rib.date(admittedDay) : undefined },
      { caption: 'Bed', place: a.bed },
    ],
    revision: a,
  });
  const refills = [...active].sort((x, y) =>
    (x.ends_on ?? '9999-12-31').localeCompare(y.ends_on ?? '9999-12-31') || x.medicine.localeCompare(y.medicine));
  const refillsSoon = refills.some((p) => p.ends_on !== null && dayDiff(p.ends_on, clock.day) <= 7);
  const hasCare = Boolean(cards.length || active.length || home.diet_plan || bills.length || charges.length);
  const noDoses = !upcoming.length;
  const showReminderHint = !noDoses && reminderKind(rib) && reminders === false;
  return (
    <>
      <RequestActions rib={rib} />
      <Entrance>
        <Text accessibilityRole="header" style={[c.heading, { color: c.ink, marginBottom: space.sm }]}>Next doses</Text>
        {cards.length ? <Deck layout={rib.config.layout} noun="card" cards={cards} /> :
          <Card style={styles.row}>
            <BusinessArt layout={rib.config.layout} width={96} />
            <View style={styles.body}>
              <Copy heading>No upcoming doses</Copy>
              <Copy muted>{hasCare ? 'No doses scheduled for the rest of today or tomorrow.' : 'No care updates today.'}</Copy>
            </View>
          </Card>}
      </Entrance>
      <CounterPass code={home.personal_info?.code} open={openPass} />
      {hasCare ?
        <Figures items={[
          { label: 'Doses today', value: `${elapsed}/${doses.length}`, caption: 'Scheduled times passed',
            icon: <DonutRing progress={doses.length ? elapsed / doses.length : 0} size={24} strokeWidth={3} />,
            detail: doses.length ? doses.map((d, i) => <Copy key={`${d.time}/${i}`}>{d.time} · {[d.p.medicine, doseMeta(d.p)].filter(Boolean).join(' · ')}</Copy>) : undefined },
          { label: 'Bill due', icon: SolidReceipt, value: hidden ? hiddenFigure : <CountUp amount={billDue} format={rib.shortMoney} />, a11yValue: money(billDue),
            caption: 'Settle at billing desk', detail: home.bills?.length ? home.bills.map(b => (
              <View key={b.number}>{billRow(rib, b, clock.day)}</View>
            )) : undefined },
        ]} />
        : null}
      {(a && (admittedDay || noDoses)) || showReminderHint ? <Entrance><Card>
        {a && admittedDay ? <Copy muted>{admissionStatus} of admission · Since {rib.timestamp(a.started_at)}</Copy> : null}
        {a && noDoses ? <Copy muted>No upcoming doses scheduled.</Copy> : null}
        {showReminderHint ? <Copy muted>Turn on reminders in Profile.</Copy> : null}
      </Card></Entrance> : null}
      {hasCare ? <SoftBarChart title="Daily dose schedule" bars={bars} selectedIndex={timeWindow(toMinutes(clock.time))} /> : null}
      {home.diet_plan ? <NutritionTargets diet={home.diet_plan} /> : null}
      {!!doses.length && (
        <Entrance>
          <Card>
            <Copy heading>Today’s dose schedule</Copy>
            <View>
              {doses.map((d, i) => {
                const { time, p } = d;
                const past = time < clock.time;
                const isNext = !!laterToday && time === laterToday.time;
                const meta = doseMeta(p);
                const statusLabel = past
                  ? 'Time passed'
                  : isNext
                    ? nextLabel(toMinutes(time) - toMinutes(clock.time))
                    : undefined;
                return (
                  <Entrance key={time + '/' + i}>
                    <RefreshRow revision={JSON.stringify(d)}>
                      <View
                        style={{
                          flexDirection: 'row',
                          gap: 8,
                          paddingHorizontal: 8,
                          borderRadius: 12,
                          borderCurve: 'continuous',
                          backgroundColor: isNext ? c.chip : 'transparent',
                        }}
                      >
                        <Text
                          style={[
                            type.mono,
                            {
                              width: 46,
                              paddingTop: 10,
                              fontSize: 13,
                              lineHeight: 20,
                              fontWeight: isNext ? '600' : '500',
                              color: past ? c.muted : isNext ? c.chipInk : c.ink,
                            },
                          ]}
                        >
                          {time}
                        </Text>
                        <View style={{ width: 24, alignItems: 'center' }}>
                          {i > 0 && (
                            <View
                              style={{
                                position: 'absolute',
                                top: 0,
                                height: 20,
                                width: 2,
                                backgroundColor: past || isNext ? c.success : c.line,
                              }}
                            />
                          )}
                          {i < doses.length - 1 && (
                            <View
                              style={{
                                position: 'absolute',
                                top: 20,
                                bottom: 0,
                                width: 2,
                                backgroundColor: c.line,
                              }}
                            />
                          )}
                          <View style={{ marginTop: 8, width: 24, height: 24, alignItems: 'center', justifyContent: 'center' }}>
                            {isNext ? (
                              <View
                                style={{
                                  width: 22,
                                  height: 22,
                                  borderRadius: 11,
                                  borderCurve: 'continuous',
                                  backgroundColor: c.chip,
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                }}
                              >
                                <View style={{ width: 10, height: 10, borderRadius: 5, borderCurve: 'continuous', backgroundColor: c.primary }} />
                              </View>
                            ) : past ? (
                              <View
                                style={{
                                  width: 16,
                                  height: 16,
                                  borderRadius: 8,
                                  borderCurve: 'continuous',
                                  backgroundColor: c.success,
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                }}
                              >
                                <Check size={10} color={inkOn(c.success)} strokeWidth={3} />
                              </View>
                            ) : (
                              <View
                                style={{
                                  width: 12,
                                  height: 12,
                                  borderRadius: 6,
                                  borderCurve: 'continuous',
                                  borderWidth: 2,
                                  borderColor: c.line,
                                  backgroundColor: c.paper,
                                }}
                              />
                            )}
                          </View>
                        </View>
                        <View style={{ flex: 1, paddingVertical: 10, gap: 2 }}>
                          <Text
                            style={{
                              fontSize: c.bodySize,
                              lineHeight: 20,
                              fontWeight: '600',
                              color: past ? c.muted : c.ink,
                            }}
                          >
                            {p.medicine}
                          </Text>
                          {!!meta && (
                            <Text style={{ fontSize: 13, lineHeight: 18, color: c.muted }}>
                              {meta}
                            </Text>
                          )}
                          {statusLabel && (
                            <Text
                              style={[
                                type.mono,
                                {
                                  fontSize: 12,
                                  lineHeight: 16,
                                  fontWeight: isNext ? '600' : '500',
                                  color: isNext ? c.chipInk : c.muted,
                                },
                              ]}
                            >
                              {statusLabel}
                            </Text>
                          )}
                        </View>
                      </View>
                    </RefreshRow>
                  </Entrance>
                );
              })}
            </View>
          </Card>
        </Entrance>
      )}
      <Section
        title="Tomorrow’s dose schedule"
        revisions={tomorrowDoses.map(({ p, time }) => JSON.stringify([time, p]))}
        rows={tomorrowDoses.map(({ p, time }, index) => (
          <LedgerRow key={time + '/' + index}
            icon={<SolidPill size={18} color={c.chipInk} />} iconBg={c.chip}
            title={p.medicine} meta={doseMeta(p) || undefined} amount={time} />
        ))}
      />
      <Section
        title="As needed"
        revisions={asNeeded}
        rows={asNeeded.map((p) => (
          <LedgerRow key={p.medicine + '/' + p.starts_on}
            icon={<SolidPill size={18} color={c.chipInk} />} iconBg={c.chip}
            title={p.medicine} meta={doseMeta(p) || undefined}
            amount={rib.date(p.starts_on) + (p.ends_on ? ' – ' + rib.date(p.ends_on) : ' onward')} />
        ))}
      />
      {active.length ? (
        <Entrance><Card>
          <Copy heading>Prescriptions &amp; refills</Copy>
          {refillsSoon ? <Copy muted>Ending soon? Ask the pharmacy about a refill before the last dose.</Copy> : null}
          <View style={styles.stack}>
            {refills.map((p) => {
              const days = p.ends_on ? dayDiff(p.ends_on, clock.day) : null;
              const endingSoon = days !== null && days <= 7;
              const meta = [doseMeta(p), p.ends_on ? 'Prescription ends ' + rib.date(p.ends_on) : 'Ongoing prescription']
                .filter(Boolean).join(' · ');
              return (
                <LedgerRow key={p.medicine + '/' + p.starts_on + '/' + (p.ends_on ?? '')}
                  icon={<SolidPill size={18} color={c.chipInk} />} iconBg={c.chip}
                  title={p.medicine} meta={meta}
                  chip={endingSoon ? (
                    <View style={[styles.pill, { backgroundColor: c.chip, borderColor: c.chipInk + '40' }]}>
                      <Text style={[type.label, type.mono, { color: c.chipInk, fontWeight: '600' }]}>
                        {days === 0 ? 'Ends today' : 'Ends in ' + days + (days === 1 ? ' day' : ' days')}
                      </Text>
                    </View>
                  ) : undefined} />
              );
            })}
          </View>
        </Card></Entrance>
      ) : null}
      {bills.length ? <Entrance><Copy heading>Bills</Copy></Entrance> : null}
      {bills.map(({ day, items }) => <Entrance key={'bills/' + day}>
        <DateGroupCard date={rib.date(day)} dateLabel="Due date"
          total={money(items.reduce((sum, bill) => sum + Math.max(0, bill.due), 0))}>
          {items.map(bill => <Entrance key={bill.number}>
            <RefreshRow revision={bill}>{billRow(rib, bill, clock.day)}</RefreshRow>
          </Entrance>)}
        </DateGroupCard>
      </Entrance>)}
      {charges.length ? <Entrance><Copy heading>Stay charges</Copy></Entrance> : null}
      {charges.map(({ day, items }) => <Entrance key={day}>
        <DateGroupCard date={rib.date(day)} dateLabel="Charge date"
          total={money(items.reduce((sum, charge) => sum + charge.amount, 0))}>
          {items.map(charge => <Entrance key={charge.number}>
            <RefreshRow revision={charge}>
              <LedgerRow icon={<SolidReceipt size={18} color={c.chipInk} />} iconBg={c.chip} title={`Stay charge #${charge.number}`}
                meta={rib.timestamp(charge.created_at)} amount={money(charge.amount)} />
            </RefreshRow>
          </Entrance>)}
        </DateGroupCard>
      </Entrance>)}
    </>
  );
}
