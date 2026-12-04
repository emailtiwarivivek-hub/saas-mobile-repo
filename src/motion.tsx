import { createContext, useContext, useLayoutEffect, useEffect, useRef, useState, type RefObject, type ReactNode } from 'react';
import { AccessibilityInfo, BackHandler, Animated, Easing, PanResponder, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useTheme } from './theme';

const MotionPreference = createContext<boolean | null>(null);
export const useReducedMotion = () => useContext(MotionPreference);

export function MotionProvider({ children }: { children: ReactNode }) {
  const [reduced, set] = useState<boolean | null>(null);
  useEffect(() => {
    let pending = true;
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', value => { pending = false; set(value); });
    void AccessibilityInfo.isReduceMotionEnabled().then(value => { if (pending) set(value); }).catch(() => { if (pending) set(true); });
    return () => { pending = false; sub?.remove(); };
  }, []);
  return <MotionPreference.Provider value={reduced}>{children}</MotionPreference.Provider>;
}

export function animate(value: Animated.Value, toValue: number, duration: number, done?: () => void) {
  Animated.timing(value, { toValue, duration, easing: Easing.out(Easing.cubic), useNativeDriver: true })
    .start(({ finished }) => { if (finished) done?.(); });
}

const SheetClose = createContext<RefObject<(() => void) | null> | null>(null);

// Installed by a router only when the attached sheet has a previous screen.
export function SheetNavigation({ enabled, children }: { enabled: boolean; children: ReactNode }) {
  const handler = useRef<(() => void) | null>(null);
  useEffect(() => {
    if (!enabled) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!handler.current) return false;
      handler.current();
      return true;
    });
    return () => sub.remove();
  }, [enabled]);
  return <SheetClose.Provider value={handler}>{children}</SheetClose.Provider>;
}

export function useCloseSheet(fallback?: () => void) {
  const ref = useContext(SheetClose);
  return () => (ref?.current ?? fallback)?.();
}

export function Sheet({ children, dismiss }: { children: ReactNode; dismiss?: () => void }) {
  const c = useTheme();
  const { height } = useWindowDimensions();
  const reduced = useReducedMotion();
  const openingHeight = useRef(height).current;
  const y = useRef(new Animated.Value(reduced === false ? openingHeight : 0)).current;
  const handler = useContext(SheetClose);
  const close = () => { if (dismiss) reduced !== false ? dismiss() : animate(y, height, 160, dismiss); };
  useLayoutEffect(() => {
    if (!handler) return;
    handler.current = dismiss ? close : null;
    return () => { handler.current = null; };
  });
  useEffect(() => {
    if (reduced === false) { y.setValue(openingHeight); animate(y, 0, 220); }
    else y.setValue(0);
    return () => y.stopAnimation();
  }, [reduced, y, openingHeight]);
  const pan = PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_, g) => !!dismiss && g.dy > 5 && Math.abs(g.dx) < g.dy,
    onPanResponderMove: (_, g) => y.setValue(Math.max(0, g.dy)),
    onPanResponderRelease: (_, g) => { if (g.dy > 64 || g.vy > 0.8) close(); else if (reduced) y.setValue(0); else animate(y, 0, 160); },
    onPanResponderTerminate: () => animate(y, 0, reduced ? 0 : 160),
  });
  return <Animated.View style={{ flex: 1, backgroundColor: c.paper, borderTopLeftRadius: 32, borderTopRightRadius: 32, overflow: 'hidden', transform: [{ translateY: y }] }}>
    <View {...pan.panHandlers} style={{ alignItems: 'center' }}>
      <Pressable disabled={!dismiss} accessible={!!dismiss} accessibilityRole="button" accessibilityLabel="Dismiss sheet" onPress={close}
        style={{ height: dismiss ? 44 : 24, width: '100%', alignItems: 'center', justifyContent: 'center' }}>
        {dismiss && <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: c.line }} />}
      </Pressable>
    </View>{children}
  </Animated.View>;
}

export function TabContent({ active, children }: { active: string; children: ReactNode }) {
  const reduced = useReducedMotion();
  const progress = useRef(new Animated.Value(1)).current;
  const last = useRef({ key: active, children });
  const [outgoing, setOutgoing] = useState<typeof last.current | null>(null);
  useLayoutEffect(() => {
    if (last.current.key !== active && reduced === false) {
      setOutgoing(last.current);
      progress.setValue(0);
      animate(progress, 1, 160, () => setOutgoing(null));
    } else if (reduced !== false) {
      progress.setValue(1);
      setOutgoing(null);
    }
    last.current = { key: active, children };
  }, [active, children, progress, reduced]);
  useEffect(() => () => progress.stopAnimation(), [progress]);
  return <View style={{ flex: 1 }}>
    {outgoing && outgoing.key !== active && <Animated.View key={outgoing.key} aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
      pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: Animated.subtract(1, progress) }]}>{outgoing.children}</Animated.View>}
    <Animated.View key={active} style={{ flex: 1, opacity: progress }}>{children}</Animated.View>
  </View>;
}

