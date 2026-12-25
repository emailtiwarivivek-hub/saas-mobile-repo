/** The app's one picture idea, from the Razorbill website: an object standing in rings of water. Decoration only. */
import type { ReactNode } from 'react';
import { View } from 'react-native';
import Svg, { Ellipse } from 'react-native-svg';
import { useTheme } from './theme';

const outer = [146, 178, 214, 254];

/** `children` stands on the water, bottom centre. */
export function Rings({ children, height = 232 }: { children: ReactNode; height?: number }) {
  const c = useTheme();
  const cy = height - 54;
  return <View pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants" aria-hidden
    style={{ height, marginHorizontal: -24, alignItems: 'center', justifyContent: 'flex-end', overflow: 'hidden' }}>
    <View style={{ position: 'absolute', bottom: 0, width: 520 }}>
      <Svg width={520} height={height} viewBox={`0 0 520 ${height}`}>
        <Ellipse cx={260} cy={cy} rx={118} ry={24} fill={c.tint} stroke={c.ink} strokeWidth={1.4} />
        {outer.map((rx, i) => <Ellipse key={rx} cx={260} cy={cy} rx={rx} ry={rx * 0.2} fill="none" stroke={c.ink} strokeWidth={1.8}
          strokeLinecap="round" strokeDasharray={`0 ${6 + i}`} opacity={1 - (i + 1) * 0.17} />)}
      </Svg>
    </View>
    <View style={{ marginBottom: 30 }}>{children}</View>
  </View>;
}
