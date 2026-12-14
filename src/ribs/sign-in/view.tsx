import { useState } from 'react';
import { View } from 'react-native';
import { Text, TextInput } from '../../text';
import { Mail } from 'lucide-react-native';
import { Action, Notice } from '../../ui';
import { radius, space, type, useTheme } from '../../theme';
import { Entrance, EntranceGroup } from '../../motion';
import { AuthLayout } from '../logged-out/view';
import type { SignInInteractor } from './interactor';

export function SignInView(props: Pick<SignInInteractor, 'submit'> & {
  busy: boolean; error: string; back: () => void; email: string;
}) {
  const c = useTheme();
  const [email, setEmail] = useState(props.email);
  const [focused, setFocused] = useState(false);
  const submit = () => props.submit(email);
  return <AuthLayout back={props.back}><EntranceGroup>
    <Entrance><Text accessibilityRole="header" style={[type.heading, { color: c.ink }]}>Sign in</Text></Entrance>
    <Entrance><View style={{ gap: space.xs }}>
      <Text style={[type.label, { color: c.ink }]}>Email</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.md,
        backgroundColor: c.tile, borderRadius: radius, borderCurve: 'continuous', borderWidth: 1, borderColor: focused ? c.focus : c.line }}>
        <Mail color={c.muted} size={20} />
        <TextInput accessibilityLabel="Email" value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="email"
          editable={!props.busy} style={[type.text, { flex: 1, minHeight: 52, color: c.ink }]} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
          returnKeyType="go" onSubmitEditing={submit} />
      </View>
    </View></Entrance>
    <Entrance><Text style={[type.text, { color: c.muted }]}>We&apos;ll email you a 6-digit code</Text></Entrance>
    <Notice text={props.error} />
    <Entrance><Action primary loading={props.busy} label={props.busy ? 'Sending code' : 'Send code'} onPress={submit} /></Entrance>
  </EntranceGroup></AuthLayout>;
}
