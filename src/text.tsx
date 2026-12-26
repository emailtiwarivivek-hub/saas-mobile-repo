import { createContext } from 'react';
import { Animated, StyleSheet, Text as NativeText, TextInput as NativeInput, type TextProps } from 'react-native';
// One import per weight: the package's main file would put all 18 Poppins files in the app.
import { Poppins_400Regular } from '@expo-google-fonts/poppins/400Regular';
import { Poppins_500Medium } from '@expo-google-fonts/poppins/500Medium';
import { Poppins_600SemiBold } from '@expo-google-fonts/poppins/600SemiBold';
import { Poppins_700Bold } from '@expo-google-fonts/poppins/700Bold';

export const fonts = { Poppins_400Regular, Poppins_500Medium, Poppins_600SemiBold, Poppins_700Bold };
/** Reference type: one rounded geometric family (Poppins) everywhere; extra-bold tight headings. */
export const introFont = { title: 'Poppins_700Bold', body: 'Poppins_400Regular', strong: 'Poppins_700Bold' };
/** Marks the get-started / sign-in / code screens; type is Poppins like everywhere else. */
export const IntroType = createContext(false);
const poppins: Record<string, string> = {
  '400': 'Poppins_400Regular', normal: 'Poppins_400Regular', '500': 'Poppins_500Medium',
  '600': 'Poppins_600SemiBold', '700': 'Poppins_700Bold', bold: 'Poppins_700Bold',
  '800': 'Poppins_700Bold', '900': 'Poppins_700Bold', // no style uses these, so the 800 file is not shipped
};

// Fonts loaded at runtime (Expo Go) are one family per weight, so fontWeight must become fontFamily.
// Headings (17px+) render at least bold, matching the reference's extra-bold tight display type.
function useFont<P extends { style?: unknown }>(props: P): P {
  const flat = StyleSheet.flatten(props.style as never) as { fontWeight?: string | number; fontFamily?: string; fontSize?: number } | undefined;
  if (flat?.fontFamily) return props;
  let weight = String(flat?.fontWeight ?? '400');
  if ((flat?.fontSize ?? 0) >= 17 && Number(flat?.fontWeight ?? 400) < 700) weight = '700';
  return { ...props, style: [props.style, { fontFamily: poppins[weight] ?? poppins['400'], fontWeight: 'normal' }] };
}

export function Text(props: TextProps) { return <NativeText {...useFont(props)} />; }
export function TextInput(props: React.ComponentProps<typeof NativeInput>) { return <NativeInput {...useFont(props)} />; }
export const AnimatedText = Animated.createAnimatedComponent(Text);
