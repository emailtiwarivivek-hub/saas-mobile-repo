/** Hospital: Home. */
import { Entrance, CountUp } from '../../../motion';
import { View } from 'react-native';
import type { Home } from '../../../lib/portal';
import { EmptyState, Card, Copy } from '../../../ui';
import { Banner, Figures, Section } from '../view';
import { type Portal } from '../interactor';
import { dayDiff, chargeRows } from './shared';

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
