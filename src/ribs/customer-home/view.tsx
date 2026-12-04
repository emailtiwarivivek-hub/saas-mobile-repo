import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import Svg, { Path, Circle } from 'react-native-svg';
import { Card, Copy } from '../../ui';
import { type, useTheme } from '../../theme';
import type { Portal } from './interactor';

export function Banner({
  rib,
  title,
  value,
  detail,
  children,
  progress,
}: {
  rib: Portal;
  title: string;
  value: string;
  detail?: string;
  children?: ReactNode;
  progress?: number;
}) {
  const config = rib.config;
  return (
    <View
      style={{
        padding: 24,
        gap: 8,
        borderRadius: config.radius,
        backgroundColor: config.layout === 'gym' ? '#171815' : config.accent,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <View style={{ flex: 1, gap: 8 }}>
          <Text style={[type.label, { color: '#fff' }]}>{title}</Text>
          <Text accessibilityRole="header" style={[type.title, config.display, { color: '#fff' }]}>
            {value}
          </Text>
        </View>
        <Svg width={64} height={64} viewBox="0 0 48 48">
          {progress !== undefined && (
            <>
              <Circle cx={24} cy={24} r={22} stroke="#41423f" strokeWidth={3} fill="none" />
              <Circle
                cx={24}
                cy={24}
                r={22}
                stroke="#ff995a"
                strokeWidth={3}
                fill="none"
                strokeDasharray={138.23}
                strokeDashoffset={138.23 * (1 - progress)}
                rotation="-90"
                origin="24,24"
              />
            </>
          )}
          <Path
            d={config.art}
            fill="none"
            stroke={config.tint}
            strokeWidth={1.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      </View>
      {detail && <Text style={[type.text, { color: '#fff' }]}>{detail}</Text>}
      {children}
    </View>
  );
}
export function Section({ title, rows }: { title: string; rows: ReactNode[] | undefined }) {
  const c = useTheme();
  if (!rows?.length) return null;
  return (
    <Card>
      <Copy heading>{title}</Copy>
      {rows.map((child, i) => (
        <View key={i} style={{ borderTopWidth: 1, borderColor: c.line, paddingTop: 8, gap: 4 }}>
          {child}
        </View>
      ))}
    </Card>
  );
}
