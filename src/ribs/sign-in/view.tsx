import { useRef, useState, type ComponentRef } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { Eye, EyeOff, LockKeyhole, Mail } from 'lucide-react-native';
import { Action, IconButton, Notice } from '../../ui';
import { type, useTheme } from '../../theme';
import { AuthLayout } from '../logged-out/view';
import type { SignInInteractor } from './interactor';

export function SignInView(props: Pick<SignInInteractor, 'submit' | 'openPage' | 'reset'> & {
  busy: boolean; error: string; back: () => void; email: string; customer: boolean;
}) {
  const c = useTheme();
  const [customer, select] = useState(props.customer);
  const [email, setEmail] = useState(props.email);
  const [password, setPassword] = useState('');
  const [visible, show] = useState(false);
  const [focus, setFocus] = useState('');
  const ref = useRef<ComponentRef<typeof TextInput>>(null);
  const submit = () => props.submit(customer, email, password);
  const field = (key: string) => ({ flexDirection: 'row' as const, alignItems: 'center' as const, gap: 8, paddingHorizontal: 12,
    backgroundColor: c.tile, borderRadius: 16, borderWidth: 1, borderColor: key === focus ? c.focus : c.line });
  const input = [type.text, { flex: 1, minHeight: 52, color: c.ink }];
  const Visibility = visible ? EyeOff : Eye;
  return <AuthLayout back={props.back}><Text accessibilityRole="header" style={[type.heading, { color: c.ink }]}>Sign in</Text>
    <View accessibilityRole="tablist" style={{ flexDirection: 'row', backgroundColor: c.tile, borderRadius: 28, padding: 4, marginVertical: 8 }}>
      {['I work here', "I'm a customer"].map((label, index) => { const selected = customer === Boolean(index);
        return <Pressable key={label} disabled={props.busy} accessibilityRole="tab" accessibilityState={{ selected }} onPress={() => { select(Boolean(index)); props.reset(); }}
          style={{ flex: 1, minHeight: 44, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: selected ? '#0b0b0c' : 'transparent' }}>
          <Text style={[type.label, { color: selected ? '#fff' : c.muted }]}>{label}</Text></Pressable>; })}
    </View>
    <Text style={[type.label, { color: c.ink }]}>Email</Text><View style={field('email')}><Mail color={c.muted} size={20}/>
      <TextInput accessibilityLabel="Email" value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="email"
        editable={!props.busy} style={input} onFocus={() => setFocus('email')} onBlur={() => setFocus('')} returnKeyType={customer ? 'go' : 'next'} onSubmitEditing={customer ? submit : () => ref.current?.focus()}/>
    </View>
    {customer ? <Text style={[type.text, { color: c.muted, marginBottom: 8 }]}>We'll email you a 6-digit code</Text> : <>
      <Text style={[type.label, { color: c.ink, marginTop: 8 }]}>Password</Text><View style={field('password')}><LockKeyhole color={c.muted} size={20}/>
        <TextInput ref={ref} accessibilityLabel="Password" value={password} onChangeText={setPassword} autoComplete="current-password" autoCapitalize="none" autoCorrect={false}
          editable={!props.busy} secureTextEntry={!visible} style={input} onFocus={() => setFocus('password')} onBlur={() => setFocus('')} returnKeyType="go" onSubmitEditing={submit}/>
        <IconButton label={visible ? 'Hide password' : 'Show password'} onPress={() => show(!visible)}><Visibility color={c.ink} size={20}/></IconButton></View>
      <Pressable accessibilityRole="link" onPress={() => props.openPage('forgot')} style={{ alignSelf: 'flex-end', minHeight: 44, justifyContent: 'center' }}><Text style={[type.label, { color: c.muted }]}>Forgot password?</Text></Pressable></>}
    <Notice text={props.error}/><Action primary disabled={props.busy} label={customer ? (props.busy ? 'Sending…' : 'Send code') : (props.busy ? 'Signing in…' : 'Sign in')} onPress={submit}/>
    {!customer && <Pressable accessibilityRole="link" onPress={() => props.openPage('signup')} style={{ minHeight: 44, justifyContent: 'center', alignItems: 'center' }}>
      <Text style={{ color: c.muted }}>New business? <Text style={[type.label, { color: c.ink, textDecorationLine: 'underline' }]}>Create an account</Text></Text>
    </Pressable>}
  </AuthLayout>;
}
