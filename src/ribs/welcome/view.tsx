import { createElement } from 'react';
import { View } from 'react-native';
import { CalendarDays, ReceiptText, Wallet } from 'lucide-react-native';
import { Text } from '../../text';
import { Brand, Action } from '../../ui';
import { type, useTheme } from '../../theme';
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
  return <AuthLayout><Brand onPaper/>
    <Text accessibilityRole="header" style={[type.title, { color: c.ink, marginTop: 4 }]}>Your orders, classes and bills in one place</Text>
    <Text style={[type.text, { color: c.muted }]}>Follow your order, see your timetable, check what&apos;s due</Text>
    <View style={{ marginTop: 8, gap: 10 }}>
      {highlights.map(({ icon, tone, label }) => <View key={label} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.fill[tone] }}>
          {createElement(icon, { size: 18, color: palette.ink[tone], strokeWidth: 2 })}
        </View>
        <Text style={[type.text, { color: c.ink, fontSize: 15, lineHeight: 20, fontWeight: '500', flex: 1 }]}>{label}</Text>
      </View>)}
    </View>
    <View style={{ marginTop: 8 }}><Action primary label="Get started" onPress={start}/></View>
    <Text style={[type.label, { color: c.muted, textAlign: 'center' }]}>Sign in with the email your organisation has on file</Text>
  </AuthLayout>;
}
