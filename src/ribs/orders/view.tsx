import { ActivityIndicator, FlatList, Platform, Pressable, Text, View } from 'react-native';
import { space, type, useTheme } from '../../theme';
import { Action, Card, Chip, Notice, Pill, SearchField, Signature } from '../../ui';
import { filters, type Filter, type Ticket } from './interactor';

export function OrdersView({ tickets, search, change, accent, filter, select, loading, refreshing, refresh, error, open, advance }: {
  tickets: Ticket[]; search: string; change: (term: string) => void; accent: string; filter: Filter; select: (filter: Filter) => void;
  loading: boolean; refreshing: boolean; refresh: () => void; error: string; open: (id: string) => void; advance: (id: string, stage: string) => void;
}) {
  const c = useTheme();
  return <FlatList data={tickets} keyExtractor={item => item.id} refreshing={refreshing} onRefresh={refresh} keyboardShouldPersistTaps="handled"
    contentContainerStyle={{ padding: space.xl, gap: space.md }}
    ListHeaderComponent={<View style={{ gap: space.md }}>
      <Text accessibilityRole="header" style={[type.title, { color: c.ink }]}>Orders</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{filters.map(f =>
        <Chip key={f} label={f[0].toUpperCase() + f.slice(1)} selected={filter === f} onPress={() => select(f)} />)}</View>
      <SearchField value={search} change={change} label="Search order number" /><Notice text={error} />
      {(!!error || Platform.OS === 'web') && <Action label={error ? 'Retry' : 'Refresh'} onPress={refresh} disabled={refreshing} />}
    </View>}
    ListEmptyComponent={loading ? <ActivityIndicator accessibilityLabel="Loading orders" /> : error ? undefined :
      <Text style={{ color: c.muted }}>{search ? 'No matching orders.' : 'No ' + filter + ' orders.'}</Text>}
    renderItem={({ item }) => <Card>
      <Pressable accessibilityRole="button" accessibilityLabel={'Open order ' + item.number + ', ' + item.title + ', ' + item.total}
        onPress={() => open(item.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Signature text={item.number} /><View style={{ flex: 1 }}>
          <Text style={[type.label, { color: c.ink }]}>{item.title}</Text>
          <Text style={{ color: c.muted }}>{item.status} · {item.place} · {item.age}</Text>
        </View><Pill text={item.total} accent={accent} />
      </Pressable>
      <Notice text={item.error} />
      {item.action && <Action label={item.action} disabled={item.sending || !!error} onPress={() => advance(item.id, item.stage)} />}
    </Card>} />;
}
