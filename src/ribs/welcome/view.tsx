import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Art } from '../../art';
import { Entrance, EntranceGroup } from '../../motion';
import { Rings } from '../../rings';
import { Text } from '../../text';
import { size, space, type, useTheme } from '../../theme';
import { Action, Brand } from '../../ui';

export function WelcomeView({ start }: { start: () => void }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  return <ScrollView alwaysBounceVertical={false} contentInsetAdjustmentBehavior="never" showsVerticalScrollIndicator={false}
    style={{ backgroundColor: c.page }} contentContainerStyle={{ flexGrow: 1, width: '100%', maxWidth: size.form, alignSelf: 'center',
      paddingTop: insets.top + space.lg, paddingBottom: insets.bottom + space.xl, paddingHorizontal: space.xl }}>
    <Brand />
    <EntranceGroup>
      <Entrance><View style={{ marginTop: 56, gap: space.lg }}>
        <Text accessibilityRole="header" style={[type.title, { fontSize: 46, lineHeight: 48, letterSpacing: -1.6, color: c.ink, textAlign: 'center' }]}>{'Every place\nyou belong'}</Text>
        <Text style={[type.text, { fontSize: 17, color: c.muted, textAlign: 'center' }]}>Order, book and track in one app</Text>
      </View></Entrance>
      <View style={{ flexGrow: 1, justifyContent: 'center', paddingVertical: space.xl }}><Rings height={280}><Art name="bag" size={216} /></Rings></View>
      <Entrance><View style={{ gap: space.lg }}>
        <Action primary label="Get started" onPress={start} />
        <Text style={[type.label, { color: c.muted, textAlign: 'center' }]}>Made by Razorbill</Text>
      </View></Entrance>
    </EntranceGroup>
  </ScrollView>;
}
