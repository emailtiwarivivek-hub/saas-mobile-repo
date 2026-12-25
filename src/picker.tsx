import { memo, useCallback } from 'react';
import { Entrance, EntranceGroup, Refreshing, RefreshRow } from './motion';
import { Card, EmptyState, Pressable, VerticalMark } from './ui';
import { FlatList, StyleSheet, View } from 'react-native';
import { Text } from './text';
import { Check, ChevronRight } from 'lucide-react-native';
import { space, type, useTheme } from './theme';
import { verticalConfig } from './verticals';

export type Choice = { id: string; name: string; vertical: string; detail?: string };
const choiceKey = (item: Choice) => item.id;

const ChoiceRow = memo(function ChoiceRow({ item, current, busy, choose }: {
  item: Choice; current: boolean; busy: boolean; choose: (id: string) => void;
}) {
  const c = useTheme();
  const config = verticalConfig(item.vertical);
  const revision = JSON.stringify([item.name, item.vertical, item.detail]);
  return <Entrance><RefreshRow revision={revision}>
    <Pressable accessibilityRole="button" disabled={busy} accessibilityState={{ selected: current, disabled: busy }} onPress={() => choose(item.id)}>
      <Card style={styles.row}>
        <VerticalMark config={config} />
        <View style={styles.label}>
          <Text style={[type.text, { color: c.ink, fontWeight: '600' }]}>{item.name}</Text>
          <Text style={[type.label, { color: c.muted }]}>{config.name}{item.detail ? ' · ' + item.detail : ''}</Text>
        </View>
        {current ? <Check size={20} color={c.ink} /> : <ChevronRight size={20} color={c.muted} />}
      </Card>
    </Pressable>
  </RefreshRow></Entrance>;
});

export function Picker({ title, choices, selected, busy, choose, refresh }: {
  title: string; choices: Choice[]; selected: string | null; busy: boolean; refresh: () => void; choose: (id: string) => void;
}) {
  const c = useTheme();
  const renderChoice = useCallback(({ item }: { item: Choice }) =>
    <ChoiceRow item={item} current={selected === item.id} busy={busy} choose={choose} />, [busy, choose, selected]);
  return <Refreshing.Provider value={busy}><EntranceGroup>
    <FlatList onRefresh={refresh} refreshing={busy} data={choices} keyExtractor={choiceKey} contentContainerStyle={styles.list}
      ListHeaderComponent={<Entrance><Text accessibilityRole="header" style={[type.title, { color: c.ink, marginBottom: space.sm }]}>{title}</Text></Entrance>}
      ListEmptyComponent={busy ? undefined : <EmptyState text="No profiles available." />}
      renderItem={renderChoice} />
  </EntranceGroup></Refreshing.Provider>;
}

const styles = StyleSheet.create({
  list: { padding: space.xl, paddingTop: space.lg, gap: space.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.lg },
  label: { flex: 1 },
});
