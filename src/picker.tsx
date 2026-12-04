import { FlatList, Pressable, Text, View } from 'react-native';
import { Check, ChevronRight } from 'lucide-react-native';
import { type, useTheme } from './theme';
import { verticalConfig } from './verticals';

export type Choice = { id: string; name: string; vertical: string; detail?: string };
export function Picker({ title, choices, selected, busy, choose }: {
  title: string; choices: Choice[]; selected: string | null; busy: boolean; choose: (id: string) => void;
}) {
  const c = useTheme();
  return <FlatList data={choices} keyExtractor={row => row.id} contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 24 }}
    ListHeaderComponent={<Text accessibilityRole="header" style={[type.heading, { color: c.ink, marginBottom: 24 }]}>{title}</Text>}
    renderItem={({ item }) => {
      const config = verticalConfig(item.vertical);
      const current = selected === item.id;
      return <Pressable accessibilityRole="button" disabled={busy} accessibilityState={{ selected: current, disabled: busy }} onPress={() => choose(item.id)}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 16, borderTopWidth: 1, borderColor: c.line, opacity: pressed ? .65 : 1 })}>
        <View style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 16, backgroundColor: config.tint, borderBottomWidth: 3, borderBottomColor: config.accent }}>
          <Text accessible={false} aria-hidden style={{ fontSize: 24 }}>{config.banner.illustration}</Text></View>
        <View style={{ flex: 1 }}><Text style={[type.text, { color: c.ink, fontWeight: '700' }]}>{item.name}</Text>
          <Text style={{ color: c.muted }}>{config.name}{item.detail ? ' · ' + item.detail : ''}</Text></View>
        {current ? <Check size={20} color={c.ink}/> : <ChevronRight size={20} color={c.muted}/>}
      </Pressable>;
    }}/>;
}
