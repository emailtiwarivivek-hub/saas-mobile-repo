import { createElement } from 'react';
import { View } from 'react-native';
import { CalendarDays, ReceiptText, Wallet } from 'lucide-react-native';
import { Text } from '../../text';
import { Brand, Action, Card } from '../../ui';
import { size, space, type, useTheme } from '../../theme';
import { Entrance, EntranceGroup } from '../../motion';
import { pastels } from '../../verticals';
import { AuthLayout } from '../logged-out/view';

const highlights = [
  { icon: ReceiptText, tone: 0, label: 'Track your order live' },
  { icon: CalendarDays, tone: 4, label: 'Book classes and see your timetable' },
  { icon: Wallet, tone: 2, label: 'Check bills and fees due' },
] as const;

export function WelcomeView({ start }: { start: () => void }) {
  const c = useTheme();
  const palette = pastels[c.dark ? 'dark' : 'light'];
  return <AuthLayout><EntranceGroup>
    <Entrance><Brand onPaper /></Entrance>
    <Entrance><Text accessibilityRole="header" style={[type.title, { color: c.ink }]}>Your orders, classes and bills in one place</Text></Entrance>
    <Entrance><Card style={{ backgroundColor: c.page }}>
      {highlights.map(({ icon, tone, label }) => <View key={label} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <View style={{ width: size.mark, height: size.mark, borderRadius: space.md, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center', backgroundColor: palette.fill[tone] }}>
          {createElement(icon, { size: 18, color: palette.ink[tone], strokeWidth: 2 })}
        </View>
        <Text style={[type.text, { color: c.ink, fontWeight: '500', flex: 1 }]}>{label}</Text>
      </View>)}
    </Card></Entrance>
    <Entrance><Action primary label="Get started" onPress={start} /></Entrance>
    <Entrance><Text style={[type.label, { color: c.muted, textAlign: 'center' }]}>Sign in with the email your organisation has on file</Text></Entrance>
  </EntranceGroup></AuthLayout>;
}
