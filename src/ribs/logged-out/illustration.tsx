import { useId, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

export const BACKDROP_BASE = '#0a0a0b';

/** One unit sizes the whole glow, so it never distorts or drops into the lower text area. */
const glowUnit = (w: number, h: number) => Math.min(w, h * 0.46);
/** Where the rim line ends; text starts below this. */
export const glowHeight = (w: number, h: number) => glowUnit(w, h) * 0.9;

/** Full-bleed near-black backdrop with a soft upper-right warm orange glow and a curved rim line. */
export function WelcomeBackdrop() {
  const [box, setBox] = useState({ w: 0, h: 0 });
  const id = 'wb' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const { w, h } = box;
  const unit = glowUnit(w, h);
  const ember = { cx: w - unit * 0.24, cy: unit * 0.34, r: unit * 0.9 };
  const orange = { cx: w - unit * 0.1, cy: unit * 0.26, r: unit * 0.68 };
  const amber = { cx: w - unit * 0.08, cy: unit * 0.36, r: unit * 0.46 };
  const rimStartX = w - unit * 0.62;
  const rimStartY = unit * 0.8;
  const rimCtrlX = w - unit * 0.24;
  const rimCtrlY = unit * 0.99;
  const rimEndY = unit * 0.76;
  const rimPath = `M${rimStartX.toFixed(1)} ${rimStartY.toFixed(1)} Q${rimCtrlX.toFixed(1)} ${rimCtrlY.toFixed(1)} ${w.toFixed(1)} ${rimEndY.toFixed(1)}`;
  return (
    <View
      pointerEvents="none"
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      aria-hidden
      style={styles.backdrop}
      onLayout={e => {
        const { width, height } = e.nativeEvent.layout;
        setBox(prev => (prev.w === width && prev.h === height ? prev : { w: width, h: height }));
      }}
    >
      {w > 0 && h > 0 ? (
        <Svg width={w} height={h}>
          <Defs>
            <RadialGradient id={`${id}e`} cx={ember.cx} cy={ember.cy} fx={ember.cx} fy={ember.cy} r={ember.r} gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor="#6b2413" stopOpacity={0.86} />
              <Stop offset="0.2" stopColor="#6b2413" stopOpacity={0.66} />
              <Stop offset="0.4" stopColor="#6b2413" stopOpacity={0.4} />
              <Stop offset="0.58" stopColor="#6b2413" stopOpacity={0.2} />
              <Stop offset="0.74" stopColor="#6b2413" stopOpacity={0.075} />
              <Stop offset="0.88" stopColor="#6b2413" stopOpacity={0.018} />
              <Stop offset="1" stopColor="#6b2413" stopOpacity={0} />
            </RadialGradient>
            <RadialGradient id={`${id}o`} cx={orange.cx} cy={orange.cy} fx={orange.cx} fy={orange.cy} r={orange.r} gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor="#f0702a" stopOpacity={0.86} />
              <Stop offset="0.18" stopColor="#f0702a" stopOpacity={0.68} />
              <Stop offset="0.36" stopColor="#f0702a" stopOpacity={0.44} />
              <Stop offset="0.54" stopColor="#f0702a" stopOpacity={0.22} />
              <Stop offset="0.72" stopColor="#f0702a" stopOpacity={0.08} />
              <Stop offset="0.86" stopColor="#f0702a" stopOpacity={0.018} />
              <Stop offset="1" stopColor="#f0702a" stopOpacity={0} />
            </RadialGradient>
            <RadialGradient id={`${id}a`} cx={amber.cx} cy={amber.cy} fx={amber.cx} fy={amber.cy} r={amber.r} gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor="#e39a45" stopOpacity={0.54} />
              <Stop offset="0.2" stopColor="#e39a45" stopOpacity={0.4} />
              <Stop offset="0.4" stopColor="#e39a45" stopOpacity={0.23} />
              <Stop offset="0.58" stopColor="#e39a45" stopOpacity={0.1} />
              <Stop offset="0.74" stopColor="#e39a45" stopOpacity={0.032} />
              <Stop offset="0.88" stopColor="#e39a45" stopOpacity={0.006} />
              <Stop offset="1" stopColor="#e39a45" stopOpacity={0} />
            </RadialGradient>
            <LinearGradient id={`${id}r`} x1={rimStartX} y1={0} x2={w} y2={0} gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor="#f0702a" stopOpacity={0} />
              <Stop offset="0.22" stopColor="#f0702a" stopOpacity={0.28} />
              <Stop offset="0.52" stopColor="#f7a066" stopOpacity={0.82} />
              <Stop offset="0.78" stopColor="#ffd7b5" stopOpacity={0.95} />
              <Stop offset="0.93" stopColor="#f0702a" stopOpacity={0.42} />
              <Stop offset="1" stopColor="#f0702a" stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Rect x={0} y={0} width={w} height={h} fill={BACKDROP_BASE} />
          <Rect x={0} y={0} width={w} height={h} fill={`url(#${id}e)`} />
          <Rect x={0} y={0} width={w} height={h} fill={`url(#${id}o)`} />
          <Rect x={0} y={0} width={w} height={h} fill={`url(#${id}a)`} />
          <Path d={rimPath} fill="none" stroke={`url(#${id}r)`} strokeWidth={1.5} strokeLinecap="round" />
        </Svg>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: BACKDROP_BASE,
  },
});
