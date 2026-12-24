import { useState, type ComponentProps } from 'react';
import { View } from 'react-native';
import { KeyRound, Mail, ShieldCheck, type LucideIcon } from 'lucide-react-native';
import { Entrance, EntranceGroup } from '../../motion';
import { Text, TextInput } from '../../text';
import { space, type, useTheme } from '../../theme';
import { Action, Notice } from '../../ui';
import { AuthLayout, introCopy } from '../logged-out/view';
import type { StaffSignInInteractor } from './interactor';

function Field({ label, icon: Icon, invalid, ...input }: { label: string; icon: LucideIcon; invalid: boolean } & ComponentProps<typeof TextInput>) {
  const c = useTheme();
  const [focused, setFocused] = useState(false);
  return <Entrance><View style={{ gap: space.xs }}>
    <Text style={[type.label, { color: c.ink }]}>{label}</Text>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.md, backgroundColor: c.paper,
      borderRadius: c.buttonRadius, borderCurve: 'continuous', borderWidth: focused ? 2 : 1, borderColor: invalid ? c.danger : focused ? c.focus : c.line }}>
      <Icon color={focused ? c.focus : c.muted} size={20} />
      <TextInput accessibilityLabel={label} autoCapitalize="none" autoCorrect={false} placeholderTextColor={c.subtle} {...input}
        onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} style={[type.text, { flex: 1, minHeight: 54, color: c.ink }]} />
    </View>
  </View></Entrance>;
}

export function StaffSignInView({ busy, error, needsCode, submit, forgot, back }: Pick<StaffSignInInteractor, 'submit' | 'forgot'> & {
  busy: boolean; error: string; needsCode: boolean; back: () => void;
}) {
  const c = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const send = () => { void submit(email, password, code); };
  return <AuthLayout back={back}><EntranceGroup>
    <Entrance><Text accessibilityRole="header" style={[introCopy.title, { color: c.ink }]}>Owner and staff sign in</Text></Entrance>
    <Entrance><Text style={[introCopy.text, { color: c.muted, marginBottom: space.sm }]}>
      Use the same email and password as the Blade web app.</Text></Entrance>
    <Field label="Email" icon={Mail} invalid={!!error} value={email} onChangeText={setEmail} editable={!busy}
      keyboardType="email-address" autoComplete="email" placeholder="you@example.com" returnKeyType="next" />
    <Field label="Password" icon={KeyRound} invalid={!!error} value={password} onChangeText={setPassword} editable={!busy}
      secureTextEntry autoComplete="current-password" returnKeyType="go" onSubmitEditing={send} />
    {needsCode ? <Field label="Code from your authenticator app" icon={ShieldCheck} invalid={!!error} value={code} onChangeText={setCode} editable={!busy}
      autoFocus autoComplete="one-time-code" textContentType="oneTimeCode" returnKeyType="go" onSubmitEditing={send} /> : null}
    <Notice text={error} tone="danger" />
    <Entrance><View style={{ marginTop: space.md }}><Action primary large loading={busy} label={busy ? 'Signing in' : 'Sign in'} onPress={send} /></View></Entrance>
    <Action muted disabled={busy} label="Forgot password" onPress={() => { void forgot(); }} />
  </EntranceGroup></AuthLayout>;
}
