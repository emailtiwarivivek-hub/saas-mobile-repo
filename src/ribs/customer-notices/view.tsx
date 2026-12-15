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

function NoticeTitle({ notice, rib }: { notice: Notice; rib: Portal }) {
  const c = useTheme();
  return <View style={styles.title}>
    {notice.kind === 'urgent' ? <View style={styles.row}>
      <TriangleAlert size={16} color={c.danger} />
      <Copy>Urgent</Copy>
    </View> : null}
    <Copy>{notice.title}</Copy>
    {notice.event_on ? <Copy muted>{rib.date(notice.event_on)}</Copy> : null}
  </View>;
}

function NoticeRow({ notice, rib, onPress, expanded, preview }: {
  notice: Notice; rib: Portal; onPress: () => void; expanded?: boolean; preview?: boolean;
}) {
  const c = useTheme();
  const label = [notice.kind === 'urgent' ? 'Urgent' : '', notice.title, notice.event_on ? rib.date(notice.event_on) : ''].filter(Boolean).join(', ');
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
    <Entrance><RefreshRow revision={first}><Card>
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
          {sheet === 'single' && active ? <Entrance><Card>
            <NoticeTitle notice={active} rib={rib} />
            <Copy>{active.body}</Copy>
            {notices.length > 1 ? <Action compact label={`See all (${notices.length})`} onPress={() => setSheet('all')} /> : null}
          </Card></Entrance> : ordered.map(notice => <Entrance key={notice.id}><Card>
            <NoticeRow notice={notice} rib={rib} expanded={selected === notice.id}
              onPress={() => setSelected(selected === notice.id ? null : notice.id)} />
            {selected === notice.id ? <Copy>{notice.body}</Copy> : null}
          </Card></Entrance>)}
        </EntranceGroup></ListPage>
      </View>
    </DetailSheet> : null}
  </>;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' },
  title: { gap: space.xs },
  fill: { flex: 1 },
  control: { flexDirection: 'row', alignItems: 'center', minHeight: 44, gap: space.sm, paddingVertical: space.xs },
  expanded: { transform: [{ rotate: '90deg' }] },
});
