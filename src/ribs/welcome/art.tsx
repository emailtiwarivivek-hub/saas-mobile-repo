/** The drawing on the get-started and sign-in screens: one counter ticket, presented plainly.
 *  The 3D business objects sit on the ticket like items on a receipt — no orbit, no pastel
 *  circles, no floating. The ticket carries the one signature move (the diagonal Blade cut,
 *  as on the deck focal card) and a perforated divider; everything else is flat and quiet. */
import { useMemo, useState } from 'react';
import { Animated, Image, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Art, type ArtName } from '../../art';
import { Text } from '../../text';
import { space, useTheme } from '../../theme';

// A web loop marked for the native driver stops after one round.
export const NATIVE = Platform.OS !== 'web';
/** Pale blue ambience behind the ticket in light mode; the page colour in dark mode. */
export const introBackdrop = (dark: boolean) => (dark ? '#161616' : '#e9f0fd');
const TICKET_HEIGHT = 316;

const places: { icon: ArtName; label: string }[] = [
  { icon: 'cup', label: 'Café' }, { icon: 'cutlery', label: 'Restaurant' },
  { icon: 'bell', label: 'Hotel' }, { icon: 'dumbbell', label: 'Gym' },
  { icon: 'books', label: 'School' }, { icon: 'medicine', label: 'Pharmacy' },
  { icon: 'parcel', label: 'Courier' },
];
const activity: { icon: ArtName; name: string; detail: string; status: string }[] = [
  { icon: 'cup', name: 'Café order #248', detail: 'Pickup counter', status: 'Ready 9:47' },
  { icon: 'dumbbell', name: 'HIIT class', detail: 'Coach Kabir', status: 'Booked · 7:00 AM' },
  { icon: 'parcel', name: 'Parcel BL48291', detail: 'Koramangala', status: 'Out for delivery' },
];

function Row({ icon, name, detail, status }: (typeof activity)[number]) {
  const c = useTheme();
  return <View style={[styles.row, { borderBottomColor: c.line }]}>
    <Art name={icon} size={40} />
    <View style={styles.rowText}>
      <Text numberOfLines={1} style={[styles.rowName, { color: c.ink }]}>{name}</Text>
      <Text numberOfLines={1} style={[styles.rowDetail, { color: c.muted }]}>{detail}</Text>
    </View>
    <Text numberOfLines={1} style={[styles.rowStatus, { color: c.dark ? c.ink : '#1d4ed8' }]}>{status}</Text>
  </View>;
}

/** What the ticket shows on each get-started page. Sign-in shows the first page, standing still. */
function TicketFace({ page }: { page: number }) {
  const c = useTheme();
  if (page === 0) return <View style={styles.grid}>
    {places.map(({ icon, label }) => <View key={label} style={styles.place}>
      <Art name={icon} size={52} /><Text style={[styles.placeLabel, { color: c.muted }]}>{label}</Text>
    </View>)}
  </View>;
  if (page === 1) return <View>{activity.map(row => <Row key={row.name} {...row} />)}</View>;
  return <View>
    <View style={styles.pass}>
      <View style={styles.code}>{[3, 1, 2, 1, 1, 3, 1, 2, 3, 1, 1, 2, 1, 3, 1, 2, 2, 1, 3, 1].map((w, n) =>
        <View key={n} style={{ width: w * 1.6, height: 54, backgroundColor: c.ink }} />)}</View>
      <Text style={[styles.passLabel, { color: c.muted }]}>Show at the desk</Text>
    </View>
    <Row icon="wallet" name="Wallet balance" detail="Café and restaurant" status="₹1,250" />
    <Row icon="bill" name="Term 2 fees" detail="School" status="Due 5 Jan" />
  </View>;
}

const kickers = ['Seven industries, one app', 'Live, from your phone', 'Your pass and bills'];

/**
 * The ticket, scaled to the room its parent leaves. `swipe` is how far the get-started pages
 * have moved, in screen points; without it the first face stands still. Faces cross-fade with
 * the swipe; nothing floats, and with reduced motion the pager itself does not animate.
 */
export function Artwork({ swipe }: { swipe?: Animated.Value }) {
  const c = useTheme();
  const { width } = useWindowDimensions();
  const [height, setHeight] = useState(0);
  const [rest] = useState(() => new Animated.Value(0));
  const scroll = swipe ?? rest;
  // Too small to read, as above an open keyboard: draw nothing.
  const fit = height < 150 ? 0 : Math.min((width - space.xl * 2) / 342, height / TICKET_HEIGHT, 1.15);
  const faces = useMemo(() => [0, 1, 2], []);
  return <View pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants" aria-hidden
    style={styles.stage} onLayout={event => setHeight(event.nativeEvent.layout.height)}>
    {fit ? <View style={[styles.ticket, {
      width: 342, height: TICKET_HEIGHT, backgroundColor: c.paper, borderColor: c.line,
      left: (width - 342) / 2, top: (height - TICKET_HEIGHT) / 2, transform: [{ scale: fit }],
    }]}>
      {/* The Blade cut: one diagonal corner, backdrop-coloured so it reads as a cut in both modes. */}
      <View style={[styles.cut, { backgroundColor: introBackdrop(c.dark) }]} />
      <View style={styles.head}>
        <Text style={[styles.kicker, { color: c.muted }]}>BLADE</Text>
        <View style={[styles.dot, { backgroundColor: c.dark ? c.ink : '#1d4ed8' }]} />
      </View>
      {faces.map(page => <Animated.View key={page} style={[styles.face, {
        opacity: swipe
          ? scroll.interpolate({ inputRange: [(page - 0.5) * width, page * width, (page + 0.5) * width], outputRange: [0, 1, 0], extrapolate: 'clamp' })
          : page === 0 ? 1 : 0,
      }]}>
        <Text style={[styles.faceTitle, { color: c.ink }]}>{kickers[page]}</Text>
        <View style={[styles.perforation, { borderTopColor: c.line }]} />
        <TicketFace page={page} />
      </Animated.View>)}
    </View> : null}
  </View>;
}

/** The mark and name on the get-started and sign-in screens. */
export function IntroBrand() {
  const c = useTheme();
  return <View style={styles.brand}>
    <View style={[styles.markBox, { backgroundColor: '#ffffff', borderColor: c.line }]}>
      <Image accessible={false} source={require('../../../assets/razorbill-black.png')} style={styles.mark} />
    </View>
    <Text style={[styles.name, { color: c.ink }]}>Blade</Text>
  </View>;
}

const styles = StyleSheet.create({
  stage: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 44 },
  markBox: { width: 36, height: 36, borderRadius: 8, borderCurve: 'continuous', borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  mark: { width: 30, height: 30 },
  name: { fontSize: 19, lineHeight: 24, fontWeight: '600', letterSpacing: -0.3 },
  ticket: { position: 'absolute', borderRadius: 14, borderCurve: 'continuous', borderWidth: 1, overflow: 'hidden', padding: space.lg },
  cut: { position: 'absolute', top: -21, right: -21, width: 42, height: 42, transform: [{ rotate: '45deg' }] },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  kicker: { fontSize: 12, lineHeight: 16, fontWeight: '600', letterSpacing: 1.6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  face: { position: 'absolute', top: 52, left: space.lg, right: space.lg, bottom: space.lg },
  faceTitle: { fontSize: 20, lineHeight: 26, fontWeight: '600', letterSpacing: -0.3 },
  perforation: { borderTopWidth: 1, borderStyle: 'dashed', marginVertical: space.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: space.md },
  place: { width: '25%', alignItems: 'center', gap: 2 },
  placeLabel: { fontSize: 11, lineHeight: 14, fontWeight: '500' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.sm, borderBottomWidth: 1 },
  rowText: { flex: 1, minWidth: 0, gap: 1 },
  rowName: { fontSize: 15, lineHeight: 20, fontWeight: '600' },
  rowDetail: { fontSize: 13, lineHeight: 17 },
  rowStatus: { fontSize: 13, lineHeight: 17, fontWeight: '600', fontVariant: ['tabular-nums'] },
  pass: { alignItems: 'center', gap: space.sm, paddingVertical: space.sm },
  code: { flexDirection: 'row', gap: 2 },
  passLabel: { fontSize: 12, lineHeight: 16, fontWeight: '500' },
});
