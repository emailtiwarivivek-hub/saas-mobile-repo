import { useEffect, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../../text';
import { Action, Notice } from '../../ui';
import { space, useTheme } from '../../theme';
import { Check } from 'lucide-react-native';
import { Entrance, EntranceGroup, useBump, useCloseSheet, useShake } from '../../motion';
import { AuthLayout, introCopy } from '../logged-out/view';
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
  return <AuthLayout back={back}><EntranceGroup>
    <Entrance><Text accessibilityRole="header" style={[introCopy.title, { color: c.ink }]}>Enter your code</Text></Entrance>
    <Animated.View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: space.xs, transform: [{ scale: resent }] }}>
      <Check size={16} color={c.success} strokeWidth={3} />
      <Text accessibilityLiveRegion="polite" style={[introCopy.text, { color: c.muted, flexShrink: 1 }]}>{resendAt !== firstSend ? 'New code sent to ' : 'Sent to '}{email}</Text>
    </Animated.View>
    <Entrance><Animated.View style={{ flexDirection: 'row', gap: space.sm, marginVertical: space.lg, transform: [{ translateX: shake }] }}>
      {Array.from({ length: 6 }, (_, i) => {
        const active = focused && i === code.length;
        return <View key={i} accessible={false} importantForAccessibility="no-hide-descendants" aria-hidden
          style={{ flex: 1, height: 60, borderRadius: c.buttonRadius, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center', backgroundColor: c.paper, borderWidth: active || error ? 2 : 1, borderColor: error ? c.danger : active ? c.focus : code[i] ? c.subtle : c.line }}>
          <Text style={{ fontSize: 24, lineHeight: 30, fontWeight: '600', fontVariant: ['tabular-nums'], color: c.ink }}>{code[i]}</Text></View>;
      })}
      <TextInput accessibilityLabel="Six-digit verification code" autoFocus autoComplete="one-time-code" textContentType="oneTimeCode" keyboardType="number-pad" value={code} onChangeText={enter}
        editable={!busy} selectTextOnFocus caretHidden onFocus={() => focus(true)} onBlur={() => focus(false)} style={[StyleSheet.absoluteFill, { opacity: 0.02, color: c.paper }]}/>
    </Animated.View></Entrance>
    <Notice text={error} tone="danger" />
    <Entrance><Action primary large loading={busy} disabled={seconds > 0}
      label={pending === 'verify' ? 'Checking code' : pending === 'resend' ? 'Sending a new code' : seconds > 0 ? 'Resend code in ' + seconds + 's' : 'Resend code'} onPress={resend} /></Entrance>
    <Action large label="Use a different email" onPress={close}/>
  </EntranceGroup></AuthLayout>;
}
