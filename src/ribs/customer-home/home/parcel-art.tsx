/** Our own cardboard box for the courier screens: plain kraft card, coral tape and a blank label. */
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

export function ParcelArt({ size }: { size: number }) {
  return <View accessible={false} importantForAccessibility="no-hide-descendants" aria-hidden><Svg width={size} height={size} viewBox="0 0 120 124">
    <Path d="M60 8 112 34 60 60 8 34Z" fill="#E0AC74" />
    <Path d="M8 34 60 60V118L8 92Z" fill="#B97C46" />
    <Path d="M112 34 60 60V118L112 92Z" fill="#CE9359" />
    <Path d="M34 21 86 47" stroke="#B97C46" strokeWidth={1} />
    {/* Tape across the top and down the front */}
    <Path d="M75.6 52.2 91.2 44.4 39.2 18.4 23.6 26.2Z" fill="#F4634F" />
    <Path d="M75.6 52.2 91.2 44.4V62L86 60.2 80.8 67.4 75.6 69.8Z" fill="#C9402E" />
    {/* This way up */}
    <Path d="M17 80V68M13.5 69.5 17 66 20.5 73M27 85V73M23.500 74.500 27 71 30.500 78M13 84 31 93" stroke="#6E4522" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    {/* Address label */}
    <Path d="M70 84 102 68V86L70 102Z" fill="#FFF8EE" />
    <Path d="M74 87 90 79M74 92 96 81M74 97 84 92" stroke="#B9A48C" strokeWidth={1.600} strokeLinecap="round" />
  </Svg></View>;
}
