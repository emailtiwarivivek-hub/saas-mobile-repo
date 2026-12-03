import { useRef, useState, type ComponentRef } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { Action, Brand, Notice } from '../../ui';
import { radius, size, space, ticket, type, useTheme } from '../../theme';

// A printed sample ticket on the sign-in counter. It contains no account data.
function Ticket() {
  const rule = { borderBottomWidth: 1, borderColor: ticket.line, borderStyle: 'dashed' } as const;
  return <View aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
    style={{ backgroundColor: ticket.paper, width: size.ticket, padding: space.xl, gap: space.md,
      transform: [{ rotate: '-6deg' }] }}>
    <Text style={[type.label, type.mono, { color: ticket.muted }]}>Order ticket</Text>
    <Text style={[type.title, type.mono, { color: ticket.ink }]}>#1042</Text>
    <View style={rule} />
    <Text style={[type.text, type.mono, { color: ticket.ink }]}>2 × Filter coffee</Text>
    <Text style={[type.text, type.mono, { color: ticket.ink }]}>1 × Masala dosa</Text>
    <View style={rule} />
    <Text style={[type.label, type.mono, { color: ticket.muted }]}>Table 04</Text>
  </View>;
}

export function LoginView({ busy, error, signIn }: { busy: boolean; error: string; signIn: (email: string, password: string) => void }) {
  const c = useTheme();
  const wide = useWindowDimensions().width >= size.desktop;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [focus, setFocus] = useState('');
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);
  const submit = () => signIn(email, password);
  const field = (key: string) => [type.text, { minHeight: size.control, paddingHorizontal: space.md, paddingVertical: space.sm,
    borderRadius: radius, borderWidth: 1, borderColor: focus === key ? c.focus : c.line, backgroundColor: c.paper, color: c.ink }];
  return <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: c.page }}>
      <View style={{ width: '100%', maxWidth: size.page, flexDirection: wide ? 'row' : 'column', padding: wide ? space.section : space.xl, gap: wide ? space.wide : space.xxl, alignItems: wide ? 'center' : 'stretch' }}>
        {wide ? <View style={{ flex: 1, minHeight: size.counter, backgroundColor: ticket.counter, padding: space.xxl, gap: space.xxl, borderRadius: radius, overflow: 'hidden' }}>
          <Brand color={ticket.paper} /><View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}><Ticket /></View>
        </View> : <View style={{ height: size.mobileCounter, padding: space.xl, justifyContent: 'center', backgroundColor: ticket.counter, borderRadius: radius, overflow: 'hidden' }}>
          <View pointerEvents="none" style={{ position: 'absolute', left: '60%', top: space.xl }}><Ticket /></View>
          <Brand color={ticket.paper} />
        </View>}
        <View style={{ flex: wide ? 1 : undefined, width: '100%', maxWidth: wide ? size.form : undefined, gap: space.xl }}>
          <Text accessibilityRole="header" style={[type.title, { color: c.ink }]}>Sign in to Blade</Text>
          <View style={{ gap: space.sm }}>
            <Text style={[type.label, { color: c.ink }]}>Email</Text>
            <TextInput accessibilityLabel="Email" value={email} onChangeText={setEmail} autoComplete="email" keyboardType="email-address"
              autoCapitalize="none" autoCorrect={false} editable={!busy} returnKeyType="next" onSubmitEditing={() => passwordRef.current?.focus()}
              onFocus={() => setFocus('email')} onBlur={() => setFocus('')} style={field('email')} />
          </View>
          <View style={{ gap: space.sm }}>
            <Text style={[type.label, { color: c.ink }]}>Password</Text>
            <TextInput accessibilityLabel="Password" ref={passwordRef} value={password} onChangeText={setPassword} autoComplete="current-password"
              autoCapitalize="none" secureTextEntry editable={!busy} returnKeyType="go" onSubmitEditing={submit}
              onFocus={() => setFocus('password')} onBlur={() => setFocus('')} style={field('password')} />
          </View>
          <Notice text={error} />
          <Action primary label={busy ? 'Signing in…' : 'Sign in'} onPress={submit} disabled={busy} />
        </View>
      </View>
    </ScrollView>
  </KeyboardAvoidingView>;
}
