import { type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { ArrowLeft } from 'lucide-react-native';
import { IconButton } from '../../ui';
import { size, type, useTheme } from '../../theme';
import { Sheet, useCloseSheet } from '../../motion';
import { Illustration } from './illustration';

export function AuthLayout({ children, back }: { children: ReactNode; back?: () => void }) {
  const { height, width } = useWindowDimensions();
  const c = useTheme();
  const close = useCloseSheet(back);
  return <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: '#0b0b0c' }}>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1 }}>
      <View style={{ alignSelf: 'center', width: '100%', maxWidth: 680, minHeight: back ? 184 : 240, height: height * (back ? .34 : .56), padding: 24, justifyContent: 'center' }}>
        {back && <View style={{ alignSelf: 'flex-start' }}><IconButton dark label="Go back" onPress={close}><ArrowLeft color="#fff" size={20}/></IconButton></View>}
        {back ? <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
          <Text accessibilityRole="header" style={[type.heading, { flex: 1, color: '#fff' }]}>Sign in to keep your day <Text style={{ color: '#c1e6d4' }}>on track</Text></Text>
          <View style={{ width: width < 380 ? '42%' : '50%', height: '100%' }}><Illustration compact/></View>
        </View> : <Illustration/>}
      </View>
      <Sheet dismiss={back}><View style={{ width: '100%', maxWidth: size.form, alignSelf: 'center', paddingHorizontal: 24, paddingBottom: 32, gap: 8, backgroundColor: c.paper }}>{children}</View></Sheet>
    </ScrollView>
  </KeyboardAvoidingView>;
}
