import type { QueryClient } from '@tanstack/react-query';
import { X } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, StyleSheet, View, type TextInputProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Sheet, SheetNavigation, useCloseSheet } from '../../motion';
import { Text, TextInput } from '../../text';
import { size, space, type, useTheme } from '../../theme';
import { IconButton, Pressable } from '../../ui';
import type { Portal } from '../customer-home/interactor';

export function refreshFitness(client: QueryClient, rib: Portal) {
  return Promise.all([
    client.invalidateQueries({ queryKey: rib.fitnessKey }),
    client.invalidateQueries({ queryKey: ['portal', rib.profile.person_id, 'home'] }),
  ]);
}

export const fitnessStyles = StyleSheet.create({
  list: { padding: space.lg, gap: space.md },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, alignItems: 'center' },
  field: { gap: space.xs },
});

export function FitnessField({ label, accessibilityLabel, ...props }: TextInputProps & { label: string }) {
  const c = useTheme();
  return <View style={fitnessStyles.field}>
    <Text style={[type.label, { color: c.muted }]}>{label}</Text>
    <TextInput {...props} accessibilityLabel={accessibilityLabel ?? label}
      style={[type.text, { minHeight: 48, color: c.ink, backgroundColor: c.paper, borderWidth: 1,
        borderColor: c.line, borderRadius: c.buttonRadius, paddingHorizontal: space.md, paddingVertical: space.sm }]} />
  </View>;
}

export function FitnessChip({ label, selected = false, disabled, onPress }: {
  label: string; selected?: boolean; disabled: boolean; onPress: () => void;
}) {
  const c = useTheme();
  return <Pressable accessibilityRole="button" accessibilityState={{ selected, disabled }} disabled={disabled} onPress={onPress}
    style={{ minHeight: 44, maxWidth: '100%', justifyContent: 'center', borderRadius: c.buttonRadius,
      borderWidth: selected ? 0 : 1, borderColor: selected ? c.cta : c.line, backgroundColor: selected ? c.cta : c.paper,
      paddingHorizontal: space.md, paddingVertical: space.xs, opacity: disabled ? 0.5 : 1 }}>
    <Text style={[type.label, { color: selected ? c.ctaInk : c.ink }]}>{label}</Text>
  </Pressable>;
}

function SheetBody({ title, close, guarded, locked, children }: {
  title: string; close: () => void; guarded?: boolean; locked?: boolean; children: ReactNode;
}) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const dismiss = useCloseSheet(close);
  const requestClose = () => { if (!locked) dismiss(); };
  return <Modal transparent animationType="none" onRequestClose={requestClose}>
    <View style={{ flex: 1, backgroundColor: '#0008', paddingTop: insets.top + space.md }}><View style={{ flex: 1, width: '100%', maxWidth: size.page, alignSelf: 'center' }}>
      <Sheet hasClose dismiss={guarded || locked ? undefined : close}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : Platform.OS === 'android' ? 'height' : undefined}
          style={{ flex: 1, backgroundColor: c.page, paddingBottom: insets.bottom, paddingLeft: insets.left, paddingRight: insets.right }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.lg, gap: space.sm }}>
            <Text accessibilityRole="header" style={[c.heading, { flex: 1, color: c.ink }]}>{title}</Text>
            <IconButton label={'Close ' + title.toLowerCase()} disabled={locked} onPress={requestClose}>
              <X size={20} color={c.ink} />
            </IconButton>
          </View>
          {children}
        </KeyboardAvoidingView>
      </Sheet></View>
    </View>
  </Modal>;
}

export function FitnessSheet(props: Parameters<typeof SheetBody>[0]) {
  return <SheetNavigation enabled={false}><SheetBody {...props} /></SheetNavigation>;
}

export function FitnessSuccess({ children }: { children: ReactNode }) {
  const c = useTheme();
  return <Text accessibilityLiveRegion="polite" style={[type.text, { color: c.success }]}>✓ {children}</Text>;
}
