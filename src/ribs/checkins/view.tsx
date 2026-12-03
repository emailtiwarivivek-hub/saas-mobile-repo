import { ActivityIndicator, FlatList, Text, View } from 'react-native';
import { Action, Card, Chip, Notice, Signature } from '../../ui';
import { space, type, useTheme } from '../../theme';
import type { CheckinsInteractor } from './interactor';

export function CheckinsView({ rows, loading, refreshing, error, refresh }: {
  rows: Awaited<ReturnType<CheckinsInteractor['load']>>; loading: boolean; refreshing: boolean; error: string; refresh: () => void;
}) {
  const c = useTheme();
  return <FlatList data={rows} keyExtractor={item => item.id} refreshing={refreshing} onRefresh={refresh}
    contentContainerStyle={{ padding: space.xl, gap: space.md }}
    ListHeaderComponent={<View style={{ gap: 8 }}><Text accessibilityRole="header" style={[type.title, { color: c.ink }]}>Check-ins</Text>
      <View style={{ alignSelf: 'flex-start' }}><Chip selected label="Today" /></View>
      <Notice text={error} /><Action label={error ? 'Retry' : 'Refresh'} onPress={refresh} disabled={refreshing} /></View>}
    ListEmptyComponent={loading ? <ActivityIndicator accessibilityLabel="Loading check-ins" /> : error ? undefined :
      <Card><Text style={[type.text, { color: c.muted }]}>Nobody has checked in today.</Text></Card>}
    renderItem={({ item }) => <Card><View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
      <Signature text={item.name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase()} />
      <View style={{ flex: 1 }}><Text style={[type.label, { color: c.ink }]}>{item.name}</Text>
        {!!item.detail && <Text style={[type.text, { color: c.muted }]}>{item.detail}</Text>}</View>
      <Text style={[type.label, type.mono, { color: c.muted }]}>{item.time}</Text></View></Card>} />;
}
