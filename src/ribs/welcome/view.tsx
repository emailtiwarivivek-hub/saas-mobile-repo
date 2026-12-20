import { useRef, useState } from 'react';
import { Animated, ScrollView, StyleSheet, type ScrollViewInstance, useWindowDimensions, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '../../text';
import { Pressable } from '../../ui';
import { size, space, useTheme } from '../../theme';
import { Entrance, EntranceGroup, useReducedMotion, useTransition } from '../../motion';
import { Artwork, introBackdrop, IntroBrand, NATIVE } from './art';

const pages = [
  { title: 'Every place you belong', text: 'Cafés, restaurants, hotels, gyms, schools, hospital pharmacies and couriers — one app for all of them.' },
  { title: 'Order, book and track', text: 'Order ahead, book your class, and follow your parcel from the hub to your door.' },
  { title: 'One pass at the desk', text: 'Show your pass at the counter, and check your plan, bills and balance any time.' },
];

/** Progress as three ledger segments, not dots: the current page fills in Blade blue. */
function Segment({ on }: { on: boolean }) {
  const c = useTheme();
  const filled = useTransition(on ? 1 : 0, false);
  return <Animated.View style={[styles.segment, {
    backgroundColor: filled.interpolate({ inputRange: [0, 1], outputRange: [c.line, c.dark ? c.ink : '#1d4ed8'] }),
  }]} />;
}

export function WelcomeView({ start }: { start: () => void }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height: screen } = useWindowDimensions();
  const reduced = useReducedMotion();
  const pager = useRef<ScrollViewInstance>(null);
  const [page, setPage] = useState(0);
  const last = page === pages.length - 1;
  const [swipe] = useState(() => new Animated.Value(0));
  const next = () => last ? start() : pager.current?.scrollTo({ x: (page + 1) * width, animated: reduced === false });

  return <View style={[styles.root, { backgroundColor: introBackdrop(c.dark) }]}>
    <StatusBar style={c.dark ? 'light' : 'dark'} />
    <ScrollView alwaysBounceVertical={false} contentInsetAdjustmentBehavior="never" showsVerticalScrollIndicator={false} contentContainerStyle={styles.grow}>
      <View style={[styles.header, { paddingTop: insets.top + space.md, paddingLeft: insets.left + space.xl, paddingRight: insets.right + space.lg }]}>
        <IntroBrand />
        {last ? null : <Pressable accessibilityRole="button" accessibilityLabel="Skip the introduction" onPress={start} style={styles.skip}>
          <Text style={[styles.skipText, { color: c.muted }]}>Skip</Text></Pressable>}
      </View>
      <View style={styles.stage}>
        <Artwork swipe={swipe} />
        <Animated.ScrollView ref={pager} horizontal pagingEnabled showsHorizontalScrollIndicator={false} bounces={false} overScrollMode="never" scrollEventThrottle={16}
          accessible={false} importantForAccessibility="no-hide-descendants" aria-hidden style={StyleSheet.absoluteFill}
          onLayout={() => pager.current?.scrollTo({ x: page * width, animated: false })}
          onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: swipe } } }], {
            useNativeDriver: NATIVE,
            listener: (event: { nativeEvent: { contentOffset: { x: number } } }) => setPage(Math.max(0, Math.min(pages.length - 1, Math.round(event.nativeEvent.contentOffset.x / width)))),
          })}>
          {pages.map(({ title }) => <View key={title} style={{ width }} />)}
        </Animated.ScrollView>
      </View>
      <View style={[styles.sheet, {
        backgroundColor: c.paper, borderTopColor: c.line,
        paddingLeft: insets.left + space.xl, paddingRight: insets.right + space.xl,
        paddingBottom: Math.max(space.xxl, insets.bottom + space.sm),
      }]}>
        <View style={styles.body}>
          <View accessible accessibilityRole="progressbar" accessibilityLabel={`Page ${page + 1} of ${pages.length}`} style={styles.segments}>
            {pages.map(({ title }, n) => <Segment key={title} on={n <= page} />)}
          </View>
          <View style={[styles.copy, screen < 700 && styles.copyShort]}><EntranceGroup key={page}>
            <Entrance><Text accessibilityRole="header" style={[styles.title, { color: c.ink }]}>{pages[page].title}</Text></Entrance>
            <Entrance><Text style={[styles.text, { color: c.muted }]}>{pages[page].text}</Text></Entrance>
          </EntranceGroup></View>
          <Pressable accessibilityRole="button" onPress={next}
            style={[styles.button, { backgroundColor: c.cta }]}>
            <Text style={[styles.buttonText, { color: c.ctaInk }]}>{last ? 'Get started' : 'Next'}</Text>
          </Pressable>
        </View>
      </View>
    </ScrollView>
  </View>;
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  grow: { flexGrow: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
  skip: { minWidth: 56, minHeight: 44, paddingHorizontal: space.md, alignItems: 'center', justifyContent: 'center' },
  skipText: { fontSize: 15, lineHeight: 20, fontWeight: '600' },
  stage: { flexGrow: 1, minHeight: 240, marginVertical: space.md, overflow: 'hidden' },
  sheet: { paddingTop: space.xl, borderTopWidth: 1, borderTopLeftRadius: 24, borderTopRightRadius: 24, borderCurve: 'continuous' },
  body: { width: '100%', maxWidth: size.form, alignSelf: 'center' },
  segments: { flexDirection: 'row', gap: space.sm },
  segment: { width: 32, height: 4, borderRadius: 2 },
  copy: { marginTop: space.lg, marginBottom: 40 },
  copyShort: { marginBottom: space.xl },
  title: { fontSize: 30, lineHeight: 36, fontWeight: '600', letterSpacing: -0.6 },
  text: { fontSize: 15, lineHeight: 22, minHeight: 44, marginTop: space.sm },
  button: { minHeight: 56, paddingHorizontal: space.xl, paddingVertical: space.md, borderRadius: 12, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center' },
  buttonText: { fontSize: 16, lineHeight: 22, fontWeight: '600' },
});
