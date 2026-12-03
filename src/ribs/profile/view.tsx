import { ScrollView, Text } from 'react-native';
import { Action, Card } from '../../ui';
import { space, type, useTheme } from '../../theme';

export function ProfileView({ name, business, picker, logout, busy, openWeb }: {
  busy: boolean; name: string; business: string; picker: () => void; logout: () => void; openWeb: () => void;
}) {
  const c = useTheme();
  return <ScrollView contentContainerStyle={{ gap: space.lg, padding: space.xl }}>
    <Text accessibilityRole="header" style={[type.title, { color: c.ink }]}>Profile</Text>
    <Card style={{ backgroundColor: '#101010', padding: space.xl }}><Text style={[type.heading, { color: '#fff' }]}>{name}</Text><Text style={[type.text, { color: '#d0d0d0' }]}>{business}</Text></Card>
    <Card><Action disabled={busy} label="Switch business" onPress={picker} /><Action label="Open web app" onPress={openWeb} />
      <Action primary disabled={busy} label="Sign out" onPress={logout} /></Card>
  </ScrollView>;
}
