import { createContext, useContext } from 'react';
import { Animated, StyleSheet, Text as NativeText, TextInput as NativeInput, type TextProps } from 'react-native';
import {
  PlusJakartaSans_400Regular, PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { Poppins_400Regular, Poppins_500Medium, Poppins_600SemiBold, Poppins_700Bold } from '@expo-google-fonts/poppins';
import { SpaceGrotesk_600SemiBold } from '@expo-google-fonts/space-grotesk';
import { Inter_400Regular, Inter_600SemiBold } from '@expo-google-fonts/inter';
import { BusinessStyle } from './theme';

export const fonts = { Poppins_400Regular, Poppins_500Medium, Poppins_600SemiBold, Poppins_700Bold, PlusJakartaSans_400Regular, PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold, SpaceGrotesk_600SemiBold, Inter_400Regular, Inter_600SemiBold };
/** Get started, sign in and code: their own lettering. Titles pass it as fontFamily; other text gets Inter inside `IntroType`. */
export const introFont = { title: 'SpaceGrotesk_600SemiBold', body: 'Inter_400Regular', strong: 'Inter_600SemiBold' };
export const IntroType = createContext(false);
const poppins: Record<string, string> = {
  '400': 'Poppins_400Regular', normal: 'Poppins_400Regular', '500': 'Poppins_500Medium',
  '600': 'Poppins_600SemiBold', '700': 'Poppins_700Bold', bold: 'Poppins_700Bold', '800': 'Poppins_700Bold', '900': 'Poppins_700Bold',
};
const jakarta: Record<string, string> = {
  '400': 'PlusJakartaSans_400Regular', normal: 'PlusJakartaSans_400Regular', '500': 'PlusJakartaSans_500Medium',
  '600': 'PlusJakartaSans_600SemiBold', '700': 'PlusJakartaSans_700Bold', bold: 'PlusJakartaSans_700Bold', '800': 'PlusJakartaSans_800ExtraBold', '900': 'PlusJakartaSans_800ExtraBold',
};

// Fonts loaded at runtime (Expo Go) are one family per weight, so fontWeight must become fontFamily.
// Poppins inside a business, Inter on the first screens, Plus Jakarta Sans on the profile picker.
function useFont<P extends { style?: unknown }>(props: P): P {
  const business = useContext(BusinessStyle);
  const intro = useContext(IntroType);
  const flat = StyleSheet.flatten(props.style as never) as { fontWeight?: string | number; fontFamily?: string } | undefined;
  if (flat?.fontFamily) return props;
  if (intro) return { ...props, style: [props.style, { fontFamily: Number(flat?.fontWeight ?? 400) >= 500 ? introFont.strong : introFont.body, fontWeight: 'normal' }] };
  const byWeight = business ? poppins : jakarta;
  return { ...props, style: [props.style, { fontFamily: byWeight[String(flat?.fontWeight ?? '400')] ?? byWeight['400'], fontWeight: 'normal' }] };
}

export function Text(props: TextProps) { return <NativeText {...useFont(props)} />; }
export function TextInput(props: React.ComponentProps<typeof NativeInput>) { return <NativeInput {...useFont(props)} />; }
export const AnimatedText = Animated.createAnimatedComponent(Text);
