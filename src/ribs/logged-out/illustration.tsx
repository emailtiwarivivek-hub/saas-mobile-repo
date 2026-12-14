import { useId, useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

export const WELCOME_GRADIENT = {
  /** Warm vivid orange-to-amber backdrop running under the status bar. */
  start: '#f45d22',
  mid: '#fb8c30',
  end: '#fdbe5c',
  /** Soft cream transition before fading into the light surface. */
  fade: '#fef0d6',
  /** Vivid warm orange accent for the Get started arrow circle. */
  accent: '#f05519',
  /** Four slightly different warm orange-to-amber pairs for the 2x2 shapes. */
  shapes: [
    ['#e8410c', '#fa6e14'],
    ['#f55c12', '#fb931c'],
    ['#f77414', '#fba622'],
    ['#f88316', '#fcb128'],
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

/** Full-bleed warm orange-to-amber backdrop that optionally fades into the surface colour below. */
export function WelcomeBackdrop({ fadeTo }: { fadeTo?: string }) {
  const [box, setBox] = useState({ w: 0, h: 0 });
  const id = 'wb' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const { w, h } = box;
  const stops = fadeTo
    ? [
        ['0', WELCOME_GRADIENT.start],
        ['0.42', WELCOME_GRADIENT.mid],
        ['0.70', WELCOME_GRADIENT.end],
        ['0.86', WELCOME_GRADIENT.fade],
        ['1', fadeTo],
      ]
    : [
        ['0', WELCOME_GRADIENT.start],
        ['0.52', WELCOME_GRADIENT.mid],
        ['1', WELCOME_GRADIENT.end],
      ];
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
          <Rect x="0" y="0" width={w} height={h} fill={`url(#${id})`} />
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
