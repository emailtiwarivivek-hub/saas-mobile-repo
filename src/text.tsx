import { createContext, useContext } from 'react';
import { Animated, StyleSheet, Text as NativeText, TextInput as NativeInput, type TextProps } from 'react-native';
import {
  PlusJakartaSans_400Regular, PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { SpaceGrotesk_500Medium, SpaceGrotesk_600SemiBold, SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk';

export const fonts = {
  PlusJakartaSans_400Regular, PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold,
  SpaceGrotesk_500Medium, SpaceGrotesk_600SemiBold, SpaceGrotesk_700Bold,
};
/** One pairing everywhere (DESIGN.md): Space Grotesk for display, Plus Jakarta Sans for body and UI text. */
export const introFont = { title: 'SpaceGrotesk_600SemiBold', body: 'PlusJakartaSans_400Regular', strong: 'PlusJakartaSans_700Bold' };
/** Marks the get-started / sign-in / code screens; their body text is Jakarta like everywhere else. */
export const IntroType = createContext(false);
const jakarta: Record<string, string> = {
  '400': 'PlusJakartaSans_400Regular', normal: 'PlusJakartaSans_400Regular', '500': 'PlusJakartaSans_500Medium',
  '600': 'PlusJakartaSans_600SemiBold', '700': 'PlusJakartaSans_700Bold', bold: 'PlusJakartaSans_700Bold', '800': 'PlusJakartaSans_800ExtraBold', '900': 'PlusJakartaSans_800ExtraBold',
};
const grotesk: Record<string, string> = {
  '400': 'SpaceGrotesk_500Medium', normal: 'SpaceGrotesk_500Medium', '500': 'SpaceGrotesk_500Medium',
  '600': 'SpaceGrotesk_600SemiBold', '700': 'SpaceGrotesk_700Bold', bold: 'SpaceGrotesk_700Bold', '800': 'SpaceGrotesk_700Bold', '900': 'SpaceGrotesk_700Bold',
};

// Fonts loaded at runtime (Expo Go) are one family per weight, so fontWeight must become fontFamily.
// Display text — titles, headings and figures, i.e. anything set at 17px or larger — is Space Grotesk;
// body and UI text below that is Plus Jakarta Sans. An explicit fontFamily (intro titles) passes through.
function useFont<P extends { style?: unknown }>(props: P): P {
  const intro = useContext(IntroType);
  const flat = StyleSheet.flatten(props.style as never) as { fontWeight?: string | number; fontFamily?: string; fontSize?: number } | undefined;
  if (flat?.fontFamily) return props;
  const weight = String(flat?.fontWeight ?? '400');
  if (intro && (flat?.fontSize ?? 0) < 17) {
    return { ...props, style: [props.style, { fontFamily: Number(flat?.fontWeight ?? 400) >= 600 ? introFont.strong : jakarta[weight] ?? jakarta['400'], fontWeight: 'normal' }] };
  }
  const byWeight = (flat?.fontSize ?? 0) >= 17 ? grotesk : jakarta;
  return { ...props, style: [props.style, { fontFamily: byWeight[weight] ?? byWeight['400'], fontWeight: 'normal' }] };
}

export function Text(props: TextProps) { return <NativeText {...useFont(props)} />; }
export function TextInput(props: React.ComponentProps<typeof NativeInput>) { return <NativeInput {...useFont(props)} />; }
export const AnimatedText = Animated.createAnimatedComponent(Text);
