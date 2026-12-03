import { FlatList, Pressable, Text, View } from 'react-native';
import { verticalName, type Business } from '../../lib/business';
import { space, type, useTheme } from '../../theme';

export function BusinessPickerView({ businesses, choose, busy, selected }: {
  businesses: Business[]; choose: (id: string) => void; busy: boolean; selected: string | null;
}) {
  const c = useTheme();
  return <FlatList data={businesses} keyExtractor={item => item.id} contentContainerStyle={{ padding: space.xl }}
    ListHeaderComponent={<Text accessibilityRole="header" style={[type.title, { color: c.ink, marginBottom: space.xl }]}>Choose a business</Text>}
    renderItem={({ item }) => <Pressable accessibilityRole="button" accessibilityState={{ disabled: busy, selected: item.id === selected }}
      disabled={busy} onPress={() => choose(item.id)} style={({ pressed }) => ({ borderTopWidth: 1, borderColor: c.line,
        flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.lg, opacity: pressed || busy ? 0.6 : 1 })}>
      <View style={{ flex: 1 }}>
        <Text style={[type.heading, { color: c.ink }]}>{item.name}</Text>
        <Text style={[type.text, { color: c.muted }]}>{verticalName(item.vertical)}</Text>
      </View>
      {item.id === selected && <Text style={[type.label, { color: c.muted }]}>Current</Text>}
    </Pressable>} />;
}
