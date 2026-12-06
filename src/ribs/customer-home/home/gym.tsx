/** Gym: Home. */
import { useRef, useState } from 'react';
import { Download } from 'lucide-react-native';
import { Entrance, CountUp } from '../../../motion';
import { ActivityIndicator, View } from 'react-native';
import { Text } from '../../../text';
import type { Due, Home } from '../../../lib/portal';
import { buildReceiptHtml, shareReceipt } from '../../../lib/receipt';
import { Action, EmptyState, Pressable, Card, Copy, Dot, Notice } from '../../../ui';
import { type, useTheme } from '../../../theme';
import { Banner, Figures, Section } from '../view';
import { CustomerClassesRouter } from '../../customer-classes/router';
import { type Portal } from '../interactor';
import { dayDiff, bounded, total } from './shared';

function GymDueRow({ rib, due, today }: { rib: Portal; due: Due; today: string }) {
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
      const html = buildReceiptHtml({
        business: rib.profile.business,
        title: 'Due statement',
        number: due.number,
        date: 'Due ' + rib.date(due.due_on),
        lines: [{ label: due.title, amount: rib.money(due.amount) }],
        total: rib.money(due.amount),
        footer: [rib.profile.name, due.due_on < today ? 'Overdue' : undefined].filter(Boolean).join(' · ') || undefined,
      });
      await shareReceipt(html, `due-${due.number}.pdf`);
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : 'Could not share due statement.');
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
            {due.title} · {rib.money(due.amount)}
          </Copy>
          <Copy muted>
            #{due.number} · Due {rib.date(due.due_on)}
          </Copy>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={'Share PDF statement for ' + due.title + ', #' + due.number}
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
        home.dues && { label: 'Dues', value: <CountUp amount={total(home.dues)} format={rib.shortMoney}/>, a11yValue: rib.money(total(home.dues)), detail: <Section title="Outstanding" rows={home.dues.map((d) => <GymDueRow key={d.number} rib={rib} due={d} today={today} />)} /> },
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
        <Section
          title={<>Dues · <CountUp amount={total(home.dues)} format={rib.money} /></>}
          revisions={home.dues}
          rows={home.dues.map((d) => <GymDueRow key={d.number} rib={rib} due={d} today={today} />)}
        />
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
