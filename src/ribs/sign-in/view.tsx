import { useState } from 'react';
import { View } from 'react-native';
import { Text, TextInput } from '../../text';
import { Mail } from 'lucide-react-native';
import { Action, Notice } from '../../ui';
import { type, useTheme } from '../../theme';
import { AuthLayout } from '../logged-out/view';
import type { SignInInteractor } from './interactor';

export function SignInView(props: Pick<SignInInteractor, 'submit'> & {
  busy: boolean; error: string; back: () => void; email: string;
}) {
  const c = useTheme();
  const [email, setEmail] = useState(props.email);
  const [focus, setFocus] = useState('');
  const submit = () => props.submit(email);
  const field = (key: string) => ({ flexDirection: 'row' as const, alignItems: 'center' as const, gap: 8, paddingHorizontal: 12,
    backgroundColor: c.tile, borderRadius: 16, borderWidth: 1, borderColor: key === focus ? c.focus : c.line });
  const input = [type.text, { flex: 1, minHeight: 52, color: c.ink }];
  return <AuthLayout back={props.back}><Text accessibilityRole="header" style={[type.heading, { color: c.ink }]}>Sign in</Text>
    <Text style={[type.label, { color: c.ink }]}>Email</Text><View style={field('email')}><Mail color={c.muted} size={20}/>
      <TextInput accessibilityLabel="Email" value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="email"
        editable={!props.busy} style={input} onFocus={() => setFocus('email')} onBlur={() => setFocus('')} returnKeyType="go" onSubmitEditing={submit}/>
    </View>
    <Text style={[type.text, { color: c.muted, marginBottom: 8 }]}>We&apos;ll email you a 6-digit code</Text>
    <Notice text={props.error}/><Action primary loading={props.busy} label={props.busy ? 'Sending code' : 'Send code'} onPress={submit}/>
  </AuthLayout>;
}
