import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft } from 'lucide-react-native';
import { Brand, IconButton } from '../../ui';
import { size, space, type, useTheme } from '../../theme';
import { useCloseSheet, useSheetClose } from '../../motion';

export function AuthLayout({ children, back }: { children: ReactNode; back?: () => void }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const close = useCloseSheet(back);
  useSheetClose(back);
  return <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : Platform.OS === 'android' ? 'height' : undefined}
    style={{ flex: 1, backgroundColor: c.page }}>
    <ScrollView keyboardShouldPersistTaps="handled" contentInsetAdjustmentBehavior="never" alwaysBounceVertical={false}
      contentContainerStyle={{ width: '100%', maxWidth: size.form, alignSelf: 'center', paddingHorizontal: space.xl,
        paddingTop: insets.top + space.lg, paddingBottom: insets.bottom + space.xl }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, marginBottom: space.section }}>
        {back ? <IconButton label="Go back" onPress={close}><ArrowLeft color={c.ink} size={22} strokeWidth={1.5} /></IconButton> : null}
        <Brand />
      </View>
      <View style={{ gap: space.sm }}>{children}</View>
    </ScrollView>
  </KeyboardAvoidingView>;
}

/** Title and sentence on the sign-in screens. */
export const introCopy = { title: type.title, text: type.text } as const;
