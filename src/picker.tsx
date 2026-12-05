import { Entrance, EntranceGroup, Refreshing, RefreshRow } from './motion';
import { Pressable } from './ui';
import { FlatList, View } from 'react-native';
import { Text } from './text';
import Svg, { Path } from 'react-native-svg';
import { Check, ChevronRight } from 'lucide-react-native';
import { type, useTheme } from './theme';
import { verticalConfig } from './verticals';

export type Choice = { id: string; name: string; vertical: string; detail?: string };
export function Picker({ title, choices, selected, busy, choose, refresh }: {
  title: string; choices: Choice[]; selected: string | null; busy: boolean; refresh: () => void; choose: (id: string) => void;
}) {
  const c = useTheme();
  return <Refreshing.Provider value={busy}><EntranceGroup><FlatList onRefresh={refresh} refreshing={busy} data={choices} keyExtractor={row => row.id} contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 24 }}
    ListHeaderComponent={<Text accessibilityRole="header" style={[type.heading, { color: c.ink, marginBottom: 24 }]}>{title}</Text>}
    renderItem={({ item }) => {
      const config = verticalConfig(item.vertical);
      const current = selected === item.id;
      return <Entrance><RefreshRow revision={JSON.stringify(item)}><Pressable accessibilityRole="button" disabled={busy} accessibilityState={{ selected: current, disabled: busy }} onPress={() => choose(item.id)}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 16, borderTopWidth: 1, borderColor: c.line, opacity: pressed ? .65 : 1 })}>
        <View style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 16, backgroundColor: config.tint, borderBottomWidth: 3, borderBottomColor: config.accent }}>
          <Svg width={40} height={40} viewBox="0 0 44 42"><Path d={config.art} fill="none" stroke={config.accent} strokeWidth={2}/></Svg></View>
        <View style={{ flex: 1 }}><Text style={[type.text, { color: c.ink, fontWeight: '600' }]}>{item.name}</Text>
          <Text style={{ color: c.muted }}>{config.name}{item.detail ? ' · ' + item.detail : ''}</Text></View>
        {current ? <Check size={20} color={c.ink}/> : <ChevronRight size={20} color={c.muted}/>}
      </Pressable></RefreshRow></Entrance>;
    }}/></EntranceGroup></Refreshing.Provider>;
}
