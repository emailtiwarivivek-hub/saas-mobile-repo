import { useState } from 'react';
import { ActivityIndicator, Modal, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Ellipsis } from 'lucide-react-native';
import { Action, IconButton, Notice, Pill } from '../../ui';
import { space, type, useTheme } from '../../theme';
import type { Ticket } from '../orders/interactor';

export function OrderDetailView({ ticket, accent, close, refresh, advance, error }: {
  ticket?: Ticket; accent: string; close: () => void; refresh: () => void; advance: (stage: string) => void; error: string;
}) {
  const c = useTheme();
  const [menu, setMenu] = useState(false);
  return <Modal visible animationType="slide" onRequestClose={close}>
    <SafeAreaView style={{ flex: 1, backgroundColor: '#090909' }} edges={['top', 'left', 'right']}>
      <View style={{ padding: space.xl, paddingBottom: 40, gap: 8 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <IconButton dark label="Back to orders" onPress={close}><ArrowLeft color="#fff" /></IconButton>
          <IconButton dark label="Order menu" onPress={() => setMenu(!menu)}><Ellipsis color="#fff" /></IconButton>
        </View>
        {menu && <View style={{ alignSelf: 'flex-end', backgroundColor: c.paper, borderRadius: 24 }}>
          <Action label="Refresh order" onPress={() => { setMenu(false); refresh(); }} /></View>}
      </View>
      <SafeAreaView edges={['bottom']} style={{ flex: 1, marginTop: -12, backgroundColor: c.paper, borderTopLeftRadius: 32, borderTopRightRadius: 32 }}>
        <ScrollView contentContainerStyle={{ padding: space.xl, gap: space.lg }}>
          <Notice text={error} />{!!error && <Action label="Retry" onPress={refresh} />}
          {!ticket && !error && <ActivityIndicator accessibilityLabel="Loading order" />}
          {ticket && <>
            <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
              <Text accessibilityRole="header" style={[type.title, type.mono, { color: c.ink }]}>{ticket.number}</Text>
              <Pill text={ticket.status} accent={accent} /></View>
            <Text style={[type.text, { color: c.muted }]}>{ticket.place} · {ticket.age}</Text>
            {ticket.items.map((item, index) => <View key={index} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderTopWidth: 1, borderColor: c.line, paddingTop: 14 }}>
              <Pill text={item.qty + '×'} accent="#303030" />
              <View style={{ flex: 1 }}><Text style={[type.label, { color: c.ink }]}>{item.name}</Text>
                {!!item.options && <Text style={{ color: c.muted }}>{item.options}</Text>}
                {item.free_qty > 0 && <Text style={{ color: c.muted }}>{item.free_qty} free</Text>}</View>
              {item.amount && <Pill text={item.amount} accent={accent} />}</View>)}
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderColor: c.line, paddingTop: 18 }}>
              <Text style={[type.heading, { color: c.ink }]}>Total</Text><Text style={[type.heading, { color: c.ink }]}>{ticket.total}</Text></View>
            <Notice text={ticket.error} />
            {ticket.action && <Action primary label={ticket.sending ? 'Updating…' : ticket.action} disabled={ticket.sending || !!error} onPress={() => advance(ticket.stage)} />}
          </>}
        </ScrollView>
      </SafeAreaView>
    </SafeAreaView>
  </Modal>;
}
