import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ChevronRight, TriangleAlert } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Notice } from '../../lib/portal';
import { Entrance, EntranceGroup, RefreshRow } from '../../motion';
import { Text } from '../../text';
import { space, type, useTheme } from '../../theme';
import { Action, Card, Copy, DetailSheet, ListPage, Pressable, SectionLink } from '../../ui';
import type { Portal } from '../customer-home/interactor';

/** When it was posted, so "late today" can't pass for news tomorrow; an event also shows its own day. */
function noticeDates(notice: Notice, rib: Portal) {
  const posted = rib.clock(Date.parse(notice.published_at)).day;
  return [notice.event_on && 'On ' + rib.date(notice.event_on), 'Posted ' + (posted === rib.clock().day ? 'today' : rib.date(posted))].filter(Boolean).join(' · ');
}

function NoticeTitle({ notice, rib }: { notice: Notice; rib: Portal }) {
  const c = useTheme();
  return <View style={styles.title}>
    <View style={styles.titleRow}>
      <View style={styles.fill}><Copy heading>{notice.title}</Copy></View>
      {notice.kind === 'urgent' ? (
        <View style={[styles.pill, { backgroundColor: c.danger + '1a', borderColor: c.danger + '40' }]}>
          <TriangleAlert size={13} color={c.danger} />
          <Text style={[type.label, { color: c.danger, fontWeight: '600' }]}>Urgent</Text>
        </View>
      ) : null}
    </View>
    <Text style={[type.label, type.mono, { color: c.muted }]}>{noticeDates(notice, rib)}</Text>
  </View>;
}

function NoticeRow({ notice, rib, onPress, expanded, preview }: {
  notice: Notice; rib: Portal; onPress: () => void; expanded?: boolean; preview?: boolean;
}) {
  const c = useTheme();
  const label = [notice.kind === 'urgent' ? 'Urgent' : '', notice.title, noticeDates(notice, rib)].filter(Boolean).join(', ');
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ expanded }} onPress={onPress} style={styles.control}>
    <View style={[styles.title, styles.fill]}>
      <NoticeTitle notice={notice} rib={rib} />
      {preview ? <Text numberOfLines={2} style={[type.text, { color: c.muted }]}>{notice.body}</Text> : null}
    </View>
    <ChevronRight size={18} color={c.muted} style={expanded ? styles.expanded : undefined} />
  </Pressable>;
}

/** Latest notices from the business, on Home. */
export function NoticesCard({ rib, notices }: { rib: Portal; notices?: Notice[] }) {
  const c = useTheme();
  const [sheet, setSheet] = useState<'all' | 'single' | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const insets = useSafeAreaInsets();
  if (!notices?.length) return null;
  const active = notices.find(notice => notice.id === selected);
  // Newest first from the server; urgent ones move to the top.
  const ordered = [...notices].sort((a, b) => Number(b.kind === 'urgent') - Number(a.kind === 'urgent'));
  const first = ordered[0];
  const close = () => { setSheet(null); setSelected(null); };

  return <>
    <Entrance><RefreshRow revision={first}><Card style={first.kind === 'urgent' ? [styles.urgentCard, { borderLeftColor: c.danger }] : undefined}>
      <View style={styles.header}>
        <Copy heading>Notices</Copy>
        {notices.length > 1 ? <SectionLink label={`See all (${notices.length})`} onPress={() => setSheet('all')} /> : null}
      </View>
      <NoticeRow notice={first} rib={rib} preview onPress={() => { setSelected(first.id); setSheet('single'); }} />
    </Card></RefreshRow></Entrance>
    {sheet ? <DetailSheet close={close}>
      <View style={{ flex: 1, paddingBottom: insets.bottom }}>
        <ListPage><EntranceGroup>
          <Copy heading>Notices</Copy>
          {sheet === 'single' && active ? <Entrance><Card style={active.kind === 'urgent' ? [styles.urgentCard, { borderLeftColor: c.danger }] : undefined}>
            <NoticeTitle notice={active} rib={rib} />
            <Copy>{active.body}</Copy>
            {notices.length > 1 ? <Action compact label={`See all (${notices.length})`} onPress={() => setSheet('all')} /> : null}
          </Card></Entrance> : ordered.map(notice => <Entrance key={notice.id}>
            <Card style={notice.kind === 'urgent' ? [styles.urgentCard, { borderLeftColor: c.danger }] : undefined}>
              <NoticeRow notice={notice} rib={rib} expanded={selected === notice.id}
                onPress={() => setSelected(selected === notice.id ? null : notice.id)} />
              {selected === notice.id ? (
                <View style={[styles.body, { borderTopColor: c.line }]}><Copy>{notice.body}</Copy></View>
              ) : null}
            </Card>
          </Entrance>)}
        </EntranceGroup></ListPage>
      </View>
    </DetailSheet> : null}
  </>;
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' },
  title: { gap: space.xs },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  fill: { flex: 1 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: space.xs, borderWidth: 0, borderRadius: 999,
    paddingHorizontal: space.sm, paddingVertical: 2 },
  urgentCard: { borderLeftWidth: 3 },
  body: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: space.sm },
  control: { flexDirection: 'row', alignItems: 'center', minHeight: 44, gap: space.sm, paddingVertical: space.xs },
  expanded: { transform: [{ rotate: '90deg' }] },
});
