import { useMemo, useRef, useState } from 'react';
import { Animated, Image, ScrollView, StyleSheet, type ScrollViewInstance, useWindowDimensions, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { introFont, Text } from '../../text';
import { Pressable } from '../../ui';
import { size, space } from '../../theme';
import { Entrance, EntranceGroup, useReducedMotion, useTransition } from '../../motion';
import { Art, ART_HEIGHT, INK, NATIVE } from './art';

const pages = [
  { title: 'Every place you belong', text: 'Café, hotel, gym, school, hospital and courier, all in one app.' },
  { title: 'Order, book and track', text: 'Order food, book classes and follow your parcels step by step.' },
  { title: 'One pass at the desk', text: 'Show your pass, and see your plan, bills and balance any time.' },
];

function Dot({ on }: { on: boolean }) {
  const grown = useTransition(on ? 1 : 0, false);
  return <Animated.View style={[styles.dot, {
    width: grown.interpolate({ inputRange: [0, 1], outputRange: [6, 24] }),
    backgroundColor: grown.interpolate({ inputRange: [0, 1], outputRange: ['#d4d6dc', INK] }),
  }]} />;
}

export function WelcomeView({ start }: { start: () => void }) {
  const insets = useSafeAreaInsets();
  const { width, height: screen } = useWindowDimensions();
  const titleSize = Math.min(28, width / 14); // the title stays on one line on narrow phones
  const reduced = useReducedMotion();
  const pager = useRef<ScrollViewInstance>(null);
  const [page, setPage] = useState(0);
  const [height, setHeight] = useState(0);
  const last = page === pages.length - 1;
  const fit = height ? Math.min(width / 390, height / ART_HEIGHT, 1.3) : 0;
  const [swipe] = useState(() => new Animated.Value(0));
  // The drawing works in its own points, so it gets the swipe in those too.
  const artWidth = fit ? width / fit : 0;
  const scroll = useMemo(() => swipe.interpolate({ inputRange: [0, width], outputRange: [0, artWidth] }), [artWidth, swipe, width]);
  const next = () => last ? start() : pager.current?.scrollTo({ x: (page + 1) * width, animated: reduced === false });

  return <View style={styles.root}>
    <StatusBar style="light" />
    <ScrollView alwaysBounceVertical={false} contentInsetAdjustmentBehavior="never" showsVerticalScrollIndicator={false} contentContainerStyle={styles.grow}>
      <View style={[styles.header, { paddingTop: insets.top + space.md, paddingLeft: insets.left + space.xl, paddingRight: insets.right + space.lg }]}>
        <View style={styles.brand}>
          <View style={styles.ring}><Image accessible={false} source={require('../../../assets/razorbill-black.png')} style={styles.mark} /></View>
          <Text style={styles.name}>Blade</Text>
        </View>
        {last ? null : <Pressable accessibilityRole="button" accessibilityLabel="Skip the introduction" onPress={start} style={styles.skip}><Text style={styles.skipText}>Skip</Text></Pressable>}
      </View>
      <View style={styles.stage} onLayout={event => setHeight(event.nativeEvent.layout.height)}>
        {fit ? <View pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants" aria-hidden style={[styles.art, {
          width: artWidth, left: (width - artWidth) / 2, top: (height - ART_HEIGHT) / 2, transform: [{ scale: fit }],
        }]}><Art width={artWidth} scroll={scroll} /></View> : null}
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
      <View style={[styles.sheet, { paddingLeft: insets.left + space.xl, paddingRight: insets.right + space.xl, paddingBottom: Math.max(space.xxl, insets.bottom + space.sm) }]}>
        <View style={styles.body}>
          <View accessible accessibilityRole="progressbar" accessibilityLabel={`Page ${page + 1} of ${pages.length}`} style={styles.dots}>{pages.map(({ title }, n) => <Dot key={title} on={n === page} />)}</View>
          <View style={[styles.copy, screen < 700 && styles.copyShort]}><EntranceGroup key={page}>
            <Entrance><Text accessibilityRole="header" style={[styles.title, { fontSize: titleSize }]}>{pages[page].title}</Text></Entrance>
            <Entrance><Text style={styles.text}>{pages[page].text}</Text></Entrance>
          </EntranceGroup></View>
          <Pressable accessibilityRole="button" onPress={next} style={styles.button}><Text style={styles.buttonText}>{last ? 'Get started' : 'Next'}</Text></Pressable>
        </View>
      </View>
    </ScrollView>
  </View>;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: INK },
  grow: { flexGrow: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 44 },
  ring: { width: 36, height: 36, borderRadius: 18, borderWidth: 1.5, borderColor: '#3a3a40', alignItems: 'center', justifyContent: 'center' },
  mark: { width: 33, height: 33 },
  name: { fontFamily: introFont.title, fontSize: 18, lineHeight: 24, color: '#ffffff' },
  skip: { minWidth: 48, minHeight: 44, paddingHorizontal: space.md, alignItems: 'center', justifyContent: 'center' },
  skipText: { fontFamily: introFont.strong, fontSize: 15, lineHeight: 20, color: '#ffffff' },
  stage: { flexGrow: 1, minHeight: 240, marginVertical: space.md, overflow: 'hidden' },
  art: { position: 'absolute', height: ART_HEIGHT },
  sheet: { paddingTop: space.xl, borderTopLeftRadius: 32, borderTopRightRadius: 32, borderCurve: 'continuous', backgroundColor: '#ffffff' },
  body: { width: '100%', maxWidth: size.form, alignSelf: 'center' },
  dots: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, height: 6 },
  dot: { height: 6, borderRadius: 3 },
  copy: { marginTop: space.lg, marginBottom: 52 },
  copyShort: { marginBottom: space.xl },
  title: { fontFamily: introFont.title, lineHeight: 34, letterSpacing: -0.5, textAlign: 'center', color: INK },
  text: { fontFamily: introFont.body, fontSize: 15, lineHeight: 22, minHeight: 44, maxWidth: 336, alignSelf: 'center', marginTop: space.sm, textAlign: 'center', color: '#5f616a' },
  button: { minHeight: 56, paddingHorizontal: space.xl, paddingVertical: space.md, borderRadius: 20, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center', backgroundColor: INK },
  buttonText: { fontFamily: introFont.strong, fontSize: 16, lineHeight: 22, color: '#ffffff' },
});
