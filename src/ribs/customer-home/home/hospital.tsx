/** Hospital: Home. */
import { useRef, useState } from 'react';
import { Check, Download } from 'lucide-react-native';
import { Entrance, CountUp, RefreshRow } from '../../../motion';
import { ActivityIndicator, View } from 'react-native';
import { Text } from '../../../text';
import type { Home } from '../../../lib/portal';
import { buildReceiptHtml, shareReceipt, type ReceiptLine } from '../../../lib/receipt';
import { EmptyState, Pressable, Card, Copy, Notice } from '../../../ui';
import { inkOn, type, useTheme } from '../../../theme';
import { Banner, Figures, Section } from '../view';
import { type Portal } from '../interactor';
import { dayDiff, chargeRows } from './shared';

type HospitalBill = NonNullable<Home['bills']>[number];

function HospitalBillRow({ rib, bill, today }: { rib: Portal; bill: HospitalBill; today: string }) {
  const c = useTheme();
  const busyRef = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function onShare() {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError('');
    try {
      const paid = Math.round((bill.amount - bill.due) * 100) / 100;
      const lines: ReceiptLine[] = [{ label: bill.title, amount: rib.money(bill.amount) }];
      if (paid > 0) lines.push({ label: 'Amount paid', amount: '−' + rib.money(paid) });
      const html = buildReceiptHtml({
        business: rib.profile.business,
        title: 'Bill statement',
        number: bill.number,
        date: 'Due ' + rib.date(bill.due_on),
        lines,
        total: rib.money(bill.due),
        footer:
          [rib.profile.name, 'Amount due: ' + rib.money(bill.due), bill.due_on < today ? 'Overdue' : undefined]
            .filter(Boolean)
            .join(' · ') || undefined,
      });
      await shareReceipt(html, `bill-${bill.number}.pdf`);
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : 'Could not share bill statement.');
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <View style={{ flex: 1 }}>
          <Copy>
            #{bill.number} · {bill.title} · {rib.money(bill.amount)}
          </Copy>
          <Copy>
            Due {rib.money(bill.due)} · {rib.date(bill.due_on)}
          </Copy>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={'Share PDF statement for ' + bill.title + ', #' + bill.number}
          accessibilityState={{ busy, disabled: busy }}
          disabled={busy}
          hitSlop={6}
          onPress={() => void onShare()}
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
          {busy ? <ActivityIndicator size="small" color={c.ink} /> : <Download size={13} color={c.ink} strokeWidth={2.2} />}
          <Text style={[type.label, { fontSize: 12, lineHeight: 16, fontWeight: '600', color: c.ink }]}>PDF</Text>
        </Pressable>
      </View>
      <Notice text={error} />
    </View>
  );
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

export function HospitalHome({ rib, home }: { rib: Portal; home: Home }) {
  const c = useTheme();
  const accent = c.dark ? rib.config.tint : rib.config.accent;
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
          detail: home.bills.map(b => <HospitalBillRow key={b.number} rib={rib} bill={b} today={clock.day} />) },
        a && { label: 'Days admitted', value: dayDiff(clock.day,rib.clock(Date.parse(a.started_at)).day)+1,
          detail: <Copy>{[a.ward,'Bed ' + a.bed,'Since ' + rib.timestamp(a.started_at)].filter(Boolean).join(' · ')}</Copy> },
      ]} />
      {!!doses.length && (
        <Entrance>
          <Card>
            <Copy heading>Today’s dose schedule</Copy>
            <View>
              {doses.map((d, i) => {
                const { time, p } = d;
                const past = time < clock.time;
                const isNext = !!laterToday && time === laterToday.time;
                const meta = [p.dose, p.route, p.food, p.notes].filter(Boolean).join(' · ');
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
                          backgroundColor: isNext ? accent + '14' : 'transparent',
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
                              color: past ? c.muted : isNext ? accent : c.ink,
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
                                backgroundColor: c.line,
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
                                  backgroundColor: accent + '2e',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                }}
                              >
                                <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: accent }} />
                              </View>
                            ) : past ? (
                              <View
                                style={{
                                  width: 16,
                                  height: 16,
                                  borderRadius: 8,
                                  backgroundColor: c.muted,
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                }}
                              >
                                <Check size={10} color={inkOn(c.muted)} strokeWidth={3} />
                              </View>
                            ) : (
                              <View
                                style={{
                                  width: 12,
                                  height: 12,
                                  borderRadius: 6,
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
                                  color: isNext ? accent : c.muted,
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
        title="As needed"
        revisions={asNeeded}
        rows={asNeeded.map((p) => {
          const detail = [p.dose, p.route, p.food, p.notes].filter(Boolean).join(' · ');
          return (
            <View key={p.medicine + '/' + p.starts_on} style={{ gap: 2 }}>
              <Copy heading>{p.medicine}</Copy>
              {!!detail && <Copy muted>{detail}</Copy>}
              <Copy>{rib.date(p.starts_on) + (p.ends_on ? ' – ' + rib.date(p.ends_on) : ' onward')}</Copy>
            </View>
          );
        })}
      />
      <Section
        title="Bills"
        revisions={home.bills}
        rows={home.bills?.map((b) => (
          <HospitalBillRow key={b.number} rib={rib} bill={b} today={clock.day} />
        ))}
      />
      <Section title="Stay charges" revisions={home.stay_charges} rows={chargeRows(rib, home.stay_charges)} />
      {!active.length && !a && !home.bills?.length && !home.stay_charges?.length && (
        <EmptyState text="No care updates today." />
      )}
    </>
  );
}
