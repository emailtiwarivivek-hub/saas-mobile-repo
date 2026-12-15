/** Our own cardboard box for the courier screens: plain kraft card, dark tape and a blank label. No carrier's mark. */
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

/** Seen from the front, to sit in the corner of a coloured card that cuts it off on the right and at the bottom. */
export function ParcelArt({ width }: { width: number }) {
  return <View accessible={false} importantForAccessibility="no-hide-descendants" aria-hidden>
    <Svg width={width} height={width * 0.72} viewBox="0 0 200 144">
      <Path d="M4 10 120 0 214 3 60 22Z" fill="#E3BE92" />
      <Path d="M4 10 60 22 66 150 14 134Z" fill="#AF8559" />
      <Path d="M60 22 214 3V150H66Z" fill="#CFA172" />
      {/* Flap edge and tape */}
      <Path d="M60 22 214 3" stroke="#B88A5B" strokeWidth={1.200} />
      <Path d="M22 8.400 136 .5 146 .8 41 18Z" fill="#33302D" />
      <Path d="M22 13.900 41 18 43 54 37 49 31 53 25 47Z" fill="#23211F" />
      {/* Printed marks: this way up, keep dry */}
      <Path d="M22 118V98M17 102 22 96.500 27 104.500M35 122V102M30 106 35 100.500 40 108.500M17 124 41 131" stroke="#6B4A2B" strokeWidth={2.200} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <Path d="M84 62C86 44 100 36 114 34.500S142 40 146 54.500L138 51.500 130 56.500 122 53.500 115 58.500 107 55.500 100 60.500 92 58ZM115 58.500V80A6 6 0 0 0 127 79" stroke="#6B4A2B" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      {/* Blank address label */}
      <Path d="M92 98 168 91V150H94Z" fill="#FBF7F1" />
      <Path d="M101 105V118M105 104.500V117.500M108 104.300V117.300M113 103.800V117M117 103.500V116.500M120 103.200V116.200M126 102.700V115.800M130 102.300V115.400M133 102V115" stroke="#23211F" strokeWidth={2} />
      <Path d="M101 126 158 121M101 134 146 130" stroke="#BDB2A5" strokeWidth={2.500} strokeLinecap="round" />
    </Svg>
  </View>;
}
