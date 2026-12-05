import { View } from 'react-native';
import { Text } from '../../text';
import { Brand, Action } from '../../ui';
import { type, useTheme } from '../../theme';
import { AuthLayout } from '../logged-out/view';
export function WelcomeView({ start }: { start: () => void }) {
  const c = useTheme();
  return <AuthLayout><Brand onPaper/>
    <Text accessibilityRole="header" style={[type.title, { color: c.ink, marginTop: 8 }]}>Your orders, classes and bills in one place</Text>
    <Text style={[type.text, { color: c.muted }]}>Follow your order, see your timetable, check what&apos;s due</Text>
    <View style={{ marginTop: 16 }}><Action primary label="Get started" onPress={start}/></View>
  </AuthLayout>;
}
