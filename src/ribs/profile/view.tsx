import { Pressable, ScrollView, Text, View } from 'react-native';
import { Building2, ChevronRight, ExternalLink, LogOut, UserRound } from 'lucide-react-native';
import { Card } from '../../ui';
import { type, useTheme } from '../../theme';

export function ProfileView({ name, business, picker, logout, busy, openWeb }: {
  busy: boolean; name: string; business: string; picker: () => void; logout: () => void; openWeb: () => void;
}) {
  const c = useTheme();
  const actions = [{ label: 'Switch business', icon: Building2, press: picker }, { label: 'Open web app', icon: ExternalLink, press: openWeb }, { label: 'Sign out', icon: LogOut, press: logout }];
  return <ScrollView contentContainerStyle={{ gap: 24, padding: 24 }}>
    <View style={{ borderRadius: 24, padding: 24, backgroundColor: '#0b0b0c', gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16 }}><UserRound size={20} color="#ccc"/><Text style={[type.label, { color: '#ccc' }]}>Profile</Text></View>
      <Text accessibilityRole="header" style={[type.title, { color: '#fff' }]}>{name}</Text><Text style={[type.text, { color: '#d2d2d2' }]}>{business}</Text>
    </View><Card style={{ paddingVertical: 0, gap: 0 }}>{actions.map(({ label, icon: Icon, press }, index) =>
      <Pressable key={label} accessibilityRole="button" disabled={busy} onPress={press} style={{ minHeight: 64, flexDirection: 'row', gap: 12, alignItems: 'center', borderTopWidth: index ? 1 : 0, borderColor: c.line }}>
        <Icon size={20} color={c.muted}/><Text style={[type.label, { color: c.ink, flex: 1 }]}>{label}</Text><ChevronRight size={20} color={c.muted}/>
      </Pressable>)}</Card>
  </ScrollView>;
}
