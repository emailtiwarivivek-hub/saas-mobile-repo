import { ScrollView, Text, View } from 'react-native';
import { Clock3 } from 'lucide-react-native';
import { Action, Card, PillTabBar, type Tab } from '../../ui';
import { TabContent } from '../../motion';
import { type, useTheme } from '../../theme';
import type { CustomerHomeInteractor } from './interactor';
export function CustomerHomeView({ profile, email, config, picker, logout, busy, active, select }:
  Pick<CustomerHomeInteractor, 'profile' | 'email' | 'config' | 'picker' | 'logout'> & { busy: boolean; active: Tab; select: (tab: Tab) => void }) {
  const c = useTheme();
  return <><TabContent active={active}><ScrollView contentContainerStyle={{ padding: 24, gap: 24 }}>
    <View style={{ backgroundColor: config.accent, borderRadius: 24, padding: 24, gap: 8 }}>
      <Text style={[type.label, { color: '#fff' }]}>{active === 'Home' ? profile.name : profile.business}</Text>
      <Text accessibilityRole="header" style={[type.heading, { color: '#fff' }]}>{active === 'Home' ? profile.business : profile.name}</Text>
    </View>
    {active === 'Home' ? <Card><Clock3 color={c.muted} size={20}/><Text style={[type.heading, { color: c.ink }]}>Coming next</Text></Card> :
      <Card><Text style={[type.text, { color: c.muted }]}>{email}</Text>
        {picker && <Action label="Switch profile" onPress={picker} disabled={busy}/>}<Action label="Sign out" onPress={logout} disabled={busy}/></Card>}
  </ScrollView></TabContent><PillTabBar active={active} live={null} select={select}/></>;
}
