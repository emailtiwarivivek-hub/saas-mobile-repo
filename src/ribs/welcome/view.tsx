import { createElement } from 'react';
import { View } from 'react-native';
import { ArrowRight, CalendarDays, ReceiptText, Wallet } from 'lucide-react-native';
import { Text } from '../../text';
import { Card, Pressable } from '../../ui';
import { size, space, type, useTheme } from '../../theme';
import { Entrance, EntranceGroup } from '../../motion';
import { pastels } from '../../verticals';
import { WELCOME_GRADIENT } from '../logged-out/illustration';
import { AuthLayout } from '../logged-out/view';

const highlights = [
  { icon: ReceiptText, tone: 0, label: 'Track your order live' },
  { icon: CalendarDays, tone: 4, label: 'Book classes and see your timetable' },
  { icon: Wallet, tone: 2, label: 'Check bills and fees due' },
] as const;

export function WelcomeView({ start }: { start: () => void }) {
  const c = useTheme();
  const palette = pastels[c.dark ? 'dark' : 'light'];
  return <AuthLayout welcome><EntranceGroup>
    <Entrance><View style={{ gap: space.sm }}>
      <Text accessibilityRole="header" style={[type.title, { fontSize: 28, lineHeight: 34, fontWeight: '700', letterSpacing: -0.7, color: c.ink }]}>
        Your orders, classes and bills in one place
      </Text>
      <Text style={[type.text, { fontSize: 15, lineHeight: 22, color: c.muted }]}>
        Sign in with the email your organisation has on file
      </Text>
    </View></Entrance>
    <Entrance><Card style={{ backgroundColor: c.page, gap: space.md }}>
      {highlights.map(({ icon, tone, label }) => <View key={label} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <View style={{ width: size.mark, height: size.mark, borderRadius: space.md, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center', backgroundColor: palette.fill[tone] }}>
          {createElement(icon, { size: 18, color: palette.ink[tone], strokeWidth: 2 })}
        </View>
        <Text style={[type.text, { color: c.ink, fontWeight: '500', flex: 1 }]}>{label}</Text>
      </View>)}
    </Card></Entrance>
    <Entrance><Pressable
      accessibilityRole="button"
      accessibilityLabel="Get started"
      onPress={start}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: 58,
        padding: 6,
        borderRadius: 999,
        borderCurve: 'continuous',
        backgroundColor: c.cta,
        opacity: pressed ? 0.88 : 1,
      })}
    >
      <View style={{ width: 46 }} />
      <Text style={[type.label, { flex: 1, textAlign: 'center', fontSize: 16, lineHeight: 20, fontWeight: '600', color: c.ctaInk }]}>Get started</Text>
      <View style={{ width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: WELCOME_GRADIENT.accent }}>
        <ArrowRight size={20} color="#ffffff" strokeWidth={2.2} />
      </View>
    </Pressable></Entrance>
  </EntranceGroup></AuthLayout>;
}
