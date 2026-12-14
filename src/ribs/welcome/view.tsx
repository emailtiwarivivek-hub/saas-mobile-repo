import { View } from 'react-native';
import { ArrowRight } from 'lucide-react-native';
import { Text } from '../../text';
import { Pressable } from '../../ui';
import { space, type, useTheme } from '../../theme';
import { Entrance, EntranceGroup } from '../../motion';
import { WELCOME_GRADIENT } from '../logged-out/illustration';
import { AuthLayout } from '../logged-out/view';

export function WelcomeView({ start }: { start: () => void }) {
  const c = useTheme();
  return <AuthLayout welcome><EntranceGroup>
    <Entrance><View style={{ gap: space.sm }}>
      <Text accessibilityRole="header" style={[type.title, { fontSize: 28, lineHeight: 34, fontWeight: '700', letterSpacing: -0.7, color: c.ink }]}>
        Your orders, classes and bills in one place
      </Text>
      <Text style={[type.text, { fontSize: 15, lineHeight: 22, color: c.muted }]}>
        Sign in with the email your organisation has on file
      </Text>
    </View></Entrance>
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
        <ArrowRight size={20} color="#0b0b0c" strokeWidth={2.2} />
      </View>
    </Pressable></Entrance>
  </EntranceGroup></AuthLayout>;
}
