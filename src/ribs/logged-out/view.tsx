import { useEffect, useState, type ReactNode } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft } from 'lucide-react-native';
import { Brand, IconButton } from '../../ui';
import { size, space, useTheme } from '../../theme';
import { Sheet, useCloseSheet } from '../../motion';
import { Illustration } from './illustration';

export function AuthLayout({ children, back }: { children: ReactNode; back?: () => void }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const close = useCloseSheet(back);
  const ios = Platform.OS === 'ios';
  const [keyboard, setKeyboard] = useState(false);
  const [roomForArt, setRoomForArt] = useState(true);
  useEffect(() => {
    const show = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', () => setKeyboard(true));
    const hide = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () => setKeyboard(false));
    return () => { show.remove(); hide.remove(); };
  }, [ios]);
  return <KeyboardAvoidingView behavior={ios ? 'padding' : Platform.OS === 'android' ? 'height' : undefined} style={{ flex: 1, backgroundColor: '#0b0b0c' }}>
    <StatusBar style="light" />
    <ScrollView keyboardShouldPersistTaps="handled" contentInsetAdjustmentBehavior="never" alwaysBounceVertical={false} contentContainerStyle={{ flexGrow: 1 }}>
      {/* The illustration fills the space above the sheet so the sheet sits flush at the bottom with no empty gap. */}
      <View style={{
        alignSelf: 'center',
        width: '100%',
        maxWidth: 680,
        flex: 1,
        minHeight: insets.top + (keyboard ? 64 : back ? 168 : 200),
        paddingTop: insets.top + (keyboard ? 8 : 12),
        paddingBottom: keyboard ? 8 : 12,
        paddingLeft: insets.left + (back ? 16 : 24),
        paddingRight: insets.right + (back ? 16 : 24),
        gap: keyboard ? 4 : space.sm,
      }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          {back && <IconButton dark label="Go back" onPress={close}><ArrowLeft color="#fff" size={20}/></IconButton>}
          <Brand />
        </View>
        <View style={{ flex: 1, justifyContent: 'center' }} onLayout={e => setRoomForArt(e.nativeEvent.layout.height >= 56)}>
          {(!keyboard || roomForArt) && <View style={{ width: '100%', flex: 1, maxHeight: back ? 160 : 240 }}><Illustration compact={!!back}/></View>}
        </View>
      </View>
      <Sheet dismiss={back} fit>
        <View style={{ width: '100%', maxWidth: size.form, alignSelf: 'center', paddingLeft: insets.left + 24, paddingRight: insets.right + 24, paddingBottom: keyboard ? 16 : Math.max(24, insets.bottom + 12), gap: 8, backgroundColor: c.paper }}>{children}</View>
      </Sheet>
    </ScrollView>
  </KeyboardAvoidingView>;
}
