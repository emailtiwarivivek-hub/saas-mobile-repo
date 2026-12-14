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
export function WelcomeArtwork() {
  const [box, setBox] = useState({ w: 0, h: 0 });
  const id = 'wa' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const side = Math.min(box.w, box.h);
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      aria-hidden
      style={{ width: '100%', flex: 1, minHeight: 216, maxHeight: 332, maxWidth: 348, alignItems: 'center', justifyContent: 'center' }}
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

function Gear({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return <G transform={`translate(${x} ${y}) scale(${scale})`} stroke="#96999a" fill="#202223">
    <Path d="m-3-12 6 0 1 3 3 2 3-1 3 5-2 3v3l2 3-3 5-4-1-2 1-1 4h-6l-1-4-3-1-3 1-3-5 2-3v-3l-2-3 3-5 3 1 3-2z" />
    <Circle cy="2" r="4" />
  </G>;
}
export function Illustration({ compact = false }: { compact?: boolean }) {
  return <Svg width="100%" height="100%" viewBox={compact ? "130 16 190 172" : "0 -65 400 328"} style={{ overflow: 'hidden' }}>
    <G strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {!compact && <G stroke="#575a5b" fill="none">
        <Path d="M26 144V-24q0-16 16-16h315q16 0 16 16v168" />
        <Path d="M24-23h351l8 19q-12 10-22 0-11 10-22 0-11 10-22 0-11 10-22 0-11 10-22 0-11 10-22 0-11 10-22 0-11 10-22 0-11 10-22 0-11 10-22 0-11 10-22 0-11 10-22 0-11 10-22 0-11 10-22 0-11 10-22 0-11 10-22 0-11 10-16 0z" fill="#202223"/>
        <Path d="M46 180v48h307v-48m-293 0v34h279v-34M23 239h355" />
        <Path d="M51 0v30m-12 9q12-20 24 0zm10 5h5" stroke="#aaaead"/>
      </G>}
      <Path d="M25 130C0 55 112 12 150 65S253 171 294 101 381 52 376 126" stroke="#717578" fill="none" strokeDasharray="2 7"/>
      <Gear x={110} y={46}/><Gear x={295} y={34} scale={0.7}/>
      <Path d="M16 167h368l-17 12H36z" fill="#343637" stroke="#b4b7b7"/><Path d="M40 180v12m317-12v12" stroke="#797c7c"/>
      <G transform="rotate(7 209 106)" stroke="#f3f3ee">
        <Rect x="166" y="30" width="77" height="132" rx="12" fill="#373a3b"/><Rect x="172" y="36" width="65" height="120" rx="8" fill="#17191a"/>
        <Path d="M191 40h26" stroke="#929699"/><Path d="M183 61h43v58l-6-4-5 4-6-4-5 4-6-4-5 4-5-4-5 4z" fill="#eeeee7"/>
        <Path d="M191 74h25m-25 9h18m-18 11h24" stroke="#575b5b"/><Circle cx="204" cy="138" r="7" fill="#c4c6c4" stroke="none"/>
      </G>
      <G stroke="#deded9" fill="#444749"><Path d="M35 115h47l-6 43H42z"/><Path d="M31 115l3-8h49l4 8z" fill="#eeeeea"/><Path d="M39 128h41l-2 15H41z" fill="#989d99"/></G>
      <G transform="rotate(-15 114 148)" fill="#343536" stroke="#e6e5e0"><Path d="M92 143h47v8H92z"/><Rect x="88" y="135" width="10" height="25" rx="3"/><Rect x="133" y="135" width="10" height="25" rx="3"/><Path d="M102 147h27" stroke="#c6c6c4"/></G>
      <G stroke="#e0e2e2" fill="#36383d"><Path d="M268 84q0-18 15-18t14 18"/><Rect x="253" y="78" width="60" height="77" rx="17"/><Rect x="261" y="112" width="44" height="30" rx="7" fill="#898b8e"/><Path d="M267 121h30m-2 0v6"/></G>
      <G stroke="#e2ded9"><Path d="m302 124 31-12 35 11-30 14z" fill="#bcbcc2"/><Path d="m302 124 36 13v28l-36-14z" fill="#56575c"/><Path d="m338 137 30-14v28l-30 14z" fill="#35363a"/><Path d="m317 119 36 11v10" fill="none" stroke="#bababe" strokeWidth="5"/></G>
    </G>
  </Svg>;
}
