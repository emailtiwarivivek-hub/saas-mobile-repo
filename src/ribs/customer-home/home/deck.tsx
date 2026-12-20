/** The coloured cards Home leads with: one thing per card, swiped or tapped through, with the business's object running off the corner. */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, PanResponder, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Line } from 'react-native-svg';
import { animate, RefreshRow, useReducedMotion } from '../../../motion';
import { Text } from '../../../text';
import { useTheme, white } from '../../../theme';
import { Pressable } from '../../../ui';
import { deckTones, parcelTones, type Layout } from '../../../verticals';
import { BusinessArt } from './art';
import { parcelStyles, type ParcelIcon } from './parcels';

const ink = parcelTones.ink;

export type DeckStop = { place?: string; caption?: string };
export type DeckCard = {
  id: string;
  title: string;
  icon: ParcelIcon;
  /** Read out instead of the title. */
  label?: string;
  /** Outlined pill at the top right (DeckPill); `status` is its text for screen readers. */
  pill?: ReactNode;
  status?: string;
  /** Two facts, a small caption over a value. A dotted line joins them, for things that run from one to the next, unless `plain`. */
  stops: DeckStop[];
  plain?: boolean;
  open?: () => void;
  /** Flashes the card when this changes on a refresh. */
  revision?: unknown;
};

export function DashedLine({ color }: { color: string }) {
  return <View style={{ flex: 1, width: 2, marginBottom: -4 }}>
    <Svg width={2} height="100%" style={StyleSheet.absoluteFill}><Line x1={1} y1={0} x2={1} y2="100%" stroke={color} strokeDasharray="3 3" /></Svg>
  </View>;
}

function DeckStops({ stops, plain }: { stops: DeckStop[]; plain?: boolean }) {
  return <View>
    {stops.map(({ place, caption }, index) => <View key={index} style={{ flexDirection: 'row', gap: 12 }}>
      {plain ? null : <View style={{ alignItems: 'center', width: 14, paddingTop: 4 }}>
        <View style={[styles.dot, { backgroundColor: index ? white : ink }]}>
          {index ? <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: ink }} /> : null}
        </View>
        {index < stops.length - 1 ? <DashedLine color={ink} /> : null}
      </View>}
      <View style={{ flex: 1, paddingBottom: index < stops.length - 1 ? plain ? 8 : 16 : 0 }}>
        {caption ? <Text style={{ color: ink, fontSize: 13, lineHeight: 18 }}>{caption}</Text> : null}
        {place ? <Text numberOfLines={plain ? 2 : 1} style={{ color: ink, fontSize: 15, lineHeight: 20, fontWeight: '500' }}>{place}</Text> : null}
      </View>
    </View>)}
  </View>;
}

/** An outlined pill for a deck card. */
export function DeckPill({ label, icon: Icon }: { label: string; icon?: ParcelIcon }) {
  return <View style={[parcelStyles.pill, { borderWidth: 1, borderColor: ink }]}>
    {Icon ? <Icon size={16} color={ink} /> : null}
    <Text style={{ flexShrink: 1, color: ink, fontSize: 13, lineHeight: 18, fontWeight: '500' }}>{label}</Text>
  </View>;
}

export function Deck({ cards, layout, noun }: { cards: DeckCard[]; layout: Layout; noun: string }) {
  const c = useTheme();
  const reduced = useReducedMotion();
  const { width, fontScale } = useWindowDimensions();
  const [chosen, choose] = useState(cards[0].id);
  const found = cards.findIndex(item => item.id === chosen);
  const index = Math.max(found, 0);
  const card = cards[index];
  if (found < 0) choose(card.id);
  const tones = deckTones[layout];
  // Large text needs the room more than the object does.
  const size = Math.max(96, (width < 380 ? 132 : 176) / Math.max(1, fontScale));
  const edges = Math.min(cards.length - 1, 2);
  const [offset] = useState(() => new Animated.Value(0));
  const [opacity] = useState(() => new Animated.Value(1));
  const [rise] = useState(() => new Animated.Value(0));
  const switching = useRef(false);
  const nextIndex = (index + 1) % cards.length;
  useEffect(() => {
    offset.setValue(0);
    opacity.setValue(1);
    rise.setValue(0);
    switching.current = false;
    return () => { offset.stopAnimation(); opacity.stopAnimation(); rise.stopAnimation(); };
  }, [offset, opacity, rise, reduced]);
  const next = (direction: number) => {
    if (!edges || switching.current) return;
    const id = cards[nextIndex].id;
    if (reduced !== false) {
      choose(id);
      return;
    }
    switching.current = true;
    animate(opacity, 0, 160);
    animate(offset, width * .35 * direction, 160, () => {
      choose(id);
      offset.setValue(0);
      rise.setValue(16);
      animate(opacity, 1, 160);
      animate(rise, 0, 160, () => { switching.current = false; });
    });
  };
  const label = [card.label ?? card.title, card.status, ...card.stops.flatMap(stop => [stop.caption, stop.place])].filter(Boolean).join(', ');
  const surface = [styles.card, { backgroundColor: tones[index % tones.length] }];
  const content = <>
    {/* The Blade cut: one diagonal corner on the focal card, everything else quiet. Page-coloured, so it reads as a cut in both modes. */}
    <View pointerEvents="none" accessible={false} style={{ position: 'absolute', top: -21, right: -21, width: 42, height: 42,
      backgroundColor: c.page, transform: [{ rotate: '45deg' }] }} />
    <View style={parcelStyles.row}>
      <View style={[parcelStyles.row, { flex: 1, minWidth: 0 }]}>
        <View style={[parcelStyles.disc, { backgroundColor: white }]}><card.icon size={22} color={ink} /></View>
        <Text numberOfLines={2} style={{ flexShrink: 1, minWidth: 0, color: ink, fontSize: width < 350 ? 15 : 17, lineHeight: 22, fontWeight: '600' }}>{card.title}</Text>
      </View>
      {card.pill ? <View style={styles.status}>{card.pill}</View> : null}
    </View>
    <View style={{ position: 'absolute', right: -22, bottom: -36 }} pointerEvents="none"><BusinessArt layout={layout} width={size} /></View>
    <View style={{ flexGrow: 1, justifyContent: 'flex-end', marginRight: size - 28 }}>
      <DeckStops stops={card.stops} plain={card.plain} />
    </View>
  </>;
  return <View style={{ gap: 12 }}>
    <View style={{ paddingBottom: edges ? edges * 16 + 20 : 0 }}>
      {Array.from({ length: edges }, (_, n) => edges - n).map(edge => (
        <View key={edge} pointerEvents="none" style={[styles.edge, { left: 14 * edge, right: 14 * edge,
          bottom: (edges - edge) * 16 + 20, backgroundColor: tones[((index + edge) % cards.length) % tones.length] }]} />
      ))}
      <DeckGesture enabled={edges > 0} onSwipe={next}>
        <Animated.View style={{ opacity, transform: [{ translateX: offset }, { translateY: rise }] }}>
          <RefreshRow revision={card.revision}>
            {card.open ? <Pressable accessibilityRole="button" accessibilityLabel={label}
              onPress={() => { if (!switching.current) card.open?.(); }} style={surface}>{content}</Pressable>
              : <View accessible accessibilityLabel={label} style={surface}>{content}</View>}
          </RefreshRow>
        </Animated.View>
      </DeckGesture>
      {/* The button reaches 20 px below the cards; Android ignores touches outside a parent, so the parent makes room for it. */}
      {edges > 0 ? <View style={{ position: 'absolute', bottom: 0, left: 14, right: 14 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Show next ${noun}, ${nextIndex + 1} of ${cards.length}`}
          style={{ height: Math.max(44, edges * 16 + 20) }} onPress={() => next(-1)} />
      </View> : null}
    </View>
    {edges > 0 ? <View accessible pointerEvents="none" accessibilityLabel={`${index + 1} of ${cards.length}`} style={styles.indicator}>
      {cards.length > 6 ? <Text style={{ color: c.muted, fontSize: 12 }}>{index + 1} of {cards.length}</Text>
        : cards.map((item, n) => <View key={item.id} style={{ height: 8, width: 8, borderRadius: 4,
          backgroundColor: index === n ? c.ink : c.subtle }} />)}
    </View> : null}
  </View>;
}

function DeckGesture({ enabled, onSwipe, children }: { enabled: boolean; onSwipe: (direction: number) => void; children: ReactNode }) {
  // One responder for the deck's lifetime: a refresh in the middle of a swipe must not lose it.
  const latest = useRef({ enabled, onSwipe });
  useEffect(() => { latest.current = { enabled, onSwipe }; });
  // eslint-disable-next-line react-hooks/refs -- read only inside the touch handlers, never while rendering
  const [pan] = useState(() => PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_, g) => latest.current.enabled && Math.abs(g.dx) >= 16 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
    // dx starts over on grant, so this measures travel beyond the capture threshold.
    onPanResponderRelease: (_, g) => { if (Math.abs(g.dx) >= 8) latest.current.onSwipe(g.dx < 0 ? -1 : 1); },
  }));
  return <View {...pan.panHandlers}>{children}</View>;
}

const styles = StyleSheet.create({
  edge: { position: 'absolute', height: 80, borderRadius: 18, borderCurve: 'continuous' },
  card: { borderRadius: 18, borderCurve: 'continuous', padding: 16, minHeight: 200, gap: 12, overflow: 'hidden' },
  status: { flexShrink: 1, maxWidth: '58%' },
  dot: { width: 13, height: 13, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
  indicator: { marginTop: -20, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 },
});
