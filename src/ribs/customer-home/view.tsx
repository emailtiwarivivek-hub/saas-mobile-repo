import { createContext, isValidElement, useContext, useState, type ReactNode } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import { Text } from '../../text';
import { Card, Copy, DetailSheet, HeroFigure, ListPage, Pressable, StatCard, type Trend } from '../../ui';
import { OnBand, space, type, useTheme } from '../../theme';
import { Entrance, RefreshRow } from '../../motion';

export function Section({ title, rows, revisions }: { title: ReactNode; revisions?: readonly unknown[]; rows: ReactNode[] | undefined }) {
  const c = useTheme();
  if (!rows?.length) return null;
  return (
    <Entrance><View style={{ gap: space.sm }}>
      <View style={{ paddingHorizontal: 2 }}><Copy heading>{title}</Copy></View>
      <Card style={{ gap: 0, paddingVertical: space.xs }}>
        {rows.map((child, i) => (
          <Entrance key={isValidElement(child) ? child.key ?? i : i}><RefreshRow revision={revisions?.[i]}>
            <View style={{ paddingVertical: 10, gap: 4, borderTopWidth: i ? 1 : 0, borderTopColor: c.line }}>
              {child}
            </View>
          </RefreshRow></Entrance>
        ))}
      </Card>
    </View></Entrance>
  );
}

export type Figure = {
  label: string;
  value: ReactNode;
  a11yValue?: string;
  unit?: string;
  caption?: string;
  change?: string;
  trend?: Trend;
  detail?: ReactNode;
  open?: () => void;
};
const a11yOf = (item: Figure) => [item.label, item.a11yValue ?? (typeof item.value === 'string' || typeof item.value === 'number' ? item.value : ''),
  item.unit, item.change, item.caption].filter(part => part !== '' && part !== undefined).join(', ');

function FigureSheet({ figure, close }: { figure?: Figure; close: () => void }) {
  return figure ? <DetailSheet close={close}><ListPage>
    <Copy heading>{figure.label}</Copy>{figure.detail ?? (figure.caption ? <Copy muted>{figure.caption}</Copy> : null)}
  </ListPage></DetailSheet> : null;
}

/** Errors and pending work the router shows on Home, right under the hero. */
export const UnderHero = createContext<ReactNode>(null);

/** Top of Home: the business, one big number and up to three facts on the header colour, closed by the page's rounded edge.
 *  It runs to the screen edges, so it undoes ListPage's padding. */
export function Hero({ place, lead, note, items, corner }: {
  place: string; lead: Figure; note?: string; items: (Figure | false | undefined | null)[]; corner?: ReactNode;
}) {
  const c = useTheme();
  const [selected, select] = useState('');
  const facts = items.filter((item): item is Figure => !!item).slice(0, 3);
  const press = (item: Figure) => item.open ?? (item.detail ? () => select(item.label) : undefined);
  const block = (item: Figure, style: ViewStyle, children: ReactNode) => {
    const onPress = press(item);
    return onPress ? <Pressable key={item.label} accessibilityRole="button" accessibilityLabel={a11yOf(item)} onPress={onPress} containerStyle={style} style={styles.block}>{children}</Pressable>
      : <View key={item.label} accessible accessibilityLabel={a11yOf(item)} style={[style, styles.block]}>{children}</View>;
  };
  return <><View style={[styles.hero, { backgroundColor: c.header }]}>
    {/* Pulling the page down shows more header, not a gap. */}
    <View pointerEvents="none" style={[styles.above, { backgroundColor: c.header }]} />
    <View style={styles.placeRow}>
      <View style={styles.place}><Text numberOfLines={1} style={styles.placeText}>{place}</Text></View>
      {corner ? <View style={styles.corner}>{corner}</View> : null}
    </View>
    {block(lead, styles.lead, <>
      <Text style={[type.label, { color: c.headerMuted }]}>{lead.label}</Text>
      <OnBand.Provider value><HeroFigure value={lead.value} size={42} style={styles.leadValue} /></OnBand.Provider>
      {note ? <Text numberOfLines={2} style={[type.caption, { color: c.headerMuted, textAlign: 'center' }]}>{note}</Text> : null}
    </>)}
    {facts.length ? <View style={styles.strip}>
      {facts.map((item, index) => block(item, index ? styles.factNext : styles.fact, <>
        <Text numberOfLines={1} style={[type.caption, { color: c.headerMuted }]}>{item.label}</Text>
        <Text numberOfLines={1} adjustsFontSizeToFit style={[type.mono, styles.factValue]}>{item.value}</Text>
        {item.caption ? <Text numberOfLines={1} style={[type.caption, { color: c.headerMuted }]}>{item.caption}</Text> : null}
      </>))}
    </View> : null}
    <View pointerEvents="none" style={[styles.cap, { backgroundColor: c.page }]} />
  </View>{useContext(UnderHero)}
  <FigureSheet figure={[lead, ...facts].find(item => item.label === selected)} close={() => select('')} /></>;
}

export function Figures({ items }: { items: (Figure | false | undefined | null)[] }) {
  const [selected, select] = useState('');
  const figures = items.filter((item): item is Figure => !!item);
  if (!figures.length) return null;
  return <Entrance><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
    {figures.map(item => {
      const onPress = item.open ?? (item.detail ? () => select(item.label) : undefined);
      return <View key={item.label} style={figureColumn}>
        <StatCard label={item.label} value={item.value} unit={item.unit} caption={item.caption}
          change={item.change} trend={item.trend} onPress={onPress} accessibilityLabel={a11yOf(item)} />
      </View>;
    })}
    {figures.length % 2 === 1 ? <View style={figureColumn} /> : null}
  </View><FigureSheet figure={figures.find(item => item.label === selected)} close={() => select('')} /></Entrance>;
}

const figureColumn = { flexBasis: '45%', flexGrow: 1 } as const;
const fact = { flex: 1, minWidth: 0 } as const;

const styles = StyleSheet.create({
  hero: { marginHorizontal: -20, marginTop: -space.lg, marginBottom: -space.lg, paddingHorizontal: 20, paddingTop: space.xs, paddingBottom: 28 + space.lg, gap: space.md },
  above: { position: 'absolute', left: 0, right: 0, top: -600, height: 601 },
  placeRow: { minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 48 },
  place: { maxWidth: '100%', paddingHorizontal: space.md, paddingVertical: 6, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.16)' },
  placeText: { fontSize: 13, lineHeight: 18, fontWeight: '500', color: '#ffffff' },
  corner: { position: 'absolute', right: 0 },
  block: { alignItems: 'center', gap: 2 },
  lead: { alignSelf: 'stretch' },
  leadValue: { textAlign: 'center' },
  strip: { flexDirection: 'row', borderRadius: 18, borderCurve: 'continuous', paddingVertical: space.md, backgroundColor: 'rgba(0,0,40,0.14)' },
  fact,
  factNext: { ...fact, borderLeftWidth: 1, borderLeftColor: 'rgba(255,255,255,0.16)' },
  factValue: { fontSize: 19, lineHeight: 25, fontWeight: '600', color: '#ffffff', paddingHorizontal: space.xs },
  cap: { position: 'absolute', left: 0, right: 0, bottom: -1, height: 29, borderTopLeftRadius: 28, borderTopRightRadius: 28 },
});
