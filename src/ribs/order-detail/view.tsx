import { useEffect, useRef } from 'react';
import { ActivityIndicator, Animated, Modal, PanResponder, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, RotateCw } from 'lucide-react-native';
import { Action, IconButton, Notice, Pill } from '../../ui';
import { animate, useReducedMotion } from '../../motion';
import { type, useTheme } from '../../theme';
import type { Ticket } from '../orders/interactor';
import type { CardOrigin } from '../orders/view';

export function OrderDetailView({ ticket, accent, close, refresh, advance, error, origin }: {
  ticket?: Ticket; accent: string; close: () => void; refresh: () => void; advance: (stage: string) => void; error: string; origin: CardOrigin;
}) {
  const c = useTheme();
  const { width, height } = useWindowDimensions();
  const reduced = useReducedMotion();
  const progress = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduced === null) return;
    if (reduced) progress.setValue(1); else animate(progress, 1, 220);
    return () => progress.stopAnimation();
  }, [progress, reduced]);
  const dismiss = () => reduced === false ? animate(progress, 0, 160, close) : close();
  const drag = PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => g.dy > 4 && g.dy > Math.abs(g.dx),
    onPanResponderMove: (_, g) => { if (reduced === false) progress.setValue(Math.max(.4, 1 - Math.max(0, g.dy) / height)); },
    onPanResponderRelease: (_, g) => { if (g.dy > 64 || g.vy > .8) dismiss(); else if (reduced === false) animate(progress, 1, 160); },
    onPanResponderTerminate: () => { if (reduced === false) animate(progress, 1, 160); },
  });
  const from = (start: number, end: number) => progress.interpolate({ inputRange: [0, 1], outputRange: [start, end] });
  return <Modal transparent visible animationType="none" onRequestClose={dismiss}>
    <Animated.View style={{ flex: 1, opacity: from(.3, 1), backgroundColor: '#0b0b0c', transform: [
      { translateX: from(origin.x + origin.width / 2 - width / 2, 0) }, { translateY: from(origin.y + origin.height / 2 - height / 2, 0) },
      { scaleX: from(Math.max(.1, origin.width / width), 1) }, { scaleY: from(Math.max(.1, origin.height / height), 1) }] }}>
      <SafeAreaView style={{ flex: 1 }} edges={['top','left','right']}>
        <View style={{ padding: 24, gap: 16 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <IconButton dark label="Back to orders" onPress={dismiss}><ArrowLeft color="#fff" size={20}/></IconButton>
            <IconButton dark label="Refresh order" onPress={refresh}><RotateCw color="#fff" size={20}/></IconButton>
          </View>
          {ticket && <View style={{ gap: 4 }}><Text style={[type.label, { color: '#c4c5c5' }]}>{ticket.status} · {ticket.age}</Text>
            <Text accessibilityRole="header" style={[type.title, { color: '#fff' }]}>{ticket.number}</Text>
            <Text style={[type.text, { color: '#ddd' }]}>{ticket.place}</Text></View>}
        </View>
        <SafeAreaView edges={['bottom']} style={{ flex: 1, borderTopLeftRadius: 32, borderTopRightRadius: 32, backgroundColor: c.paper }}>
          <View {...drag.panHandlers} style={{ minHeight: 44, alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: c.line }}/>
          </View>
          <ScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 24, gap: 16 }}>
            <Notice text={error}/>{!!error && <Action label="Retry" onPress={refresh}/>}
            {!ticket && !error && <ActivityIndicator accessibilityLabel="Loading order"/>}
            {ticket && <><Text style={[type.heading, { color: c.ink }]}>{ticket.title}</Text>
              {ticket.items.map((item, i) => <View key={i} style={{ flexDirection: 'row', gap: 12, alignItems: 'center', paddingTop: 16, borderTopWidth: 1, borderColor: c.line }}>
                <Text style={[type.label, { color: c.muted }]}>{item.qty}×</Text><View style={{ flex: 1 }}>
                  <Text style={[type.label, { color: c.ink }]}>{item.name}</Text>
                  {!!item.options && <Text style={{ color: c.muted }}>{item.options}</Text>}
                  {item.free_qty > 0 && <Text style={{ color: c.muted }}>{item.free_qty} free</Text>}</View>
                {item.amount && <Text style={[type.label, { color: c.ink }]}>{item.amount}</Text>}
              </View>)}
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderColor: c.line, paddingTop: 16 }}>
                <Text style={[type.heading, { color: c.ink }]}>Total</Text><Pill text={ticket.total} accent={accent}/></View>
              <Notice text={ticket.error}/></>}
          </ScrollView>
          {ticket?.action && <View style={{ padding: 16 }}><Action primary label={ticket.sending ? 'Updating…' : ticket.action}
            disabled={ticket.sending || !!error} onPress={() => advance(ticket.stage)}/></View>}
        </SafeAreaView>
      </SafeAreaView>
    </Animated.View>
  </Modal>;
}
