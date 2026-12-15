import { StyleSheet, View } from 'react-native';
import { ArrowRight, ArrowUpRight } from 'lucide-react-native';
import { Text } from '../../text';
import { Pressable } from '../../ui';
import { space } from '../../theme';
import { Entrance, EntranceGroup } from '../../motion';
import { BACKDROP_BASE } from '../logged-out/type-repeater';
import { AuthLayout } from '../logged-out/view';

const SUBTITLE_INK = 'rgba(255, 255, 255, 0.7)';

export function WelcomeView({ start }: { start: () => void }) {
  return <AuthLayout welcome><EntranceGroup>
    <Entrance><View style={styles.copy}>
      <Text accessibilityRole="header" style={styles.headline}>
        Your orders, classes and bills in one place
      </Text>
      <View style={styles.subtitleRow}>
        <View accessible={false} importantForAccessibility="no-hide-descendants" aria-hidden style={styles.arrowWrap}>
          <ArrowUpRight size={18} color={SUBTITLE_INK} strokeWidth={1.75} />
        </View>
        <Text style={styles.subtitle}>
          Sign in with the email your organisation has on file
        </Text>
      </View>
    </View></Entrance>
    <Entrance>
      <View accessible={false} importantForAccessibility="no-hide-descendants" aria-hidden style={styles.divider} />
    </Entrance>
    <Entrance><Pressable
      accessibilityRole="button"
      accessibilityLabel="Get started"
      onPress={start}
      style={({ pressed }) => [styles.button, pressed ? styles.buttonPressed : null]}
    >
      <Text style={styles.buttonText}>Get started</Text>
      <View accessible={false} importantForAccessibility="no-hide-descendants" aria-hidden>
        <ArrowRight size={18} color={BACKDROP_BASE} strokeWidth={2.2} />
      </View>
    </Pressable></Entrance>
  </EntranceGroup></AuthLayout>;
}

const styles = StyleSheet.create({
  copy: { gap: space.lg },
  headline: {
    fontSize: 36,
    lineHeight: 42,
    fontWeight: '500',
    letterSpacing: -0.8,
    color: '#ffffff',
  },
  subtitleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.md,
  },
  arrowWrap: {
    height: 22,
    justifyContent: 'center',
  },
  subtitle: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
    color: SUBTITLE_INK,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    minHeight: 56,
    paddingHorizontal: space.xl,
    paddingVertical: space.md,
    borderRadius: 999,
    borderCurve: 'continuous',
    backgroundColor: '#ffffff',
  },
  buttonPressed: { opacity: 0.88 },
  buttonText: {
    flexShrink: 1,
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '600',
    color: BACKDROP_BASE,
  },
});
