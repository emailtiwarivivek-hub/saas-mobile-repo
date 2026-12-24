import { useState } from 'react';
import { View } from 'react-native';
import { Text, TextInput } from '../../text';
import { Mail } from 'lucide-react-native';
import { Action, Notice } from '../../ui';
import { space, type, useTheme } from '../../theme';
import { Entrance, EntranceGroup } from '../../motion';
import { AuthLayout, introCopy } from '../logged-out/view';
import type { SignInInteractor } from './interactor';

export function SignInView(props: Pick<SignInInteractor, 'submit'> & {
  busy: boolean; error: string; back: () => void; staff: () => void; email: string;
}) {
  const c = useTheme();
  const [email, setEmail] = useState(props.email);
  const [focused, setFocused] = useState(false);
  const submit = () => props.submit(email);
  return <AuthLayout back={props.back}><EntranceGroup>
    <Entrance><Text accessibilityRole="header" style={[introCopy.title, { color: c.ink }]}>Sign in</Text></Entrance>
    <Entrance><Text style={[introCopy.text, { color: c.muted, marginBottom: space.sm }]}>
      We&apos;ll email you a 6-digit code. No password to remember.</Text></Entrance>
    <Entrance><View style={{ gap: space.xs }}>
      <Text style={[type.label, { color: c.ink }]}>Email</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.md,
        backgroundColor: c.paper, borderRadius: c.buttonRadius, borderCurve: 'continuous',
        borderWidth: focused ? 2 : 1, borderColor: props.error ? c.danger : focused ? c.focus : c.line }}>
        <Mail color={focused ? c.focus : c.muted} size={20} />
        <TextInput accessibilityLabel="Email" value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="email"
          placeholder="you@example.com" placeholderTextColor={c.subtle}
          editable={!props.busy} style={[type.text, { flex: 1, minHeight: 54, color: c.ink }]} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
          returnKeyType="go" onSubmitEditing={submit} />
      </View>
      <Text style={[type.caption, { color: c.muted }]}>Use the email linked to your profile.</Text>
    </View></Entrance>
    <Notice text={props.error} tone="danger" />
    <Entrance><View style={{ marginTop: space.lg }}><Action primary large loading={props.busy} label={props.busy ? 'Sending code' : 'Send code'} onPress={submit} /></View></Entrance>
    <Action muted disabled={props.busy} label="I work here" accessibilityLabel="I work here, owner and staff sign in" onPress={props.staff} />
  </EntranceGroup></AuthLayout>;
}
