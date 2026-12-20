import { useEffect, useState, type ReactNode } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft } from 'lucide-react-native';
import { IconButton } from '../../ui';
import { IntroType } from '../../text';
import { size, space, useTheme } from '../../theme';
import { Sheet, useCloseSheet } from '../../motion';
import { Artwork, introBackdrop, IntroBrand } from '../welcome/art';

export function AuthLayout({ children, back }: { children: ReactNode; back?: () => void }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const close = useCloseSheet(back);
  const ios = Platform.OS === 'ios';
  const [keyboard, setKeyboard] = useState(false);
  useEffect(() => {
    const show = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', () => setKeyboard(true));
    const hide = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () => setKeyboard(false));
    return () => { show.remove(); hide.remove(); };
  }, [ios]);
  return <View style={[styles.root, { backgroundColor: introBackdrop(c.dark) }]}>
    <StatusBar style="light" />
    <KeyboardAvoidingView behavior={ios ? 'padding' : Platform.OS === 'android' ? 'height' : undefined} style={styles.fill}>
    <ScrollView keyboardShouldPersistTaps="handled" contentInsetAdjustmentBehavior="never" alwaysBounceVertical={false} contentContainerStyle={styles.scrollContent}>
      {/* The header area fills the space above the sheet so the sheet sits flush at the bottom with no empty gap. */}
      <View style={{
        flex: 1,
        minHeight: insets.top + (keyboard ? 64 : back ? 168 : 200),
        paddingTop: insets.top + (keyboard ? 8 : 12),
        paddingBottom: keyboard ? 8 : 12,
        paddingLeft: insets.left + (back ? 16 : 24),
        paddingRight: insets.right + (back ? 16 : 24),
      }}>
        <View style={styles.headerRow}>
          {back ? <IconButton dark label="Go back" onPress={close}><ArrowLeft color="#ffffff" size={20}/></IconButton> : null}
          <IntroBrand />
        </View>
        <View style={[styles.art, { top: insets.top + 68 }]}><Artwork /></View>
      </View>
      <Sheet dismiss={back} fit>
        <View style={[styles.sheetBody, {
          paddingLeft: insets.left + 24,
          paddingRight: insets.right + 24,
          paddingBottom: keyboard ? 16 : Math.max(24, insets.bottom + 12),
          backgroundColor: c.dark ? c.paper : '#ffffff',
        }]}><IntroType.Provider value>{children}</IntroType.Provider></View>
      </Sheet>
    </ScrollView>
    </KeyboardAvoidingView>
  </View>;
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  fill: { flex: 1 },
  scrollContent: { flexGrow: 1, overflow: 'hidden' },
  art: { position: 'absolute', left: 0, right: 0, bottom: space.md },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  sheetBody: { width: '100%', maxWidth: size.form, alignSelf: 'center', gap: 8 },
});

/** Left-aligned editorial title and sentence on the sheet, as on get started. */
export const introCopy = {
  title: { fontSize: 30, lineHeight: 37, fontWeight: '700', letterSpacing: -0.6 },
  text: { fontSize: 15, lineHeight: 22 },
} as const;
