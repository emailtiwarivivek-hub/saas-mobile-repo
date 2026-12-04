import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { space, type, useTheme } from '../../theme';
import { Action, Banner, Card, Notice, SearchField, Tile } from '../../ui';
import type { TileSpec, VerticalConfig } from '../../verticals';
import type { summarize } from './interactor';

export type DashboardActions = {
  searchOpen: boolean; bannerAction: () => void; config: VerticalConfig; tiles: TileSpec[]; search: string; change: (term: string) => void;
  openTile: (tile: TileSpec) => void; reports: () => void; findOrder?: () => void;
};

export function DashboardView({ config, searchOpen, bannerAction, search, change, tiles, openTile, findOrder, reports, summary, loading, error, refreshing, refresh }: DashboardActions & {
  summary?: ReturnType<typeof summarize>; loading?: boolean; error?: string; refreshing?: boolean; refresh?: () => void;
}) {
  const c = useTheme();
  return <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: space.xl, gap: space.lg }}
    refreshControl={refresh && <RefreshControl refreshing={!!refreshing} onRefresh={refresh} tintColor={c.muted} />}>
    {searchOpen && <SearchField value={search} change={change} label={config.live === 'Orders' ? 'Search tiles or order number' : 'Search tiles'} />}
    <Banner open={bannerAction} config={config} value={config.banner.figure && (summary?.value ?? (loading ? 'Loading…' : 'Unavailable'))} comparison={summary?.comparison} />
    <Text accessibilityRole="header" style={[type.heading, { color: c.ink, marginBottom: -8 }]}>Business tools</Text>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4 }}>
      {tiles.map(tile => <Tile key={tile.label} columns={tiles.length === 4 || tiles.length === 8 ? 4 : Math.min(tiles.length, 3)} tile={tile} open={() => openTile(tile)} />)}
    </View>
    {findOrder ? <Action label={'Find order ' + search.trim()} onPress={findOrder} /> : !tiles.length &&
      <Text style={[type.text, { color: c.muted }]}>No matching tiles.</Text>}
    {!!error && refresh && <View><Notice text={error} /><Action label="Retry" onPress={refresh} disabled={refreshing} /></View>}
    {config.banner.figure && <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
      <Text accessibilityRole="header" style={[type.heading, { color: c.ink }]}>Today</Text><Action label="See all" onPress={reports} />
    </View>}
    {!!summary && <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.md, padding: space.xs }}>
      {summary.stats.map(stat => <Card key={stat.label} style={{ minWidth: 148 }}><Text style={[type.label, { color: c.muted }]}>{stat.label}</Text>
        <Text style={[type.heading, { color: c.ink }]}>{stat.value}</Text></Card>)}
    </ScrollView>}
  </ScrollView>;
}
