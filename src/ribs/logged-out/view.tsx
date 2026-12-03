import { useRef, useState, type ComponentRef } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { Eye, EyeOff, LockKeyhole, Mail } from 'lucide-react-native';
import { Action, IconButton, Notice } from '../../ui';
import { size, space, type, useTheme } from '../../theme';
import { Illustration } from './illustration';

export function LoginView({ busy, error, signIn, openPage }: {
  busy: boolean; error: string; signIn: (email: string, password: string) => void; openPage: (route: 'forgot' | 'signup') => void;
}) {
  const c = useTheme();
  const { height } = useWindowDimensions();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [visible, show] = useState(false);
  const [focus, setFocus] = useState('');
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);
  const submit = () => signIn(email, password);
  const field = (name: string) => ({ flexDirection: 'row' as const, alignItems: 'center' as const, gap: 10,
    backgroundColor: c.tile, paddingHorizontal: 14, minHeight: 54, borderRadius: 16, borderWidth: 1, borderColor: focus === name ? c.focus : c.line });
  const input = [type.text, { flex: 1, color: c.ink, minHeight: 50 }];
  const Visibility = visible ? EyeOff : Eye;
  return <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, backgroundColor: c.dark ? '#25333b' : '#e4f2fa' }}>
      <View style={{ height: height * 0.45, paddingBottom: 24 }}><Illustration /></View>
      <View style={{ flexGrow: 1, alignItems: 'center', marginTop: -26, borderTopLeftRadius: 36, borderTopRightRadius: 36, backgroundColor: c.paper }}>
        <View style={{ width: '100%', maxWidth: size.form, padding: space.xl, gap: space.md }}>
          <Text accessibilityRole="header" style={[type.title, { color: c.ink }]}>Welcome back</Text>
          <Text style={[type.text, { color: c.muted, marginBottom: 6 }]}>Sign in to Blade</Text>
          <View style={field('email')}><Mail size={20} color={c.muted} />
            <TextInput accessibilityLabel="Email" placeholder="Email" placeholderTextColor={c.muted} style={input}
              value={email} onChangeText={setEmail} autoComplete="email" keyboardType="email-address" autoCapitalize="none" autoCorrect={false}
              editable={!busy} returnKeyType="next" onSubmitEditing={() => passwordRef.current?.focus()} onFocus={() => setFocus('email')} onBlur={() => setFocus('')} /></View>
          <View style={field('password')}><LockKeyhole size={20} color={c.muted} />
            <TextInput ref={passwordRef} accessibilityLabel="Password" placeholder="Password" placeholderTextColor={c.muted} style={input}
              value={password} onChangeText={setPassword} autoComplete="current-password" autoCapitalize="none" autoCorrect={false}
              secureTextEntry={!visible} editable={!busy} returnKeyType="go" onSubmitEditing={submit} onFocus={() => setFocus('password')} onBlur={() => setFocus('')} />
            <IconButton label={visible ? 'Hide password' : 'Show password'} onPress={() => show(!visible)}><Visibility size={18} color={c.ink} /></IconButton></View>
          <Pressable accessibilityRole="link" onPress={() => openPage('forgot')} style={{ alignSelf: 'flex-end', minHeight: 44, justifyContent: 'center' }}>
            <Text style={[type.label, { color: c.muted }]}>Forgot password?</Text></Pressable>
          <Action primary label={busy ? 'Signing in…' : 'Sign in'} onPress={submit} disabled={busy} />
          <Notice text={error} />
          <Pressable accessibilityRole="link" onPress={() => openPage('signup')} style={{ alignItems: 'center', minHeight: 48, justifyContent: 'center' }}>
            <Text style={{ color: c.muted }}>New to Blade? <Text style={[type.label, { color: c.ink, textDecorationLine: 'underline' }]}>Create an account</Text></Text>
          </Pressable>
        </View>
      </View>
    </ScrollView>
  </KeyboardAvoidingView>;
}
