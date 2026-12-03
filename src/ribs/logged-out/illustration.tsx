import Svg, { Defs, G, Path, RadialGradient, Rect, Stop, Text } from 'react-native-svg';
import { verticalConfig } from '../../verticals';

const characters = [
  { key: 'school', x: 78, y: 116, angle: -15, shape: 'M-52 5 Q-59-23-36-40 Q-17-59 10-42 Q50-37 54-6 Q61 24 37 43 Q11 59-19 43 Q-49 39-52 5Z' },
  { key: 'gym', x: 205, y: 107, angle: 9, shape: 'M-53 5 Q-65-15-44-38 Q-25-51-6-49 Q28-65 45-35 Q63-4 49 23 Q36 53 1 48 Q-41 61-53 5Z' },
  { key: 'hospital', x: 316, y: 160, angle: 14, shape: 'M-48 5 Q-58-26-33-44 Q-12-59 16-44 Q54-40 54-7 Q62 24 33 44 Q7 60-18 43 Q-48 47-48 5Z' },
  { key: 'cafeteria', x: 125, y: 213, angle: -6, shape: 'M-66 3 Q-69-35-37-43 Q-20-63 6-49 Q43-58 55-23 Q76 8 49 36 Q29 63-2 52 Q-52 65-66 3Z' },
  { key: 'logistics', x: 231, y: 233, angle: 8, shape: 'M-48 3 Q-51-19-34-39 Q-13-60 9-42 Q41-42 50-16 Q61 18 38 38 Q13 56-17 44 Q-46 42-48 3Z' },
] as const;

export function Illustration() {
  return <Svg accessible={false} aria-hidden width="100%" height="100%" viewBox="0 0 390 300">
    <Defs>{characters.map(({ key }) => {
      const { tint, accent } = verticalConfig(key);
      return <RadialGradient key={key} id={key} cx="32%" cy="24%" r="87%">
        <Stop offset="0" stopColor={tint} /><Stop offset=".55" stopColor={tint} />
        <Stop offset="1" stopColor={accent} /></RadialGradient>;
    })}</Defs>
    <G stroke="#202020" fill="none" strokeLinecap="round" strokeWidth={2.6}>
      <Path d="M36 63q-10-2-13-12m23 5q0-9-5-14M279 88q15-16 27-10q10 8-4 12q-9 0-1-10" />
      <Path d="M43 209q-18 9-8 19q6 5 13-2m284-10q17-4 22-16" /></G>
    {characters.map(({ key, x, y, angle, shape }) => <G key={key} transform={`translate(${x} ${y}) rotate(${angle})`}>
      <Path d={shape} fill={'url(#' + key + ')'} />
      <G stroke="#161816" strokeWidth={3.8} fill="none" strokeLinecap="round">
        <Path d="M-16-7l0 5" /><Path d={key === 'gym' ? 'M7-3q5-7 11-2' : 'M13-8l0 5'} />
        <Path d="M-10 10q11 14 23-1" /></G>
    </G>)}
    <G transform="translate(251 21) rotate(-6)"><Rect width={88} height={44} rx={22} fill="#101010" />
      <Path d="M17 37l-5 16 20-13" fill="#101010" /><Text x={44} y={29} textAnchor="middle" fill="#fff" fontWeight="bold" fontSize={20}>Hello</Text></G>
  </Svg>;
}
