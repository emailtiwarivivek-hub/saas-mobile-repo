import { useEffect, useState, type ReactNode } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft } from 'lucide-react-native';
import { IconButton } from '../../ui';
import { size, useTheme } from '../../theme';
import { Sheet, useCloseSheet, useSheetClose } from '../../motion';
import { Illustration } from './illustration';

export function AuthLayout({ children, back, plain = false }: { children: ReactNode; back?: () => void; plain?: boolean }) {
  if (plain) return <PlainAuthLayout back={back}>{children}</PlainAuthLayout>;
  return <SheetAuthLayout back={back}>{children}</SheetAuthLayout>;
}

function SheetAuthLayout({ children, back }: { children: ReactNode; back?: () => void }) {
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
      <View style={{ alignSelf: 'center', width: '100%', maxWidth: 680, flex: 1, minHeight: insets.top + (keyboard ? 56 : back ? 120 : 104), paddingTop: insets.top + (keyboard ? 4 : back ? 12 : 16), paddingBottom: keyboard ? 4 : back ? 12 : 16, paddingLeft: insets.left + (back ? 16 : 24), paddingRight: insets.right + (back ? 16 : 24) }}>
        {back && <View style={{ alignSelf: 'flex-start' }}><IconButton dark label="Go back" onPress={close}><ArrowLeft color="#fff" size={20}/></IconButton></View>}
        <View style={{ flex: 1, justifyContent: 'center' }} onLayout={e => setRoomForArt(e.nativeEvent.layout.height >= 56)}>
          {(!keyboard || roomForArt) && <View style={{ width: '100%', flex: 1, maxHeight: back ? 200 : 280 }}><Illustration compact={!!back}/></View>}
        </View>
      </View>
      <Sheet dismiss={back} fit>
        <View style={{ width: '100%', maxWidth: size.form, alignSelf: 'center', paddingLeft: insets.left + 24, paddingRight: insets.right + 24, paddingBottom: keyboard ? 16 : Math.max(24, insets.bottom + 12), gap: 8, backgroundColor: c.paper }}>{children}</View>
      </Sheet>
    </ScrollView>
  </KeyboardAvoidingView>;
}

function PlainAuthLayout({ children, back }: { children: ReactNode; back?: () => void }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  useSheetClose(back);
  const close = useCloseSheet(back);
  const ios = Platform.OS === 'ios';
  return <KeyboardAvoidingView behavior={ios ? 'padding' : Platform.OS === 'android' ? 'height' : undefined} style={{ flex: 1, backgroundColor: c.paper }}>
    <StatusBar style={c.dark ? 'light' : 'dark'} />
    <ScrollView contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled" style={{ flex: 1, backgroundColor: c.paper }}
      contentContainerStyle={{
        paddingTop: ios ? 16 : insets.top + 16,
        paddingBottom: ios ? 24 : insets.bottom + 24,
        paddingLeft: insets.left + 24,
        paddingRight: insets.right + 24,
      }}>
      <View style={{ width: '100%', maxWidth: size.form, alignSelf: 'center', gap: 8 }}>
        {back && <View style={{ alignSelf: 'flex-start', marginBottom: 16 }}>
          <IconButton label="Go back" onPress={close}><ArrowLeft color={c.ink} size={20}/></IconButton>
        </View>}
        {children}
      </View>
    </ScrollView>
  </KeyboardAvoidingView>;
}
