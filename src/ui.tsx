import { Image, Pressable, Text, View } from 'react-native';
import { radius, size, space, type, useTheme } from './theme';

export function Brand({ color }: { color: string }) {
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
    <Image accessible={false} source={require('../assets/razorbill.png')} style={{ width: size.mark, height: size.mark }} />
    <Text style={[type.brand, { color }]}>Blade</Text>
  </View>;
}

export function Action({ label, onPress, disabled = false, primary = false }: {
  label: string; onPress: () => void; disabled?: boolean; primary?: boolean;
}) {
  const c = useTheme();
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => ({ minHeight: size.control, justifyContent: 'center', alignItems: 'center',
      paddingHorizontal: space.lg, borderRadius: radius, backgroundColor: primary ? c.ink : 'transparent',
      opacity: disabled || pressed ? 0.6 : 1 })}>
    <Text style={[type.label, { color: primary ? c.paper : c.ink }]}>{label}</Text>
  </Pressable>;
}

export function Notice({ text }: { text: string }) {
  const c = useTheme();
  return text ? <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={[type.text, { color: c.ink }]}>{text}</Text> : null;
}
