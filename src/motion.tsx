import { createContext, useContext, useLayoutEffect, useEffect, useRef, useState, type RefObject, type ReactNode } from 'react';
import { AccessibilityInfo, BackHandler, Animated, Easing, PanResponder, Platform, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useTheme } from './theme';

/** Browsers have no native animation driver and warn when asked for it. */
export const nativeDriver = Platform.OS !== 'web';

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
  Animated.timing(value, { toValue, duration, easing: Easing.out(Easing.cubic), useNativeDriver: nativeDriver })
    .start(({ finished }) => { if (finished) done?.(); });
}

// The scope opens for the first content commit. Rows added by a refetch appear immediately.
const EntranceScope = createContext<{ count: number; open: boolean } | null>(null);
export const Refreshing = createContext(false);

export function EntranceGroup({ children }: { children: ReactNode }) {
  const scope = useRef({ count: 0, open: true }).current;
  useEffect(() => { scope.open = false; }, [scope]);
  return <EntranceScope.Provider value={scope}>{children}</EntranceScope.Provider>;
}

const timing = (value: Animated.Value, toValue: number, duration: number, native = true, delay = 0) =>
  Animated.timing(value, { toValue, duration, delay, easing: Easing.out(Easing.cubic), useNativeDriver: native && nativeDriver, isInteraction: false });

export function Entrance({ children }: { children: ReactNode }) {
  const scope = useContext(EntranceScope);
  const reduced = useReducedMotion();
  const progress = useRef(new Animated.Value(1)).current;
  useLayoutEffect(() => {
    if (reduced !== false || !scope?.open) { progress.setValue(1); return; }
    const index = scope.count++;
    progress.setValue(0);
    const animation = timing(progress, 1, 200, true, Math.min(index, 5) * 40);
    animation.start();
    return () => animation.stop();
  }, [progress, reduced, scope]);
  return <Animated.View style={{ opacity: progress, transform: [{ translateY:
    progress.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }] }}>{children}</Animated.View>;
}

// Layout and SVG properties use the JS driver. Transforms and opacity use the native driver.
export function useTransition(target: number, native = true, initial = target) {
  const reduced = useReducedMotion();
  const value = useRef(new Animated.Value(reduced === false ? initial : target)).current;
  useLayoutEffect(() => {
    if (reduced !== false) { value.setValue(target); return; }
    const animation = timing(value, target, 220, native);
    animation.start();
    return () => animation.stop();
  }, [value, target, native, reduced]);
  return value;
}

export function useBump(change: string | number, spring = false) {
  const reduced = useReducedMotion();
  const previous = useRef(change);
  const value = useRef(new Animated.Value(1)).current;
  useLayoutEffect(() => {
    const changed = previous.current !== change;
    previous.current = change;
    value.setValue(1);
    if (!changed || reduced !== false) return;
    const animation = Animated.sequence([timing(value, 1.08, 120), spring
      ? Animated.spring(value, { toValue: 1, speed: 48, bounciness: 0, useNativeDriver: nativeDriver, restSpeedThreshold: 0.1, restDisplacementThreshold: 0.005 })
      : timing(value, 1, 120)]);
    animation.start();
    return () => animation.stop();
  }, [change, value, reduced, spring]);
  return value;
}

export function usePressScale() {
  const reduced = useReducedMotion();
  const scale = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (reduced !== false) scale.setValue(1);
    return () => scale.stopAnimation();
  }, [reduced, scale]);
  return { scale, press: (held: boolean) => {
    if (reduced === false) animate(scale, held ? 0.95 : 1, held ? 90 : 160);
  } };
}

export function CountUp({ amount, format }: { amount: number; format: (amount: number) => string }) {
  const reduced = useReducedMotion();
  const [initial] = useState(() => ({ amount, animate: reduced === false }));
  const [shown, setShown] = useState(initial.animate ? 0 : amount);
  const completed = useRef(false);
  useLayoutEffect(() => {
    if (completed.current || !initial.animate || reduced !== false || amount !== initial.amount) {
      completed.current = true;
      setShown(amount);
      return;
    }
    const value = new Animated.Value(0);
    const id = value.addListener(({ value }) => setShown(value));
    const animation = timing(value, amount, 500, false);
    animation.start(({ finished }) => { if (finished) completed.current = true; });
    return () => { animation.stop(); value.removeListener(id); };
  }, [initial, amount, reduced]);
  return <>{format(reduced === false ? shown : amount)}</>;
}

export function RefreshRow({ revision, children }: { revision: unknown; children: ReactNode }) {
  const refreshing = useContext(Refreshing);
  const reduced = useReducedMotion();
  const before = useRef(revision);
  const wasRefreshing = useRef(false);
  const opacity = useRef(new Animated.Value(0)).current;
  const c = useTheme();
  useLayoutEffect(() => {
    if (refreshing) return;
    if (reduced === false && before.current !== revision && wasRefreshing.current) {
      opacity.setValue(0.14);
      animate(opacity, 0, 320);
    } else if (reduced !== false) opacity.setValue(0);
    before.current = revision;
  }, [refreshing, reduced, revision, opacity]);
  useLayoutEffect(() => { wasRefreshing.current = refreshing; }, [refreshing]);
  useEffect(() => () => opacity.stopAnimation(), [opacity]);
  return <View>{children}<Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, {
    borderRadius: c.cardRadius, backgroundColor: c.dark ? '#fff' : '#212121', opacity,
  }]} /></View>;
}

export function useShimmer() {
  const reduced = useReducedMotion();
  const opacity = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (reduced !== false) { opacity.setValue(1); return; }
    const loop = Animated.loop(Animated.sequence([timing(opacity, 0.5, 320), timing(opacity, 1, 320)]));
    loop.start();
    return () => loop.stop();
  }, [reduced, opacity]);
  return opacity;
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

export function useSheetClose(close?: () => void) {
  const handler = useContext(SheetClose);
  useLayoutEffect(() => {
    if (!handler) return;
    handler.current = close ?? null;
    return () => { handler.current = null; };
  });
}

/** `hasClose`: the sheet has its own close button, so screen readers skip the drag handle. */
export function Sheet({ children, dismiss, fit = false, hasClose = false }: { children: ReactNode; dismiss?: () => void; fit?: boolean; hasClose?: boolean }) {
  const c = useTheme();
  const { height } = useWindowDimensions();
  const reduced = useReducedMotion();
  const handle = usePressScale();
  const openingHeight = useRef(height).current;
  const y = useRef(new Animated.Value(reduced === false ? openingHeight : 0)).current;
  const close = () => { if (!dismiss) return; if (reduced !== false) dismiss(); else animate(y, height, 160, dismiss); };
  useSheetClose(dismiss ? close : undefined);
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
  return <Animated.View style={{ flex: fit ? undefined : 1, backgroundColor: c.flat ? c.page : c.paper, borderTopLeftRadius: 32, borderTopRightRadius: 32, overflow: 'hidden', transform: [{ translateY: y }] }}>
    <View {...pan.panHandlers} style={{ alignItems: 'center' }}>
      {dismiss ? <Animated.View style={{ width: '100%', transform: [{ scale: handle.scale }] }}><Pressable onPressIn={() => handle.press(true)} onPressOut={() => handle.press(false)} accessibilityRole="button" accessibilityLabel="Dismiss sheet" onPress={close}
        aria-hidden={hasClose} tabIndex={hasClose ? -1 : 0}
        style={{ height: 44, width: '100%', alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: c.line }} />
      </Pressable></Animated.View> : <View style={{ height: 24 }} />}
    </View>{children}
  </Animated.View>;
}

export function TabContent({ active, children }: { active: string; children: ReactNode }) {
  const reduced = useReducedMotion();
  const progress = useRef(new Animated.Value(1)).current;
  const last = useRef({ key: active, children });
  // Each visit to a tab has its own number, so coming back during the fade opens it fresh, not the copy fading out.
  const [visit, setVisit] = useState({ active, number: 0 });
  const [outgoing, setOutgoing] = useState<{ number: number; children: ReactNode } | null>(null);
  // Set while rendering, so the old tab stays mounted for its fade. Set from an effect, it was unmounted and built again.
  if (visit.active !== active) {
    setVisit({ active, number: visit.number + 1 });
    setOutgoing(reduced === false ? { number: visit.number, children: last.current.children } : null);
  } else if (outgoing && reduced !== false) setOutgoing(null);
  useLayoutEffect(() => {
    if (last.current.key !== active && reduced === false) {
      progress.setValue(0);
      animate(progress, 1, 160, () => setOutgoing(null));
    } else if (reduced !== false) progress.setValue(1);
    last.current = { key: active, children };
  }, [active, children, progress, reduced]);
  useEffect(() => () => progress.stopAnimation(), [progress]);
  return <View style={{ flex: 1 }}>
    {outgoing && <Animated.View key={outgoing.number} aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
      pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: Animated.subtract(1, progress) }]}>{outgoing.children}</Animated.View>}
    <Animated.View key={visit.number} style={{ flex: 1, opacity: progress }}>{children}</Animated.View>
  </View>;
}


/** A short side-to-side shake whenever `trigger` changes to a non-empty value (wrong code, failed submit). */
export function useShake(trigger: string) {
  const reduced = useReducedMotion();
  const x = useRef(new Animated.Value(0)).current;
  useLayoutEffect(() => {
    if (!trigger || reduced !== false) return;
    const step = (toValue: number) => Animated.timing(x, { toValue, duration: 50, easing: Easing.linear, useNativeDriver: nativeDriver });
    const animation = Animated.sequence([step(-8), step(8), step(-6), step(6), step(-3), step(0)]);
    animation.start();
    return () => { animation.stop(); x.setValue(0); };
  }, [trigger, x, reduced]);
  return x;
}
