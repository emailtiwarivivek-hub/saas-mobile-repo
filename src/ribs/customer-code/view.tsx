import { useEffect, useState } from 'react';
import { ActivityIndicator, Animated, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../../text';
import { Action, Notice } from '../../ui';
import { type, useTheme } from '../../theme';
import { Check } from 'lucide-react-native';
import { useBump, useCloseSheet, useShake } from '../../motion';
import { AuthLayout } from '../logged-out/view';
import type { PendingCodeOperation } from './interactor';

export function CustomerCodeView({ email, code, error, pending, resendAt, enter, resend, back }: {
  email: string; code: string; error: string; pending: PendingCodeOperation; resendAt: number; enter: (text: string) => void; resend: () => void; back: () => void;
}) {
  const busy = pending !== null;
  const c = useTheme();
  const close = useCloseSheet(back);
  const [now, tick] = useState(Date.now);
  const [focused, focus] = useState(false);
  const shake = useShake(error);
  const [firstSend] = useState(resendAt);
  const resent = useBump(resendAt, true);
  const seconds = Math.min(30, Math.max(0, Math.ceil((resendAt - now) / 1000)));
  useEffect(() => {
    const timer = setInterval(() => {
      const time = Date.now();
      tick(time);
      if (time >= resendAt) clearInterval(timer);
    }, 500);
    return () => clearInterval(timer);
  }, [resendAt]);
  return <AuthLayout plain back={back}><Text accessibilityRole="header" style={[type.heading, { color: c.ink }]}>Enter your code</Text>
    <Animated.View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, transform: [{ scale: resent }] }}>
      {resendAt !== firstSend && <Check size={16} color={c.success} strokeWidth={3} />}
      <Text accessibilityLiveRegion="polite" style={[type.text, { color: c.muted, flexShrink: 1 }]}>{resendAt !== firstSend ? 'New code sent to ' : 'Sent to '}{email}</Text>
    </Animated.View>
    <Animated.View style={{ flexDirection: 'row', gap: 8, marginVertical: 16, transform: [{ translateX: shake }] }}>
      {Array.from({ length: 6 }, (_, i) => {
        const active = focused && i === code.length;
        return <View key={i} accessible={false} importantForAccessibility="no-hide-descendants" aria-hidden
          style={{ flex: 1, height: 56, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c.tile, borderWidth: active ? 2 : 1.5, borderColor: error ? c.danger : active ? c.focus : code[i] ? c.ink : c.line }}>
          <Text style={[type.heading, { color: c.ink }]}>{code[i]}</Text></View>;
      })}
      <TextInput accessibilityLabel="Six-digit verification code" autoFocus autoComplete="one-time-code" textContentType="oneTimeCode" keyboardType="number-pad" value={code} onChangeText={enter}
        editable={!busy} selectTextOnFocus caretHidden onFocus={() => focus(true)} onBlur={() => focus(false)} style={[StyleSheet.absoluteFill, { opacity: 0.02, color: 'transparent' }]}/>
    </Animated.View><Notice text={error}/>{busy && <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><ActivityIndicator size="small" color={c.muted} /><Text style={{ color: c.muted }}>{pending === 'resend' ? 'Sending a new code' : 'Checking code'}</Text></View>}
    <Action disabled={busy || seconds > 0} label={seconds ? 'Resend code in ' + seconds + 's' : 'Resend code'} onPress={resend}/>
    <Action label="Use a different email" onPress={close}/>
  </AuthLayout>;
}
