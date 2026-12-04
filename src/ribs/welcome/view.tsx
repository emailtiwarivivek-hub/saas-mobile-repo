import { Text, View } from 'react-native';
import { Brand, Action } from '../../ui';
import { type, useTheme } from '../../theme';
import { AuthLayout } from '../logged-out/view';
export function WelcomeView({ start }: { start: () => void }) {
  const c = useTheme();
  return <AuthLayout><Brand onPaper/>
    <Text accessibilityRole="header" style={[type.title, { color: c.ink, marginTop: 8 }]}>Run every counter from your phone</Text>
    <Text style={[type.text, { color: c.muted }]}>Orders, members, students and guests, in one app</Text>
    <View style={{ marginTop: 16 }}><Action primary label="Get started" onPress={start}/></View>
  </AuthLayout>;
}
