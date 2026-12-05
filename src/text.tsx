import { Animated, StyleSheet, Text as NativeText, TextInput as NativeInput, type TextProps } from 'react-native';
import {
  PlusJakartaSans_400Regular, PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold,
} from '@expo-google-fonts/plus-jakarta-sans';

export const fonts = { PlusJakartaSans_400Regular, PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold };
const byWeight: Record<string, string> = {
  '400': 'PlusJakartaSans_400Regular', normal: 'PlusJakartaSans_400Regular', '500': 'PlusJakartaSans_500Medium',
  '600': 'PlusJakartaSans_600SemiBold', '700': 'PlusJakartaSans_700Bold', bold: 'PlusJakartaSans_700Bold', '800': 'PlusJakartaSans_800ExtraBold', '900': 'PlusJakartaSans_800ExtraBold',
};

// Fonts loaded at runtime (Expo Go) are one family per weight, so fontWeight must become fontFamily.
function withFont<P extends { style?: unknown }>(props: P): P {
  const flat = StyleSheet.flatten(props.style as never) as { fontWeight?: string | number; fontFamily?: string } | undefined;
  if (flat?.fontFamily) return props;
  return { ...props, style: [props.style, { fontFamily: byWeight[String(flat?.fontWeight ?? '400')] ?? byWeight['400'], fontWeight: 'normal' }] };
}

export function Text(props: TextProps) { return <NativeText {...withFont(props)} />; }
export function TextInput(props: React.ComponentProps<typeof NativeInput>) { return <NativeInput {...withFont(props)} />; }
export const AnimatedText = Animated.createAnimatedComponent(Text);
