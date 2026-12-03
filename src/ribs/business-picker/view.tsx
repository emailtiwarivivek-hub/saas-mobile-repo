import { FlatList, Pressable, Text, View } from 'react-native';
import type { Business } from '../../lib/business';
import { Dot } from '../../ui';
import { verticalConfig } from '../../verticals';
import { radius, shadow, space, type, useTheme } from '../../theme';

export function BusinessPickerView({ businesses, choose, busy, selected }: {
  businesses: Business[]; choose: (id: string) => void; busy: boolean; selected: string | null;
}) {
  const c = useTheme();
  return <FlatList style={{ backgroundColor: c.paper, borderTopLeftRadius: 32, borderTopRightRadius: 32 }} data={businesses} keyExtractor={item => item.id} contentContainerStyle={{ padding: space.xl, gap: space.md }}
    ListHeaderComponent={<Text accessibilityRole="header" style={[type.title, { color: c.ink, marginBottom: space.md }]}>Choose a business</Text>}
    renderItem={({ item }) => {
      const config = verticalConfig(item.vertical);
      return <Pressable accessibilityRole="button" accessibilityLabel={item.name + ', ' + config.name}
        accessibilityState={{ disabled: busy, selected: item.id === selected }} disabled={busy} onPress={() => choose(item.id)}
        style={({ pressed }) => [shadow, { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg, borderRadius: radius,
          backgroundColor: c.paper, opacity: pressed || busy ? 0.65 : 1 }]}>
        <View style={{ backgroundColor: c.tile, borderRadius: 16, width: 52, height: 52, alignItems: 'center', justifyContent: 'center' }}><Text accessible={false} style={{ fontSize: 28 }}>{config.banner.illustration}</Text></View>
        <View style={{ flex: 1 }}><Text style={[type.label, { color: c.ink }]}>{item.name}</Text>
          <Text style={{ color: c.muted }}>{config.name}</Text></View>
        <Dot color={config.accent} />
        {item.id === selected && <Text style={[type.label, { color: c.muted }]}>Current</Text>}
      </Pressable>;
    }} />;
}
