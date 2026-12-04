import { ActivityIndicator, FlatList, Text, View } from 'react-native';
import { Action, Notice, Signature } from '../../ui';
import { type, useTheme } from '../../theme';
import type { CheckinsInteractor } from './interactor';

export function CheckinsView({ rows, loading, refreshing, error, refresh }: {
  rows: Awaited<ReturnType<CheckinsInteractor['load']>>; loading: boolean; refreshing: boolean; error: string; refresh: () => void;
}) {
  const c = useTheme();
  return <FlatList data={rows} keyExtractor={item => item.id} refreshing={refreshing} onRefresh={refresh} contentContainerStyle={{ padding: 24 }}
    ListHeaderComponent={<View style={{ gap: 8, marginBottom: 24 }}>
      <Text style={[type.label, { color: c.muted }]}>Today</Text><Text accessibilityRole="header" style={[type.title, { color: c.ink }]}>Check-ins</Text>
      <Notice text={error}/>{!!error && <Action label="Retry" onPress={refresh} disabled={refreshing}/>}
    </View>}
    ListEmptyComponent={loading ? <ActivityIndicator accessibilityLabel="Loading check-ins"/> : error ? undefined :
      <Text style={[type.text, { color: c.muted }]}>Nobody has checked in today.</Text>}
    renderItem={({ item }) => <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 16, gap: 12, borderTopWidth: 1, borderColor: c.line }}>
      <Signature text={item.name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase()}/>
      <View style={{ flex: 1 }}><Text style={[type.text, { color: c.ink, fontWeight: '700' }]}>{item.name}</Text>
        {!!item.detail && <Text style={[type.label, { color: c.muted }]}>{item.detail}</Text>}</View>
      <Text style={[type.label, type.mono, { color: c.muted }]}>{item.time}</Text>
    </View>}/>;
}
