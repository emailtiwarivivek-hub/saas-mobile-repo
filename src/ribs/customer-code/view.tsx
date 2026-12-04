import { useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { Action, Notice } from '../../ui';
import { type, useTheme } from '../../theme';
import { useCloseSheet } from '../../motion';
import { AuthLayout } from '../logged-out/view';

export function CustomerCodeView({ email, code, error, busy, resendAt, enter, resend, back }: {
  email: string; code: string; error: string; busy: boolean; resendAt: number; enter: (text: string) => void; resend: () => void; back: () => void;
}) {
  const c = useTheme();
  const close = useCloseSheet(back);
  const [now, tick] = useState(Date.now);
  const [focused, focus] = useState(false);
  const seconds = Math.max(0, Math.ceil((resendAt - now) / 1000));
  useEffect(() => {
    tick(Date.now());
    const timer = setInterval(() => {
      const time = Date.now();
      tick(time);
      if (time >= resendAt) clearInterval(timer);
    }, 500);
    return () => clearInterval(timer);
  }, [resendAt]);
  return <AuthLayout back={back}><Text accessibilityRole="header" style={[type.heading, { color: c.ink }]}>Enter your code</Text>
    <Text style={[type.text, { color: c.muted }]}>Sent to {email}</Text>
    <View style={{ flexDirection: 'row', gap: 8, marginVertical: 16 }}>
      {Array.from({ length: 6 }, (_, i) => <View key={i} accessible={false} importantForAccessibility="no-hide-descendants" aria-hidden
        style={{ flex: 1, height: 56, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c.tile, borderWidth: 1, borderColor: focused && i === code.length ? c.focus : c.line }}>
        <Text style={[type.heading, { color: c.ink }]}>{code[i]}</Text></View>)}
      <TextInput accessibilityLabel="Six-digit verification code" autoFocus autoComplete="one-time-code" textContentType="oneTimeCode" keyboardType="number-pad" value={code} onChangeText={enter}
        editable={!busy} selectTextOnFocus caretHidden onFocus={() => focus(true)} onBlur={() => focus(false)} style={[StyleSheet.absoluteFill, { opacity: 0.02, color: 'transparent' }]}/>
    </View><Notice text={error}/>{busy && <Text accessibilityLiveRegion="polite" style={{ color: c.muted }}>Please wait…</Text>}
    <Action disabled={busy || seconds > 0} label={seconds ? 'Resend code in ' + seconds + 's' : 'Resend code'} onPress={resend}/>
    <Action label="Use a different email" onPress={close}/>
  </AuthLayout>;
}
