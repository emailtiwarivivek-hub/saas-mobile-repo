/** Gym: Home. */
import { Entrance, CountUp } from '../../../motion';
import { View } from 'react-native';
import type { Home } from '../../../lib/portal';
import { Action, EmptyState, Card, Copy, Dot } from '../../../ui';
import { useTheme } from '../../../theme';
import { Banner, Figures, Section } from '../view';
import { CustomerClassesRouter } from '../../customer-classes/router';
import { type Portal } from '../interactor';
import { dayDiff, bounded, total, dueRows } from './shared';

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
      <CustomerClassesRouter rib={rib} home={home} refresh={refresh} preview open={classes} />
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
