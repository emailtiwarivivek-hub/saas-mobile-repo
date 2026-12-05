import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, View } from 'react-native';
import { Text } from './text';
import { Check } from 'lucide-react-native';
import { useReducedMotion } from './motion';
import { useTheme } from './theme';

type Toast = { text: string; id: number };
let show: ((toast: Toast) => void) | null = null;
let next = 0;
/** Confirms a submit that succeeded: a pill slides up with a tick, waits, then leaves. */
export const showToast = (text: string) => { AccessibilityInfo.announceForAccessibility(text); show?.({ text, id: ++next }); };

export function ToastHost() {
  const [toast, setToast] = useState<Toast | null>(null);
  useEffect(() => { show = setToast; return () => { show = null; }; }, []);
  return toast ? <ToastView key={toast.id} text={toast.text} done={() => setToast(null)} /> : null;
}

function ToastView({ text, done }: { text: string; done: () => void }) {
  const c = useTheme();
  const reduced = useReducedMotion();
  const progress = useRef(new Animated.Value(0)).current;
  const finish = useRef(done);
  useLayoutEffect(() => { finish.current = done; }, [done]);
  useLayoutEffect(() => {
    const ease = (toValue: number, duration: number) =>
      Animated.timing(progress, { toValue, duration: reduced === false ? duration : 0, easing: Easing.out(Easing.cubic), useNativeDriver: true });
    const animation = Animated.sequence([ease(1, 240), Animated.delay(1800), ease(0, 180)]);
    animation.start(({ finished }) => { if (finished) finish.current(); });
    return () => animation.stop();
  }, [progress, reduced]);
  const fill = c.dark ? '#f5f6f7' : '#111214';
  const ink = c.dark ? '#111214' : '#ffffff';
  return <View pointerEvents="none" style={{ position: 'absolute', left: 16, right: 16, bottom: 88, alignItems: 'center' }}>
    <Animated.View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, paddingLeft: 10, paddingRight: 16,
      borderRadius: 24, backgroundColor: fill, maxWidth: 420, opacity: progress,
      boxShadow: '0px 6px 20px rgba(0,0,0,0.18)',
      transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) },
        { scale: progress.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }) }] }}>
      <View style={{ width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c.success }}>
        <Check size={15} color="#ffffff" strokeWidth={3} />
      </View>
      <Text numberOfLines={2} style={{ color: ink, fontSize: 14, lineHeight: 20, fontWeight: '500', flexShrink: 1 }}>{text}</Text>
    </Animated.View>
  </View>;
}
