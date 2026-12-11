/** Small bar charts on Home: a café customer's spending per month, a gym member's visits per week. */
import { useState } from 'react';
import { View } from 'react-native';
import { Text } from '../../../text';
import type { Home } from '../../../lib/portal';
import { Entrance } from '../../../motion';
import { Pressable, Card } from '../../../ui';
import { type, useTheme } from '../../../theme';
import type { Portal } from '../interactor';

type Bar = { key: string; label: string; value: number; headline: string; caption: string };
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const monthName = (ym: string) => MONTHS[Number(ym.slice(5, 7)) - 1];
const dayMonth = (d: string) => Number(d.slice(8, 10)) + ' ' + MONTHS[Number(d.slice(5, 7)) - 1];

/** One bar chart: the newest bar in the business colour, the rest grey; tap a bar to read its figure above. */
function BarChart({ rib, title, bars }: { rib: Portal; title: string; bars: Bar[] }) {
  const c = useTheme();
  const [picked, setPicked] = useState(bars.length - 1);
  const at = bars[Math.min(picked, bars.length - 1)];
  const max = Math.max(1, ...bars.map((b) => b.value));
  const accent = c.dark ? rib.config.tint : rib.config.accent;
  return (
    <Entrance>
      <Card>
        <Text style={[type.label, { color: c.muted }]}>{title}</Text>
        <Text style={[type.heading, type.mono, { color: c.ink, marginTop: 2 }]}>{at.headline}</Text>
        <Text style={[type.label, { color: c.muted, fontWeight: '400' }]}>{at.caption}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6, height: 112, marginTop: 12 }}>
          {bars.map((b, n) => (
            <Pressable key={b.key} accessibilityRole="button" accessibilityLabel={b.caption + ', ' + b.headline}
              accessibilityState={{ selected: b === at }} onPress={() => setPicked(n)}
              style={{ flex: 1, height: '100%', justifyContent: 'flex-end', alignItems: 'center', gap: 4 }}>
              <View style={{ width: '100%', maxWidth: 32, height: Math.max(3, (b.value / max) * 84), borderRadius: 6,
                backgroundColor: b === at ? accent : c.line }} />
              <Text style={{ fontSize: 11, lineHeight: 14, color: b === at ? c.ink : c.muted, fontWeight: b === at ? '600' : '400' }}>{b.label}</Text>
            </Pressable>
          ))}
        </View>
      </Card>
    </Entrance>
  );
}

const compare = (now: number, before: number, show: (n: number) => string, prev: string) =>
  now === before ? 'Same as ' + prev : show(Math.abs(now - before)) + (now > before ? ' more than ' : ' less than ') + prev;

/** Spending per month for the last six months; hidden until at least two months have orders. */
export function SpendChart({ rib, months }: { rib: Portal; months: Home['spend_by_month'] }) {
  if (!months || months.filter((m) => m.amount > 0).length < 2) return null;
  const bars = months.map((m, n) => ({
    key: m.month, label: monthName(m.month), value: m.amount, headline: rib.money(m.amount),
    caption: (n === months.length - 1 ? 'This month' : monthName(m.month)) +
      (n > 0 ? ' · ' + compare(m.amount, months[n - 1].amount, rib.money, monthName(months[n - 1].month)) : ''),
  }));
  return <BarChart rib={rib} title="Your spending" bars={bars} />;
}

/** Visits per week for the last eight weeks; hidden until at least two weeks have visits. */
export function VisitsChart({ rib, weeks }: { rib: Portal; weeks: Home['visits_by_week'] }) {
  if (!weeks || weeks.filter((w) => w.visits > 0).length < 2) return null;
  const visits = (n: number) => n + (n === 1 ? ' visit' : ' visits');
  const bars = weeks.map((w, n) => ({
    key: w.week, label: n === weeks.length - 1 ? 'Now' : dayMonth(w.week), value: w.visits, headline: visits(w.visits),
    caption: (n === weeks.length - 1 ? 'This week' : 'Week of ' + dayMonth(w.week)) +
      (n > 0 ? ' · ' + compare(w.visits, weeks[n - 1].visits, visits, 'the week before') : ''),
  }));
  return <BarChart rib={rib} title="Your visits" bars={bars} />;
}
