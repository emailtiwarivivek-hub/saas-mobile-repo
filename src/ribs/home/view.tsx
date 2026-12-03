import { Pressable, ScrollView, Text, View } from 'react-native';
import { verticalName, type Business } from '../../lib/business';
import { size, space, type, useTheme } from '../../theme';
import { Action } from '../../ui';
import type { Tab } from './interactor';

export function HomeView({ business, openPicker, tab, select }: { business: Business; openPicker: () => void; tab: Tab; select: (tab: Tab) => void }) {
  const c = useTheme();
  return <View style={{ flex: 1 }}>
    <View style={{ padding: space.lg, backgroundColor: c.paper, flexDirection: 'row', alignItems: 'center', gap: space.sm, borderBottomWidth: 1, borderColor: c.line }}>
      <View style={{ flex: 1, gap: space.xs }}>
        <Text style={[type.heading, { color: c.ink }]}>{business.name}</Text>
        <Text style={[type.label, { color: c.muted }]}>{verticalName(business.vertical)}</Text>
      </View>
      <Action label="Businesses" onPress={openPicker} />
    </View>
    <ScrollView contentContainerStyle={{ padding: space.xl }}>
      <Text accessibilityRole="header" style={[type.title, { color: c.ink }]}>{tab}</Text>
    </ScrollView>
    <View accessibilityRole="tablist" style={{ flexDirection: 'row', borderTopWidth: 1, borderColor: c.line, backgroundColor: c.paper }}>
      {(['Dashboard', 'Orders'] as const).map(item => <Pressable key={item} accessibilityRole="tab"
        accessibilityState={{ selected: item === tab }} onPress={() => select(item)}
        style={{ flex: 1, minHeight: size.control, justifyContent: 'center', alignItems: 'center', borderTopWidth: 2, borderColor: item === tab ? c.ink : 'transparent' }}>
        <Text style={[type.label, { color: item === tab ? c.ink : c.muted }]}>{item}</Text>
      </Pressable>)}
    </View>
  </View>;
}
