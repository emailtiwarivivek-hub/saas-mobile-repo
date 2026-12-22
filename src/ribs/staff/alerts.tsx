import { View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import type { StaffMe, StaffNotification, StaffNotifications } from '../../lib/staff';
import { Entrance } from '../../motion';
import { Text } from '../../text';
import { space, type, useTheme } from '../../theme';
import { Action, Card, Dot, EmptyState, Pressable } from '../../ui';
import { when } from './view';

export function AlertsTab({ me, data, readAll, press, opens }: {
  me: StaffMe; data: StaffNotifications; readAll: () => void; press: (row: StaffNotification) => void; opens: (link: string | null) => boolean;
}) {
  const c = useTheme();
  if (!data.rows.length) return <EmptyState text="No alerts yet. Low stock and other alerts meant for you arrive here." />;
  return <>
    {data.unread ? <Action compact label={'Mark all as read (' + data.unread + ')'} onPress={readAll} /> : null}
    {data.rows.map(row => <Entrance key={row.id}>
      <Pressable accessibilityRole="button" accessibilityLabel={[row.read ? '' : 'Unread', row.title, row.body, when(me, row.at)].filter(Boolean).join(', ')}
        disabled={row.read && !opens(row.link)} onPress={() => press(row)}>
        <Card><View style={{ flexDirection: 'row', gap: space.md }}>
          <View style={{ flex: 1, gap: space.xs }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              {row.read ? null : <Dot color="#ff6b3d" />}
              <Text style={[type.text, { flex: 1, color: c.ink, fontWeight: row.read ? '500' : '700' }]}>{row.title}</Text>
            </View>
            {row.body ? <Text style={[type.label, { color: c.muted }]}>{row.body}</Text> : null}
            <Text style={[type.caption, type.mono, { color: c.muted }]}>{when(me, row.at)}</Text>
          </View>
          {opens(row.link) ? <ChevronRight size={18} color={c.muted} style={{ alignSelf: 'center' }} /> : null}
        </View></Card>
      </Pressable>
    </Entrance>)}
  </>;
}
