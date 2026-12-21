/** The live-status cards Home leads with: wide flat charcoal card (reference lesson card), organic blob
 *  intruding from the right, dark ink, one thing per card, swiped or tapped through. */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, PanResponder, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Ellipse, Line } from 'react-native-svg';
import { animate, RefreshRow, useReducedMotion } from '../../../motion';
import { Text } from '../../../text';
import { isDark, useTheme } from '../../../theme';
import { Pressable } from '../../../ui';
import { deckTones, type Layout } from '../../../verticals';
import { BusinessArt } from './art';
import { parcelStyles, type ParcelIcon } from './parcels';

export type DeckStop = { place?: string; caption?: string };
export type DeckCard = {
  id: string;
  title: string;
  icon: ParcelIcon;
  /** Read out instead of the title. */
  label?: string;
  /** Status pill at the top right (DeckPill / StatusPill); `status` is its text for screen readers. */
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

function DeckStops({ stops, plain, ink }: { stops: DeckStop[]; plain?: boolean; ink: string }) {
  return <View>
    {stops.map(({ place, caption }, index) => <View key={index} style={{ flexDirection: 'row', gap: 12 }}>
      {plain ? null : <View style={{ alignItems: 'center', width: 14, paddingTop: 4 }}>
        {index === 0
          ? <View style={[styles.dot, { backgroundColor: ink }]} />
          : <View style={[styles.dot, { borderWidth: 2, borderColor: ink }]}>
              <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: ink }} />
            </View>}
        {index < stops.length - 1 ? <DashedLine color={ink + '99'} /> : null}
      </View>}
      <View style={{ flex: 1, paddingBottom: index < stops.length - 1 ? plain ? 8 : 16 : 0 }}>
        {caption ? <Text style={{ color: ink + 'd9', fontSize: 13, lineHeight: 18, fontVariant: ['tabular-nums'] }}>{caption}</Text> : null}
        {place ? <Text numberOfLines={plain ? 2 : 1} style={{ color: ink, fontSize: 15, lineHeight: 20, fontWeight: '600', fontVariant: ['tabular-nums'] }}>{place}</Text> : null}
      </View>
    </View>)}
  </View>;
}

/** A quiet pill for a deck card: translucent white fill, black ink. */
export function DeckPill({ label, icon: Icon }: { label: string; icon?: ParcelIcon }) {
  return <View style={[parcelStyles.pill, { backgroundColor: 'rgba(255,255,255,0.85)' }]}>
    {Icon ? <Icon size={16} color='#111111' /> : null}
    <Text style={{ flexShrink: 1, color: '#111111', fontSize: 13, lineHeight: 18, fontWeight: '600', fontVariant: ['tabular-nums'] }}>{label}</Text>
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
  // Black would vanish on the dark page, so it lifts to charcoal there.
  const tones = deckTones[layout].map(tone => c.dark && tone === '#212121' ? '#363636' : tone);
  // The object sits plainly in the corner, smaller than the words; large text needs the room more.
  const size = Math.max(72, (width < 380 ? 96 : 120) / Math.max(1, fontScale));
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
  const tone = tones[index % tones.length];
  const ink = isDark(tone) ? '#ffffff' : '#111111';
  const surface = [styles.card, { backgroundColor: tone }];
  const content = <>
    {/* Organic blob intruding from the right edge, as on the reference lesson card. */}
    <Svg pointerEvents="none" accessible={false} style={{ position: 'absolute', right: -46, top: -30 }} width={190} height={190} viewBox="0 0 190 190">
      <Ellipse cx={140} cy={70} rx={86} ry={76} fill={ink} opacity={0.1} />
      <Circle cx={168} cy={150} r={34} fill="#ffffff" opacity={0.12} />
    </Svg>
    <View style={parcelStyles.row}>
      <View style={[parcelStyles.row, { flex: 1, minWidth: 0 }]}>
        <View style={[parcelStyles.disc, { backgroundColor: 'rgba(255,255,255,0.85)' }]}><card.icon size={22} color='#111111' /></View>
        <Text numberOfLines={2} style={{ flexShrink: 1, minWidth: 0, color: ink, fontSize: width < 350 ? 16 : 18, lineHeight: 24, fontWeight: '700' }}>{card.title}</Text>
      </View>
      {card.pill ? <View style={styles.status}>{card.pill}</View> : null}
    </View>
    <View style={{ position: 'absolute', right: 8, bottom: 8 }} pointerEvents="none"><BusinessArt layout={layout} width={size} /></View>
    <View style={{ flexGrow: 1, justifyContent: 'flex-end', marginRight: size - 16 }}>
      <DeckStops stops={card.stops} plain={card.plain} ink={ink} />
    </View>
  </>;
  return <View style={{ gap: 12 }}>
    <View style={{ paddingBottom: edges ? edges * 16 + 20 : 0 }}>
      {Array.from({ length: edges }, (_, n) => edges - n).map(edge => (
        <View key={edge} pointerEvents="none" style={[styles.edge, { left: 14 * edge, right: 14 * edge, borderColor: c.line,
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
        : cards.map((item, n) => <View key={item.id} style={{ height: 4, width: index === n ? 24 : 12, borderRadius: 2,
          backgroundColor: index === n ? '#ff6b3d' : c.dark ? c.tile : '#cfcfcf' }} />)}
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
  card: { borderRadius: 18, borderCurve: 'continuous', padding: 20, minHeight: 188, gap: 12, overflow: 'hidden' },
  status: { flexShrink: 1, maxWidth: '58%' },
  dot: { width: 13, height: 13, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
  indicator: { marginTop: -20, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 },
});
