import { Animated, StyleSheet, Text as NativeText, TextInput as NativeInput, type TextProps } from 'react-native';
import { FamiljenGrotesk_400Regular, FamiljenGrotesk_500Medium, FamiljenGrotesk_600SemiBold } from '@expo-google-fonts/familjen-grotesk';

/** The Razorbill website's typeface, everywhere. Big text is light and tight; weight stops at 600. */
export const fonts = { FamiljenGrotesk_400Regular, FamiljenGrotesk_500Medium, FamiljenGrotesk_600SemiBold };

// Fonts loaded at runtime (Expo Go) are one family per weight, so fontWeight must become fontFamily.
function useFont<P extends { style?: unknown }>(props: P): P {
  const flat = StyleSheet.flatten(props.style as never) as { fontWeight?: string | number; fontFamily?: string } | undefined;
  if (flat?.fontFamily) return props;
  const weight = flat?.fontWeight === 'bold' ? 700 : Number(flat?.fontWeight) || 400;
  const fontFamily = weight >= 600 ? 'FamiljenGrotesk_600SemiBold' : weight >= 500 ? 'FamiljenGrotesk_500Medium' : 'FamiljenGrotesk_400Regular';
  return { ...props, style: [props.style, { fontFamily, fontWeight: 'normal' }] };
}

export function Text(props: TextProps) { return <NativeText {...useFont(props)} />; }
export function TextInput(props: React.ComponentProps<typeof NativeInput>) { return <NativeInput {...useFont(props)} />; }
export const AnimatedText = Animated.createAnimatedComponent(Text);
