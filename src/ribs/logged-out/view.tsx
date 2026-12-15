import { useEffect, useState, type ReactNode } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft } from 'lucide-react-native';
import { Brand, IconButton } from '../../ui';
import { size, space, useTheme } from '../../theme';
import { Sheet, useCloseSheet } from '../../motion';
import { BACKDROP_BASE, TypeRepeater } from './type-repeater';

export function AuthLayout({ children, back, welcome = false }: { children: ReactNode; back?: () => void; welcome?: boolean }) {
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
  if (welcome) {
    return <View style={styles.root}>
      <StatusBar style="light" />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="never"
        alwaysBounceVertical={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={[styles.welcomeHeader, {
          paddingTop: insets.top + space.md,
          paddingLeft: insets.left + space.xl,
          paddingRight: insets.right + space.xl,
        }]}>
          <Brand />
        </View>
        {/* Takes the room the text leaves; inside the scroll, so long text (large system font) never sits on the letters. */}
        <View style={styles.welcomeType}><TypeRepeater /></View>
        <View style={[styles.welcomeBody, {
          paddingLeft: insets.left + space.xl,
          paddingRight: insets.right + space.xl,
          paddingBottom: Math.max(space.xl, insets.bottom + space.md),
        }]}>
          {children}
        </View>
      </ScrollView>
    </View>;
  }
  return <View style={styles.root}>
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
          {back ? <IconButton dark label="Go back" onPress={close}><ArrowLeft color="#fff" size={20}/></IconButton> : null}
          <Brand />
        </View>
        <View style={[styles.sheetType, { top: insets.top + 68 }]}><TypeRepeater /></View>
      </View>
      <Sheet dismiss={back} fit>
        <View style={[styles.sheetBody, {
          paddingLeft: insets.left + 24,
          paddingRight: insets.right + 24,
          paddingBottom: keyboard ? 16 : Math.max(24, insets.bottom + 12),
          backgroundColor: c.paper,
        }]}>{children}</View>
      </Sheet>
    </ScrollView>
    </KeyboardAvoidingView>
  </View>;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: BACKDROP_BASE },
  fill: { flex: 1 },
  scrollContent: { flexGrow: 1, overflow: 'hidden' },
  welcomeHeader: { alignSelf: 'center', width: '100%', maxWidth: size.page },
  welcomeType: { flexGrow: 1, minHeight: 132, marginTop: space.md, marginBottom: space.xl },
  // Stops short of the sheet: white letters would run into its white edge.
  sheetType: { position: 'absolute', left: 0, right: 0, bottom: space.xl },
  welcomeBody: { width: '100%', maxWidth: size.form, alignSelf: 'center', gap: space.xl },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  sheetBody: { width: '100%', maxWidth: size.form, alignSelf: 'center', gap: 8 },
});
