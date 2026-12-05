import { type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, useWindowDimensions, View } from 'react-native';
import { ArrowLeft } from 'lucide-react-native';
import { IconButton } from '../../ui';
import { size, useTheme } from '../../theme';
import { Sheet, useCloseSheet } from '../../motion';
import { Illustration } from './illustration';

export function AuthLayout({ children, back }: { children: ReactNode; back?: () => void }) {
  const { height } = useWindowDimensions();
  const c = useTheme();
  const close = useCloseSheet(back);
  return <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: '#0b0b0c' }}>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1 }}>
      {/* The illustration takes whatever height is left, so the sheet (and its button or code boxes) always fits above the fold and the keyboard. */}
      <View style={{ alignSelf: 'center', width: '100%', maxWidth: 680, flex: 1, minHeight: back ? 120 : 180, maxHeight: height * (back ? .34 : .5), padding: back ? 16 : 24, justifyContent: 'center' }}>
        {back && <View style={{ alignSelf: 'flex-start' }}><IconButton dark label="Go back" onPress={close}><ArrowLeft color="#fff" size={20}/></IconButton></View>}
        <View style={{ flex: 1 }}><Illustration compact={!!back}/></View>
      </View>
      <Sheet dismiss={back}><View style={{ width: '100%', maxWidth: size.form, alignSelf: 'center', paddingHorizontal: 24, paddingBottom: 32, gap: 8, backgroundColor: c.paper }}>{children}</View></Sheet>
    </ScrollView>
  </KeyboardAvoidingView>;
}
