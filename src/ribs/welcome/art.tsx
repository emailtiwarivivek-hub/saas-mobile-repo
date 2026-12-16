/** The drawing on the get started screen, measured on a 390 pt wide phone: a small phone on a dashed orbit, with each page's own circles around it. */
import { Fragment, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Animated, Easing, Image, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { useReducedMotion } from '../../motion';
import { introFont, Text } from '../../text';
import { space } from '../../theme';

export const INK = '#0a0a0b';
// A web loop marked for the native driver stops after one round.
export const NATIVE = Platform.OS !== 'web';
/** The drawing's height at full size, and the half of it above the phone's middle. */
const ART_HEIGHT = 396;
const ABOVE = 208;
const FLOAT = 6000;
const inputRange = Array.from({ length: 17 }, (_, n) => n / 16);

const tint = { peach: '#ffe4d6', aqua: '#d6f4f2', sky: '#dcebff', mint: '#ddf5e3', lilac: '#eadfff', rose: '#ffe0e8', lemon: '#fff3c4' };
// Line icons on a 24 × 24 grid.
const icons = {
  cup: 'M4 9H18V14A7 7 0 0 1 4 14ZM18 11H19.5A2.5 2.5 0 0 1 19.5 16H17.6M9 3V6.5M13 3V6.5',
  cutlery: 'M7 3V21M4 3V8A3 3 0 0 0 10 8V3M17 21V11H14C14 7.5 15 5 17 3.2',
  bed: 'M4 6V18M4 13.5H20M20 18V12.5C20 11 19 10 17.5 10H11.5V13.5',
  dumbbell: 'M6 5V19M18 5V19M6 12H18M3 8.5V15.5M21 8.5V15.5',
  cap: 'M12 5L22 10.3L12 15.6L2 10.3ZM6 12.8V17C8.5 19.3 15.5 19.3 18 17V12.8',
  cross: 'M9 3H15V9H21V15H15V21H9V15H3V9H9Z',
  box: 'M12 3L20 7.5V16.5L12 21L4 16.5V7.5ZM4 7.5L12 12L20 7.5M12 12V21',
  bag: 'M5 8H19L20 21H4ZM8.5 11V6.5A3.5 3.5 0 0 1 15.5 6.5V11',
  calendar: 'M4 5.5H20V20H4ZM4 10.5H20M8.5 3V7.5M15.5 3V7.5M9 15L11.2 17.2L15.5 13',
  bell: 'M6 16V10.5A6 6 0 0 1 18 10.5V16L20 18.5H4ZM10 21.5H14',
  pin: 'M12 21.5C8 17 5 13.5 5 10A7 7 0 0 1 19 10C19 13.5 16 17 12 21.5ZM9.5 10A2.5 2.5 0 1 0 14.5 10A2.5 2.5 0 1 0 9.5 10',
  star: 'M12 3L14.8 8.9L21 9.7L16.4 14L17.6 20.4L12 17.2L6.4 20.4L7.6 14L3 9.7L9.2 8.9Z',
  wallet: 'M4 7.5H20V20H4ZM4 7.5L16 4V7.5M15 13.8H16.5',
  bill: 'M6 3H18V21L15 19L12 21L9 19L6 21ZM9.5 8H14.5M9.5 12.5H14.5',
  ticket: 'M3 6H21V10A2 2 0 0 0 21 14V18H3V14A2 2 0 0 0 3 10ZM14.5 9V15',
  tick: 'M12 3A9 9 0 1 0 12 21A9 9 0 1 0 12 3ZM8 12.3L11 15L16 9.5',
};
type Swipe = Animated.AnimatedInterpolation<number>;
type Bubble = { icon: keyof typeof icons; fill: string; x: number; y: number; d: number };
// x and y: from the phone's middle to the circle's middle.
const bubbles: Bubble[][] = [
  [
    { icon: 'cup', fill: tint.peach, x: -21, y: -151, d: 100 },
    { icon: 'bed', fill: tint.sky, x: 109, y: -95, d: 58 },
    { icon: 'dumbbell', fill: tint.mint, x: 132, y: 26, d: 80 },
    { icon: 'box', fill: tint.lemon, x: 35, y: 157, d: 48 },
    { icon: 'cross', fill: tint.rose, x: -54, y: 141, d: 76 },
    { icon: 'cap', fill: tint.lilac, x: -134, y: 33, d: 88 },
    { icon: 'cutlery', fill: tint.aqua, x: -105, y: -99, d: 62 },
  ],
  [
    { icon: 'bell', fill: tint.lemon, x: 24, y: -139, d: 64 },
    { icon: 'calendar', fill: tint.lilac, x: 124, y: -62, d: 92 },
    { icon: 'star', fill: tint.mint, x: 113, y: 70, d: 54 },
    { icon: 'pin', fill: tint.sky, x: 18, y: 147, d: 84 },
    { icon: 'box', fill: tint.rose, x: -112, y: 88, d: 66 },
    { icon: 'bag', fill: tint.peach, x: -125, y: -56, d: 100 },
  ],
  [
    { icon: 'tick', fill: tint.mint, x: 34, y: -147, d: 88 },
    { icon: 'bill', fill: tint.sky, x: 128, y: -18, d: 72 },
    { icon: 'calendar', fill: tint.rose, x: 88, y: 112, d: 56 },
    { icon: 'ticket', fill: tint.peach, x: -44, y: 147, d: 96 },
    { icon: 'wallet', fill: tint.lemon, x: -130, y: 22, d: 84 },
    { icon: 'star', fill: tint.lilac, x: -92, y: -100, d: 54 },
  ],
];

/** One loop that every circle floats on, and one run that pops them in. Both rest when still or with reduced motion. */
function useFloat(still: boolean) {
  const calm = useReducedMotion();
  const reduced = still || calm;
  const [time] = useState(() => new Animated.Value(0));
  const [pop] = useState(() => new Animated.Value(still ? 1 : 0));
  useEffect(() => {
    if (reduced === null) return;
    if (reduced) { time.setValue(0); pop.setValue(1); return; }
    const enter = Animated.timing(pop, { toValue: 1, duration: 900, easing: Easing.linear, useNativeDriver: NATIVE });
    const loop = Animated.loop(Animated.timing(time, { toValue: 1, duration: FLOAT, easing: Easing.linear, useNativeDriver: NATIVE, isInteraction: false }));
    enter.start(); loop.start();
    return () => { enter.stop(); loop.stop(); };
  }, [pop, reduced, time]);
  return { time, pop };
}

function Floating({ bubble: { icon, fill, x, y, d }, index, page, width, scroll, time, pop }: {
  bubble: Bubble; index: number; page: number; width: number; scroll: Swipe; time: Animated.Value; pop: Animated.Value;
}) {
  const moving = useMemo(() => {
    const from = index * 0.08;
    return {
      float: time.interpolate({ inputRange, outputRange: inputRange.map(t => 4 * (Math.sin(2 * Math.PI * (t + index * 0.29)) - Math.sin(2 * Math.PI * index * 0.29))) }),
      // Bigger circles sit nearer, so they travel a little further than the page.
      slide: scroll.interpolate({ inputRange: [(page - 1) * width, page * width, (page + 1) * width], outputRange: [d, 0, -d] }),
      scale: pop.interpolate({ inputRange: [from, from + 0.3, from + 0.45].map(n => Math.min(n, 1)), outputRange: [0, 1.08, 1], extrapolate: 'clamp' }),
    };
  }, [d, index, page, pop, scroll, time, width]);
  const glyph = 16 + d * 0.18;
  return <Animated.View style={[styles.bubble, {
    width: d, height: d, borderRadius: d / 2, backgroundColor: fill, left: width / 2 + x - d / 2, top: ABOVE + y - d / 2,
    transform: [{ translateX: moving.slide }, { translateY: moving.float }, { scale: moving.scale }],
  }]}><Svg width={glyph} height={glyph} viewBox="0 0 24 24" fill="none"><Path d={icons[icon]} stroke={INK} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" /></Svg></Animated.View>;
}

const Bar = ({ w, dark = false }: { w: number; dark?: boolean }) => <View style={{ width: w, height: 4, borderRadius: 2, backgroundColor: dark ? INK : '#c9cbd1' }} />;

/** The part that stays put while the pages slide: the orbit and the phone, whose screen fades from page to page. */
function Phone({ width, scroll }: { width: number; scroll: Swipe }) {
  return <View pointerEvents="none" style={StyleSheet.absoluteFill}>
    <Svg width={240} height={240} style={{ position: 'absolute', left: width / 2 - 120, top: ABOVE - 120 }}>
      <Circle cx={120} cy={120} r={119} fill="none" stroke="rgba(255, 255, 255, 0.16)" strokeWidth={1} strokeDasharray="3 3" />
    </Svg>
    <View style={[styles.phone, { left: width / 2 - 57 }]}><View style={styles.glass}>
      <View style={styles.island} />
      <View style={styles.bar}><Bar w={40} dark /><View style={styles.avatar} /></View>
      {screens.map((screen, n) => <Animated.View key={n} style={[styles.screen, {
        opacity: scroll.interpolate({ inputRange: [(n - 0.5) * width, n * width, (n + 0.5) * width], outputRange: [0, 1, 0], extrapolate: 'clamp' }),
      }]}>{screen}</Animated.View>)}
    </View></View>
  </View>;
}

/**
 * The drawing, scaled to the room its parent leaves. `swipe` is how far the pages have moved, in screen points;
 * without it the first page stands still.
 */
export function Artwork({ swipe }: { swipe?: Animated.Value }) {
  const { width } = useWindowDimensions();
  const [height, setHeight] = useState(0);
  const [rest] = useState(() => new Animated.Value(0));
  const { time, pop } = useFloat(!swipe);
  // Too small to read, as above an open keyboard: draw nothing.
  const fit = height < 140 ? 0 : Math.min(width / 390, height / ART_HEIGHT, 1.3);
  // The drawing works in its own points, so it gets the swipe in those too.
  const page = fit ? width / fit : 0;
  const scroll = useMemo(() => (swipe ?? rest).interpolate({ inputRange: [0, width], outputRange: [0, page] }), [page, rest, swipe, width]);
  return <View pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants" aria-hidden style={styles.stage} onLayout={event => setHeight(event.nativeEvent.layout.height)}>
    {fit ? <View style={{ position: 'absolute', width: page, height: ART_HEIGHT, left: (width - page) / 2, top: (height - ART_HEIGHT) / 2, transform: [{ scale: fit }] }}>
      <Phone width={page} scroll={scroll} />
      {(swipe ? bubbles : bubbles.slice(0, 1)).map((group, n) => <Animated.View key={n} style={[StyleSheet.absoluteFill, { transform: [{ translateX: scroll.interpolate({ inputRange: [0, page], outputRange: [n * page, (n - 1) * page] }) }] }]}>
        {group.map((bubble, index) => <Floating key={bubble.icon} bubble={bubble} index={index} page={n} width={page} scroll={scroll} time={time} pop={pop} />)}
      </Animated.View>)}
    </View> : null}
  </View>;
}

/** The ringed mark and name on the black screens before sign-in. */
export function IntroBrand() {
  return <View style={styles.brand}>
    <View style={styles.ring}><Image accessible={false} source={require('../../../assets/razorbill-black.png')} style={styles.mark} /></View>
    <Text style={styles.name}>Blade</Text>
  </View>;
}

const styles = StyleSheet.create({
  stage: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 44 },
  ring: { width: 36, height: 36, borderRadius: 18, borderWidth: 1.5, borderColor: '#3a3a40', alignItems: 'center', justifyContent: 'center' },
  mark: { width: 33, height: 33 },
  name: { fontFamily: introFont.title, fontSize: 18, lineHeight: 24, color: '#ffffff' },
  bubble: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  phone: { position: 'absolute', top: ABOVE - 93, width: 114, height: 186, padding: 6, borderRadius: 31, borderCurve: 'continuous', backgroundColor: '#1c1c1f', borderWidth: 1, borderColor: '#3a3a40' },
  glass: { flex: 1, borderRadius: 24, borderCurve: 'continuous', backgroundColor: '#ffffff', overflow: 'hidden' },
  island: { position: 'absolute', top: 10, alignSelf: 'center', width: 34, height: 8, borderRadius: 4, backgroundColor: INK },
  bar: { position: 'absolute', top: 25, left: 10, right: 9, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  avatar: { width: 12, height: 12, borderRadius: 6, backgroundColor: INK },
  screen: { position: 'absolute', top: 44, left: 8, right: 8, bottom: 10, gap: 7 },
  panel: { borderRadius: 9, borderCurve: 'continuous', backgroundColor: '#f5f6f8' },
  line: { height: 25, flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 6 },
  disc: { width: 18, height: 18, borderRadius: 9 },
  bars: { gap: 3.5 },
  cta: { height: 18, marginTop: 4, borderRadius: 9, backgroundColor: INK },
  steps: { flex: 1, justifyContent: 'space-evenly', paddingLeft: 8 },
  rail: { position: 'absolute', left: 14.5, top: 18, bottom: 18, width: 1.5, backgroundColor: '#d4d6dc' },
  step: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  node: { width: 14, height: 14, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
  pass: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 9 },
  code: { flexDirection: 'row', gap: 1.6 },
  pair: { flexDirection: 'row', gap: 6 },
  half: { flex: 1, height: 26, borderRadius: 9, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center' },
});

// What the small phone shows on each page.
const screens: ReactNode[] = [
  <Fragment key="places">
    {([[tint.peach, 38, 26], [tint.mint, 31, 38], [tint.lemon, 43, 21]] as const).map(([fill, a, b]) => <View key={fill} style={[styles.panel, styles.line]}>
      <View style={[styles.disc, { backgroundColor: fill }]} /><View style={styles.bars}><Bar w={a} dark /><Bar w={b} /></View>
    </View>)}
    <View style={styles.cta} />
  </Fragment>,
  <View key="progress" style={[styles.panel, styles.steps]}>
    <View style={styles.rail} />
    {([[tint.mint, 40, 24], [tint.mint, 34, 30], [tint.lilac, 44, 20], ['#e3e5ea', 30, 26]] as const).map(([fill, a, b], n) => <View key={n} style={styles.step}>
      <View style={[styles.node, { backgroundColor: fill }]}>{n < 2 ? <Svg width={9} height={9} viewBox="0 0 24 24" fill="none"><Path d="M5 12.5L10 17.5L19 7" stroke={INK} strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" /></Svg> : null}</View>
      <View style={styles.bars}><Bar w={a} dark={n < 3} /><Bar w={b} /></View>
    </View>)}
  </View>,
  <Fragment key="pass">
    <View style={[styles.panel, styles.pass]}>
      <View style={styles.code}>{[3, 1, 2, 1, 1, 3, 1, 2, 3, 1, 1, 2, 1, 3, 1, 2].map((w, n) => <View key={n} style={{ width: w * 1.35, height: 46, backgroundColor: INK }} />)}</View>
      <Bar w={42} dark />
    </View>
    <View style={styles.pair}>{[tint.lemon, tint.sky].map(fill => <View key={fill} style={[styles.half, { backgroundColor: fill }]}><Bar w={22} dark /></View>)}</View>
  </Fragment>,
];
