/** Rows of BLADE for the screens before sign-in: a wave of stretching runs through the letters while the rows drift, in a seamless loop. */
import { memo, useEffect, useMemo, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useReducedMotion } from '../../motion';

export const BACKDROP_BASE = '#0a0a0b';
const LETTER = '#ffffff';
const LOOP = 7000;
const FRAMES = 40;
const GAP = 5;
/** How far a letter grows and shrinks, as a share of the word. */
const STRETCH = 0.09;

// Drawn on a 100 × 100 square and stretched to fit; `share` is the letter's resting part of the word (they add up to 1).
const letters = [
  { share: 0.21, d: 'M0 0H60C84 0 96 10 96 27C96 38 90 46 79 49C92 52 100 61 100 73C100 91 86 100 61 100H0ZM40 23V39H53C60 39 63 36 63 31C63 26 60 23 53 23ZM40 60V77H55C62 77 65 74 65 68.5C65 63 62 60 55 60Z' },
  { share: 0.18, d: 'M0 0H44V72H100V100H0Z' },
  { share: 0.22, d: 'M28 0H72L100 100H60L56 82H44L40 100H0ZM50 27L43 60H57Z' },
  { share: 0.21, d: 'M0 0H48C82 0 100 18 100 50C100 82 82 100 48 100H0ZM40 26V74H47C58 74 62 66 62 50C62 34 58 26 47 26Z' },
  { share: 0.18, d: 'M0 0H100V26H42V37H92V62H42V74H100V100H0Z' },
];
const widest = (share: number, word: number) => (share + STRETCH) * word - GAP;
const inputRange = Array.from({ length: FRAMES + 1 }, (_, n) => n / FRAMES);

/** Where every letter is, frame by frame. The five waves cancel out, so the word keeps its width and its copies stay joined. */
function tracks(word: number, phase: number) {
  const widths = inputRange.map(t => letters.map(({ share }, i) =>
    (share + STRETCH * Math.cos(2 * Math.PI * (t + phase - i / letters.length))) * word));
  return letters.map(({ share }, i) => {
    const full = widest(share, word);
    const scale = widths.map(row => (row[i] - GAP) / full);
    // Scaling happens around the middle, so move the letter back to its left edge.
    const x = widths.map((row, n) => row.slice(0, i).reduce((sum, w) => sum + w, 0) - full * (1 - scale[n]) / 2);
    return { x, scale };
  });
}

const Row = memo(function Row({ time, word, height, copies, index }: { time: Animated.Value; word: number; height: number; copies: number; index: number }) {
  const moving = useMemo(() => tracks(word, index * 0.37).map(({ x, scale }) => ({
    translateX: time.interpolate({ inputRange, outputRange: x }), scaleX: time.interpolate({ inputRange, outputRange: scale }),
  })), [time, word, index]);
  const drift = useMemo(() => time.interpolate({ inputRange: [0, 1], outputRange: index % 2 ? [-word, 0] : [0, -word] }), [time, word, index]);
  return <Animated.View style={{ height, marginBottom: GAP, transform: [{ translateX: drift }] }}>
    {Array.from({ length: copies }, (_, copy) => <View key={copy} style={[styles.word, { left: copy * word }]}>
      {letters.map(({ share, d }, i) => {
        // Drawn at its widest and only ever squeezed, so the edges stay sharp.
        const full = widest(share, word);
        return <Animated.View key={i} style={[styles.letter, { width: full, height, transform: [{ translateX: moving[i].translateX }, { scaleX: moving[i].scaleX }] }]}>
          <Svg width={full} height={height} viewBox="0 0 100 100" preserveAspectRatio="none"><Path d={d} fill={LETTER} fillRule="evenodd" /></Svg>
        </Animated.View>;
      })}
    </View>)}
  </Animated.View>;
});

/** Fills its parent, which decides how much of it shows. Stands still when the phone asks for less motion. */
export function TypeRepeater() {
  const { width } = useWindowDimensions();
  const [height, setHeight] = useState(0);
  const reduced = useReducedMotion();
  const [time] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (reduced !== false) { time.setValue(0); return; }
    // On web a loop marked for the native driver stops after one round.
    const loop = Animated.loop(Animated.timing(time, { toValue: 1, duration: LOOP, easing: Easing.linear, useNativeDriver: Platform.OS !== 'web', isInteraction: false }));
    loop.start();
    return () => loop.stop();
  }, [reduced, time]);
  const word = Math.min(Math.round(width * 1.15), 620);
  const rowHeight = Math.round(word * 0.25);
  const copies = Math.ceil(width / word) + 1;
  const rows = height > 0 ? Math.ceil(height / (rowHeight + GAP)) + 1 : 0;
  return <View onLayout={event => setHeight(event.nativeEvent.layout.height)} pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants" aria-hidden style={styles.fill}>
    {/* The first row starts above the edge, so the pattern looks cut from something larger. */}
    <View style={{ marginTop: -Math.round(rowHeight * 0.55) }}>
      {Array.from({ length: rows }, (_, n) => <Row key={n} index={n} time={time} word={word} height={rowHeight} copies={copies} />)}
    </View>
  </View>;
}

const styles = StyleSheet.create({
  fill: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  word: { position: 'absolute', top: 0 },
  letter: { position: 'absolute', left: 0, top: 0 },
});
