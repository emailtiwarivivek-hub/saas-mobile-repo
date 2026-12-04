import { useRef, type ComponentRef } from 'react';
import { ActivityIndicator, FlatList, Pressable, Text, View } from 'react-native';
import { ArrowRight } from 'lucide-react-native';
import { type, useTheme } from '../../theme';
import { Action, Card, Chip, Notice, Pill, SearchField } from '../../ui';
import { filters, type Filter, type Ticket } from './interactor';

export type CardOrigin = { x: number; y: number; width: number; height: number };
export type OpenOrder = (id: string, origin: CardOrigin) => void;

function OrderCard({ item, accent, open, advance, blocked }: {
  item: Ticket; accent: string; open: OpenOrder; advance: (id: string, stage: string) => void; blocked: boolean;
}) {
  const c = useTheme();
  const ref = useRef<ComponentRef<typeof View>>(null);
  const show = () => ref.current?.measureInWindow((x, y, width, height) => open(item.id, { x, y, width, height }));
  return <View ref={ref} collapsable={false}><Card style={{ gap: 12 }}>
    <Pressable accessibilityRole="button" accessibilityLabel={'Open order ' + item.number + ', ' + item.title + ', ' + item.total} onPress={show} style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Text style={[type.heading, { color: c.ink, flex: 1 }]}>{item.number}</Text><Pill text={item.total} accent={accent}/></View>
      <Text style={[type.label, { color: c.ink }]}>{item.title}</Text><Text style={{ color: c.muted }}>{item.place} · {item.age}</Text>
    </Pressable>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 8, borderTopWidth: 1, borderColor: c.line }}>
      <Text style={[type.label, { flex: 1, color: c.muted }]}>{item.status}</Text>
      {item.action && <Pressable accessibilityRole="button" disabled={item.sending || blocked} onPress={() => advance(item.id, item.stage)}
        style={{ minHeight: 44, justifyContent: 'center' }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, backgroundColor: c.tile }}>
          <Text style={[type.label, { color: c.ink }]}>{item.sending ? 'Updating…' : item.action}</Text><ArrowRight size={16} color={c.muted}/></View></Pressable>}
    </View><Notice text={item.error}/>
  </Card></View>;
}
export function OrdersView({ tickets, search, change, accent, filter, select, loading, refreshing, refresh, error, open, advance }: {
  tickets: Ticket[]; search: string; change: (term: string) => void; accent: string; filter: Filter; select: (filter: Filter) => void;
  loading: boolean; refreshing: boolean; refresh: () => void; error: string; open: OpenOrder; advance: (id: string, stage: string) => void;
}) {
  const c = useTheme();
  return <FlatList data={tickets} keyExtractor={item => item.id} refreshing={refreshing} onRefresh={refresh} keyboardShouldPersistTaps="handled"
    contentContainerStyle={{ padding: 24, gap: 16 }}
    ListHeaderComponent={<View style={{ gap: 16 }}>
      <Text accessibilityRole="header" style={[type.title, { color: c.ink }]}>Orders</Text>
      <SearchField value={search} change={change} label="Search order number"/>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{filters.map(f =>
        <Chip key={f} label={f[0].toUpperCase() + f.slice(1)} selected={filter === f} onPress={() => select(f)}/>)}</View>
      <Notice text={error}/>{!!error && <Action label="Retry" onPress={refresh} disabled={refreshing}/>}
    </View>}
    ListEmptyComponent={loading ? <ActivityIndicator accessibilityLabel="Loading orders"/> : error ? undefined :
      <Text style={{ color: c.muted }}>{search ? 'No matching orders.' : 'No ' + filter + ' orders.'}</Text>}
    renderItem={({ item }) => <OrderCard item={item} accent={accent} open={open} advance={advance} blocked={!!error}/>}/>;
}
