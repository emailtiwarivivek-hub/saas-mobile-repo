import { useId, useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

export const WELCOME_GRADIENT = {
  /** Black backdrop running under the status bar, easing to graphite. */
  start: '#0b0b0c',
  mid: '#16161a',
  end: '#26262b',
  /** Soft grey transition before fading into the light surface. */
  fade: '#8d8d93',
  /** White circle (with a black arrow) on the black Get started button. */
  accent: '#ffffff',
  /** Four slightly different graphite pairs for the 2x2 shapes. */
  shapes: [
    ['#1c1c20', '#2a2a2f'],
    ['#232328', '#323238'],
    ['#2a2a2f', '#3a3a41'],
    ['#313137', '#43434a'],
  ] as const,
} as const;

const rr = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`;

const receiptPath = [
  'M-18 -36H18Q28 -36 28 -26V34L21 26L14 34L7 26L0 34L-7 26L-14 34L-21 26L-28 34V-26Q-28 -36 -18 -36Z',
  rr(-16, -19, 32, 7, 3.5),
  rr(-16, -4, 32, 7, 3.5),
  rr(-16, 11, 20, 7, 3.5),
].join(' ');

const calendarBodyPath = [
  rr(-34, -24, 68, 58, 13),
  rr(-24, -10, 48, 5, 2.5),
  rr(-21, 2, 10, 10, 3),
  rr(-5, 2, 10, 10, 3),
  rr(11, 2, 10, 10, 3),
  rr(-21, 17, 10, 10, 3),
  rr(-5, 17, 10, 10, 3),
  rr(11, 17, 10, 10, 3),
].join(' ');

const walletBodyPath = [
  rr(-34, -20, 68, 48, 13),
  rr(6, -6, 22, 20, 10),
].join(' ');

const razorbillWing = 'M36.4 50.5L37.6 50.8L38.8 51.1L40.0 51.1L41.2 51.4L42.4 51.7L43.6 52.0L44.8 52.3L46.0 52.6L47.2 52.9L48.4 53.2L49.6 53.5L50.8 53.8L52.0 54.1L53.2 54.4L54.4 54.7L55.6 55.0L56.8 55.3L58.0 55.6L59.2 55.9L60.4 56.5L61.6 56.8L62.8 57.1L64.0 57.4L65.2 58.0L66.4 58.3L67.6 58.6L68.8 58.9L70.0 59.5L71.2 59.8L72.4 60.1L73.6 60.7L74.8 61.0L76.0 61.6L77.2 61.9L78.4 62.2L79.6 60.4L80.8 58.9L82.0 57.7L83.2 56.8L84.4 56.2L85.6 55.9L86.8 55.6L88.0 55.3L89.2 55.6L90.4 55.9L91.6 56.5L92.8 57.1L94.0 58.0L95.2 59.2L96.4 60.7L97.6 62.2L98.8 61.9L100.0 61.3L101.2 61.0L102.4 60.4L103.6 60.1L104.8 59.8L106.0 59.2L107.2 58.9L108.4 58.6L109.6 58.0L110.8 57.7L112.0 57.4L113.2 57.1L114.4 56.8L115.6 56.2L116.8 55.9L118.0 55.6L119.2 55.3L120.4 55.0L121.6 54.7L122.8 54.4L124.0 54.1L125.2 53.8L126.4 53.5L127.6 53.2L128.8 52.9L130.0 52.6L131.2 52.3L132.4 52.0L133.6 51.7L134.8 51.4L136.0 51.1L137.2 51.1L138.4 50.8L139.3 50.5L139.3 57.1L138.4 57.4L137.2 57.7L136.0 57.7L134.8 58.0L133.6 58.3L132.4 58.6L131.2 58.9L130.0 59.5L128.8 59.8L127.6 60.1L126.4 60.4L125.2 60.7L124.0 61.0L122.8 61.6L121.6 61.9L120.4 62.2L119.2 62.8L118.0 63.1L116.8 63.4L115.6 63.7L114.4 64.3L113.2 64.6L112.0 64.9L110.8 65.5L109.6 65.8L108.4 66.1L107.2 66.7L106.0 67.0L104.8 67.3L103.6 67.6L102.4 68.2L101.2 68.5L100.0 68.8L98.8 69.4L97.6 69.7L96.4 68.2L95.2 66.7L94.0 65.5L92.8 64.6L91.6 64.0L90.4 63.4L89.2 63.1L88.0 62.8L86.8 63.1L85.6 63.4L84.4 63.7L83.2 64.3L82.0 65.2L80.8 66.4L79.6 67.9L78.4 69.7L77.2 69.4L76.0 69.1L74.8 68.5L73.6 68.2L72.4 67.9L71.2 67.3L70.0 67.0L68.8 66.7L67.6 66.4L66.4 65.8L65.2 65.5L64.0 65.2L62.8 64.6L61.6 64.3L60.4 64.0L59.2 63.4L58.0 63.1L56.8 62.8L55.6 62.5L54.4 61.9L53.2 61.6L52.0 61.3L50.8 60.7L49.6 60.4L48.4 60.1L47.2 59.8L46.0 59.5L44.8 59.2L43.6 58.9L42.4 58.6L41.2 58.3L40.0 58.0L38.8 57.7L37.6 57.4L36.4 57.1Z';
const razorbillBody = 'M85.0 55.9L83.2 56.8L82.0 57.7L81.1 58.6L80.2 59.5L79.6 60.4L79.0 61.3L66.7 65.8L69.4 66.7L72.4 67.6L75.4 68.5L76.0 69.4L76.0 70.3L75.7 71.2L75.7 72.1L75.7 73.0L75.4 73.9L75.4 74.8L75.4 75.7L75.4 76.6L75.4 77.5L75.4 78.4L75.4 79.3L75.4 80.2L75.4 81.1L75.4 82.0L75.4 82.9L75.4 83.8L75.7 84.7L75.7 85.6L75.7 86.5L75.7 87.4L75.7 88.3L76.0 89.2L76.0 90.1L76.0 91.0L76.3 91.9L76.3 92.8L76.6 93.7L76.6 94.6L76.6 95.5L76.9 96.4L76.9 97.3L77.2 98.2L77.5 99.1L77.5 100.0L77.8 100.9L78.1 101.8L78.1 102.7L78.4 103.6L78.7 104.5L79.0 105.4L79.3 106.3L79.6 107.2L79.6 108.1L79.9 109.0L80.2 109.9L80.5 110.8L81.1 111.7L81.4 112.6L81.7 113.5L82.0 114.4L82.3 115.3L82.6 116.2L83.2 117.1L83.5 118.0L83.8 118.9L84.4 119.8L84.7 120.7L85.3 121.6L85.6 122.5L86.2 123.4L86.5 124.3L88.3 124.3L88.6 123.4L89.2 122.5L89.8 121.6L90.1 120.7L90.4 119.8L91.0 118.9L91.3 118.0L91.9 117.1L92.2 116.2L92.5 115.3L93.1 114.4L93.4 113.5L93.7 112.6L94.0 111.7L94.6 110.8L94.9 109.9L95.2 109.0L95.5 108.1L95.8 107.2L96.1 106.3L96.4 105.4L96.7 104.5L97.0 103.6L97.3 102.7L97.3 101.8L97.6 100.9L97.9 100.0L98.2 99.1L98.2 98.2L98.5 97.3L98.8 96.4L98.8 95.5L99.1 94.6L99.4 93.7L99.4 92.8L99.7 91.9L99.7 91.0L99.7 90.1L100.0 89.2L100.0 88.3L100.0 87.4L100.3 86.5L100.3 85.6L100.3 84.7L100.3 83.8L100.6 82.9L100.6 82.0L100.6 81.1L100.6 80.2L100.6 79.3L100.6 78.4L100.6 77.5L100.6 76.6L100.6 75.7L100.6 74.8L100.6 73.9L100.3 73.0L100.3 72.1L100.3 71.2L100.0 70.3L100.0 69.4L100.6 68.5L103.6 67.6L106.6 66.7L109.3 65.8L97.0 61.3L96.4 60.4L95.8 59.5L94.9 58.6L94.0 57.7L92.8 56.8L91.0 55.9Z';

/** Full-bleed warm orange-to-amber backdrop that optionally fades into the surface colour below. */
export function WelcomeBackdrop({ fadeTo }: { fadeTo?: string }) {
  const [box, setBox] = useState({ w: 0, h: 0 });
  const id = 'wb' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const { w, h } = box;
  const stops = fadeTo
    ? [
        ['0', WELCOME_GRADIENT.start],
        ['0.6', WELCOME_GRADIENT.mid],
        ['1', WELCOME_GRADIENT.end],
      ]
    : [
        ['0', WELCOME_GRADIENT.start],
        ['0.52', WELCOME_GRADIENT.mid],
        ['1', WELCOME_GRADIENT.end],
      ];
  // A filled shape whose bottom edge is a smooth sine wave: base is the edge height (0-1), amp in px.
  const wave = (base: number, amp: number, phase: number) => {
    const steps = 48;
    let d = `M0 0H${w}`;
    for (let i = steps; i >= 0; i--) {
      const x = (w * i) / steps;
      d += `L${x.toFixed(1)} ${(h * base + amp * Math.sin((i / steps) * Math.PI * 2 + phase)).toFixed(1)}`;
    }
    return d + "Z";
  };
  return (
    <View
      pointerEvents="none"
      accessible={false}
      style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
      onLayout={e => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
    >
      {w > 0 && h > 0 && (
        <Svg width={w} height={h}>
          <Defs>
            <LinearGradient id={id} x1="0" y1="0" x2="0" y2={h} gradientUnits="userSpaceOnUse">
              {stops.map(([offset, stopColor]) => <Stop key={offset} offset={offset} stopColor={stopColor} />)}
            </LinearGradient>
          </Defs>
          {fadeTo ? <>
            <Rect x="0" y="0" width={w} height={h} fill={fadeTo} />
            <Path d={wave(0.95, 12, 1.6)} fill={WELCOME_GRADIENT.fade} opacity={0.18} />
            <Path d={wave(0.905, 16, 0.9)} fill={WELCOME_GRADIENT.end} opacity={0.3} />
            <Path d={wave(0.86, 22, 0)} fill={`url(#${id})`} />
          </> : <Rect x="0" y="0" width={w} height={h} fill={`url(#${id})`} />}
        </Svg>
      )}
    </View>
  );
}

/** 2x2 grid of large soft rounded shapes carrying bold white Blade glyphs (receipt, calendar, wallet). */
export function WelcomeArtwork({ compact = false }: { compact?: boolean }) {
  const [box, setBox] = useState({ w: 0, h: 0 });
  const id = 'wa' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const side = Math.min(box.w, box.h);
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      aria-hidden
      style={{ width: '100%', flex: 1, minHeight: compact ? 0 : 216, maxHeight: compact ? 260 : 332, maxWidth: 348, alignItems: 'center', justifyContent: 'center' }}
      onLayout={e => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
    >
      {side > 0 && (
        <Svg width={side} height={side} viewBox="0 0 340 340">
          <Defs>
            {WELCOME_GRADIENT.shapes.map(([from, to], i) => (
              <LinearGradient key={i} id={`${id}s${i}`} x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor={from} />
                <Stop offset="1" stopColor={to} />
              </LinearGradient>
            ))}
          </Defs>
          <Rect x={12} y={12} width={152} height={152} rx={44} fill={`url(#${id}s0)`} opacity={0.94} />
          <Circle cx={252} cy={88} r={76} fill={`url(#${id}s1)`} opacity={0.94} />
          <Circle cx={88} cy={252} r={76} fill={`url(#${id}s2)`} opacity={0.94} />
          <Rect x={176} y={176} width={152} height={152} rx={44} fill={`url(#${id}s3)`} opacity={0.94} />
          {/* Blade razorbill mark, traced from assets/razorbill-black.png. */}
          <Path d={razorbillWing} fill="#ffffff" />
          <Path d={razorbillBody} fill="#ffffff" />
          <G transform="translate(252 88)">
            <Path d={receiptPath} fill="#ffffff" fillRule="evenodd" />
          </G>
          <G transform="translate(88 252)">
            <Rect x={-21} y={-35} width={10} height={15} rx={5} fill="#ffffff" />
            <Rect x={11} y={-35} width={10} height={15} rx={5} fill="#ffffff" />
            <Path d={calendarBodyPath} fill="#ffffff" fillRule="evenodd" />
          </G>
          <G transform="translate(252 252)">
            <Rect x={-24} y={-29} width={44} height={12} rx={5} fill="#ffffff" opacity={0.65} />
            <Path d={walletBodyPath} fill="#ffffff" fillRule="evenodd" />
            <Circle cx={17} cy={4} r={4.5} fill="#ffffff" />
          </G>
        </Svg>
      )}
    </View>
  );
}
