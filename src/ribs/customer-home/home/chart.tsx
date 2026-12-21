/** Charts on Home and detail screens: soft bar charts, trend area charts, and donut progress rings. */
import { useContext, useId, useState, type ReactNode } from 'react';
import { Animated, Pressable as NativePressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg';
import { Text } from '../../../text';
import type { Home } from '../../../lib/portal';
import { Entrance, useTransition } from '../../../motion';
import { Card, changeTrend, HeroFigure, PeriodPill, Pressable, Segmented, TrendArrow } from '../../../ui';
import { BusinessStyle, hiddenFigure, space, type, useBalanceHidden, useTheme } from '../../../theme';
import type { Portal } from '../interactor';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const monthName = (ym: string) => MONTHS[Number(ym.slice(5, 7)) - 1];
const dayMonth = (d: string) => Number(d.slice(8, 10)) + ' ' + MONTHS[Number(d.slice(5, 7)) - 1];

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

/** Deep graph colours (black/navy) vanish on black dark cards; lift them to white/periwinkle there. */
const graphColor = (color: string, dark: boolean) =>
  dark && color === '#212121' ? '#ffffff' : dark && color === '#252b7a' ? '#858df5' : color;

const chartStyles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  heading: { flex: 1, gap: space.xs },
  change: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  barRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: space.sm,
    height: 118,
    marginTop: space.md,
  },
  barSlot: { flex: 1, minWidth: 0 },
  barCol: {
    flex: 1,
    height: '100%',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 6,
  },
  barTrack: {
    width: '100%',
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  barFill: {
    width: '100%',
    maxWidth: 36,
    borderRadius: 10,
    borderCurve: 'continuous',
    transformOrigin: 'bottom',
  },
  zeroTick: {
    width: '100%',
    maxWidth: 36,
    height: 2,
    borderRadius: 1,
  },
  axisRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  valueTag: {
    maxWidth: '45%',
    paddingHorizontal: space.sm,
    paddingVertical: space.xs,
    borderRadius: 12,
    borderCurve: 'continuous',
  },
});

function ChartTag({ label, value }: { label: string; value: ReactNode }) {
  const c = useTheme();
  return <View style={[chartStyles.valueTag, { backgroundColor: c.tile, ...c.edge }]}>
    <Text style={[type.caption, { color: c.muted }]}>{label}</Text>
    <Text style={[type.label, type.mono, { color: c.ink, fontWeight: '600' }]}>{value}</Text>
  </View>;
}

function ChartChange({ value, previous, lowerIsBetter, format }: {
  value: number; previous: number; lowerIsBetter: boolean; format: (value: number) => string;
}) {
  const c = useTheme();
  const delta = value - previous;
  const trend = changeTrend(delta, lowerIsBetter);
  if (!trend) return null;
  const percent = previous === 0 ? undefined : delta / Math.abs(previous);
  const label = percent === undefined ? format(Math.abs(delta)) : formatPercentChange(percent);
  return <View style={chartStyles.change}>
    <Text style={[type.caption, type.mono, { color: c.muted }]}>{percent === undefined ? (delta > 0 ? '+' : '−') + label : label}</Text>
    <TrendArrow trend={trend} />
  </View>;
}

const percentFormat = new Intl.NumberFormat(undefined, { style: 'percent', signDisplay: 'exceptZero', maximumFractionDigits: 1 });
/** With a true minus sign, like the amounts next to it. */
export const formatPercentChange = (fraction: number) => percentFormat.format(fraction).replace('-', '−');

type PeriodProps = { period?: string; periods?: readonly string[]; onPeriod?: (period: string) => void };

/** Multi-period switch: a full-width segmented control above the chart header. */
function ChartPeriodSwitch({ period, periods, onPeriod }: PeriodProps) {
  const current = period ?? periods?.[0];
  if (!current || !onPeriod || !periods || periods.length < 2) return null;
  return <View style={{ marginBottom: space.md }}>
    <Segmented label="Period" options={periods.map(label => ({ label, value: label }))} value={current} change={onPeriod} />
  </View>;
}

/** Single cycling period: a quiet pill sitting in the header row, beside the title. */
function ChartPeriodPill({ period, periods, onPeriod }: PeriodProps) {
  const current = period ?? periods?.[0];
  if (!current || !onPeriod || (periods && periods.length > 1)) return null;
  return <PeriodPill label={current} onPress={() => onPeriod(current)} accessibilityLabel={`Period: ${current}`} />;
}

/**
 * Composed chart header: title + period pill on one row, then figure/delta on the
 * left with the selected point's readout aligned right — nothing floats.
 */
function ChartHeader({ title, figure, change, caption, tag, ...periodProps }: PeriodProps & {
  title?: string;
  figure?: ReactNode;
  change?: ReactNode;
  caption?: string;
  tag: ReactNode;
}) {
  const c = useTheme();
  return <View style={{ gap: space.xs }}>
    <ChartPeriodSwitch {...periodProps} />
    {title || periodProps.onPeriod ? <View style={chartStyles.header}>
      {title ? <Text accessibilityRole="header" style={[c.heading, { flex: 1, fontSize: 18, color: c.ink }]}>{title}</Text> : <View style={{ flex: 1 }} />}
      <ChartPeriodPill {...periodProps} />
    </View> : null}
    <View style={chartStyles.header}>
      <View style={chartStyles.heading}>
        {figure}
        {change}
        {caption ? <Text style={[type.caption, { color: c.muted }]}>{caption}</Text> : null}
      </View>
      {tag}
    </View>
  </View>;
}

export type SoftBarItem = {
  key?: string;
  label: string;
  tagLabel?: string;
  value: number;
  hint?: string;
  figure?: ReactNode;
  caption?: string;
  accessibilityLabel?: string;
  threshold?: number;
};

export type SoftBarChartProps = {
  title: string;
  figure?: ReactNode;
  caption?: string;
  bars: SoftBarItem[];
  selectedIndex?: number;
  onSelect?: (index: number) => void;
  period?: string;
  periods?: readonly string[];
  onPeriod?: (period: string) => void;
  accent?: string;
  unit?: string;
  hidden?: boolean;
  scaleMax?: number;
  lowerIsBetter?: boolean;
  formatChange?: (value: number) => string;
};

/** Soft single-colour bar chart with rounded bars, zero-value line ticks, tap-to-read selection, and optional PeriodPill. */
export function SoftBarChart({
  title,
  figure,
  caption,
  bars,
  selectedIndex,
  onSelect,
  period,
  periods,
  onPeriod,
  accent,
  unit,
  hidden = false,
  scaleMax,
  lowerIsBetter,
  formatChange = String,
}: SoftBarChartProps) {
  const c = useTheme();
  const config = useContext(BusinessStyle);
  const [picked, setPicked] = useState(() => selectedIndex ?? Math.max(0, bars.length - 1));
  const [prevSelected, setPrevSelected] = useState(selectedIndex);
  if (selectedIndex !== prevSelected) {
    setPrevSelected(selectedIndex);
    if (selectedIndex !== undefined) setPicked(selectedIndex);
  }
  const isControlled = selectedIndex !== undefined && onSelect !== undefined;

  const rise = useTransition(1, true, 0);
  if (!bars.length) return null;

  const rawIndex = isControlled ? selectedIndex : picked;
  const activeIndex = Math.min(Math.max(0, rawIndex), bars.length - 1);
  const activeBar = bars[activeIndex];
  // Headroom above the tallest bar so one big day never fills the card edge to edge.
  const max = scaleMax ?? Math.max(1, ...bars.map((b) => Math.max(0, b.value))) * 1.18;
  const height = (value: number) => Math.max(0, Math.min(92, (value / max) * 92));
  const color = graphColor(accent ?? config?.graph ?? c.primary, c.dark);
  // Reference fills: charcoal bars, the selected/today bar coral. Where the business
  // graph colour is not coral it carries the bars and selection is full strength.
  const coralGraph = color === '#ff6b3d';
  const barColor = (selected: boolean) => coralGraph ? (selected ? '#ff6b3d' : c.primary) : color;
  const barOpacity = (selected: boolean) => coralGraph || selected ? 1 : c.dark ? 0.45 : 0.4;

  const shownFigure = activeBar.figure !== undefined ? activeBar.figure : figure;
  const shownCaption = activeBar.caption ?? activeBar.hint ?? caption;

  const tagLabel = activeBar.tagLabel ?? activeBar.label;
  const tagValue = hidden ? hiddenFigure : shownFigure ?? activeBar.value;

  return (
    <Entrance>
      <Card>
        <ChartHeader
          title={title}
          period={period} periods={periods} onPeriod={onPeriod}
          figure={shownFigure !== undefined ? <HeroFigure value={shownFigure} unit={unit} hidden={hidden} size={30} /> : undefined}
          change={!hidden && lowerIsBetter !== undefined && activeIndex > 0 ? <ChartChange value={activeBar.value}
            previous={bars[activeIndex - 1].value} lowerIsBetter={lowerIsBetter} format={formatChange} /> : undefined}
          caption={shownCaption && shownCaption !== tagLabel ? shownCaption : undefined}
          tag={<ChartTag label={tagLabel} value={typeof tagValue === 'string' || typeof tagValue === 'number' ? tagValue : hidden ? hiddenFigure : activeBar.value} />}
        />
        <View style={chartStyles.barRow}>
          {/* Gridlines + baseline behind the bars; labels sit 20px below the plot. */}
          <View pointerEvents="none" aria-hidden style={StyleSheet.absoluteFill}>
            {[0.25, 0.5, 0.75, 1].map(fraction => <View key={fraction}
              style={{ position: 'absolute', left: 0, right: 0, bottom: 20 + 92 * fraction, height: 1, backgroundColor: c.line }} />)}
            <View style={{ position: 'absolute', left: 0, right: 0, bottom: 20, height: 2, borderRadius: 1, backgroundColor: c.dark ? '#404040' : '#dcdcdc' }} />
          </View>
          {bars.map((b, i) => {
            const isSelected = i === activeIndex;
            const positive = b.value > 0;
            const targetHeight = positive ? Math.max(6, Math.round(height(b.value))) : 0;
            const a11y = hidden ? `${b.label}, ${hiddenFigure}` : b.accessibilityLabel ?? [
              b.label,
              b.hint ?? (typeof b.figure === 'string' || typeof b.figure === 'number' ? String(b.figure) : String(b.value)),
            ].filter(Boolean).join(', ');
            return (
              <Pressable
                key={b.key ?? `${b.label}-${i}`}
                accessibilityRole="button"
                accessibilityLabel={a11y}
                accessibilityState={{ selected: isSelected }}
                onPress={() => {
                  if (!isControlled) setPicked(i);
                  onSelect?.(i);
                }}
                containerStyle={chartStyles.barSlot}
                style={chartStyles.barCol}
              >
                <View style={chartStyles.barTrack}>
                  {positive ? (
                    <Animated.View
                      style={[
                        chartStyles.barFill,
                        {
                          height: targetHeight,
                          transform: [{ scaleY: rise }],
                          backgroundColor: barColor(isSelected),
                          opacity: barOpacity(isSelected),
                        },
                      ]}
                    />
                  ) : (
                    <View style={[chartStyles.zeroTick, { backgroundColor: isSelected ? barColor(true) : c.dark ? '#404040' : '#cfcfcf' }]} />
                  )}
                  {b.threshold !== undefined ? (
                    <View pointerEvents="none" aria-hidden style={[chartStyles.barFill, { position: 'absolute', bottom: Math.max(0, height(b.threshold) - 0.5) }]}>
                      <Svg width="100%" height={1}>
                        <Line x1={0} x2="100%" y1={0.5} y2={0.5} stroke={c.muted} strokeWidth={1} strokeDasharray="3 3" />
                      </Svg>
                    </View>
                  ) : null}
                </View>
                <Text
                  numberOfLines={1}
                  style={{
                    fontSize: 11,
                    lineHeight: 14,
                    textAlign: 'center',
                    color: isSelected ? c.ink : c.muted,
                    fontWeight: isSelected ? '700' : '500',
                  }}
                >
                  {b.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </Card>
    </Entrance>
  );
}

export type TrendPoint = {
  label: string;
  tagLabel?: string;
  value: number;
  display?: string;
  caption?: string;
  accessibilityLabel?: string;
};

export type TrendAreaChartProps = {
  title?: string;
  points: TrendPoint[];
  accent?: string;
  height?: number;
  formatValue?: (value: number, point: TrendPoint) => string;
  period?: string;
  periods?: readonly string[];
  onPeriod?: (period: string) => void;
  bare?: boolean;
  lowerIsBetter?: boolean;
  followSelection?: boolean;
};

function smoothPaths(coords: { x: number; y: number }[], baselineY: number) {
  if (!coords.length) return { line: '', area: '' };
  if (coords.length === 1) {
    const p = coords[0];
    return {
      line: `M ${p.x} ${p.y}`,
      area: `M ${p.x} ${p.y} L ${p.x} ${baselineY} Z`,
    };
  }
  let line = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
  for (let i = 1; i < coords.length; i++) {
    const prev = coords[i - 1];
    const curr = coords[i];
    const cx = ((prev.x + curr.x) / 2).toFixed(1);
    line += ` C ${cx} ${prev.y.toFixed(1)}, ${cx} ${curr.y.toFixed(1)}, ${curr.x.toFixed(1)} ${curr.y.toFixed(1)}`;
  }
  const first = coords[0];
  const last = coords[coords.length - 1];
  const area = `${line} L ${last.x.toFixed(1)} ${baselineY.toFixed(1)} L ${first.x.toFixed(1)} ${baselineY.toFixed(1)} Z`;
  return { line, area };
}

/** Smooth trend line with a soft gradient and a tag for the selected point. */
export function TrendAreaChart({
  title,
  points,
  accent,
  height = 148,
  formatValue,
  period,
  periods,
  onPeriod,
  bare = false,
  lowerIsBetter,
  followSelection = true,
}: TrendAreaChartProps) {
  const c = useTheme();
  const config = useContext(BusinessStyle);
  const [width, setWidth] = useState(0);
  const [selected, setSelected] = useState<number | null>(() => points.length ? points.length - 1 : null);
  const fade = useTransition(1, true, 0);
  const gradId = 'trend' + useId().replace(/[^a-zA-Z0-9]/g, '');

  if (!points.length) return null;

  const color = graphColor(accent ?? config?.graph ?? c.primary, c.dark);
  const padTop = 14;
  const padBottom = 10;
  const plotHeight = Math.max(48, height - padTop - padBottom);
  const baselineY = padTop + plotHeight;

  const values = points.map((p) => p.value);
  // Anchor at zero for non-negative series (spending, visits, %) so a lone spike
  // reads honestly against the baseline; pad the top so peaks never touch the card.
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const minVal = rawMin >= 0 ? 0 : rawMin - (rawMax - rawMin || 1) * 0.15;
  const maxVal = rawMax + (rawMax - minVal || 1) * 0.18;
  const span = maxVal - minVal;

  // Points sit at the centre of equal slots, exactly above their axis labels.
  const coords = width > 0
    ? points.map((p, i) => {
        const x = ((i + 0.5) / points.length) * width;
        const ratio = span === 0 ? 0 : (p.value - minVal) / span;
        const y = padTop + (1 - ratio) * plotHeight;
        return { x, y };
      })
    : [];

  const { line, area } = smoothPaths(coords, baselineY);
  const activeIdx = selected !== null && selected < points.length ? selected : null;
  const activeCoord = activeIdx !== null ? coords[activeIdx] : null;
  const formatPoint = (point: TrendPoint) => formatValue?.(point.value, point) ?? point.display ?? String(point.value);
  const headlineIndex = followSelection && activeIdx !== null ? activeIdx : points.length - 1;
  const headline = points[headlineIndex];
  const previous = points[headlineIndex - 1];
  const tag = points[activeIdx ?? points.length - 1];

  const chartBody = (
    <Animated.View style={{ opacity: fade }}>
      <ChartHeader
        title={title}
        period={period} periods={periods} onPeriod={onPeriod}
        figure={<HeroFigure value={formatPoint(headline)} size={30} />}
        change={previous && lowerIsBetter !== undefined ? <ChartChange value={headline.value} previous={previous.value}
          lowerIsBetter={lowerIsBetter} format={value => formatValue?.(value, headline) ?? String(value)} /> : undefined}
        caption={followSelection && headline.caption && headline.caption !== (headline.tagLabel ?? headline.label)
          ? headline.caption : undefined}
        tag={<ChartTag label={tag.tagLabel ?? tag.label} value={formatPoint(tag)} />}
      />
      <View
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        style={{ height, width: '100%' }}
      >
        {width > 0 ? (
          <>
            <Svg width={width} height={height}>
              <Defs>
                <LinearGradient id={gradId} x1="0" y1={padTop} x2="0" y2={baselineY} gradientUnits="userSpaceOnUse">
                  <Stop offset="0" stopColor={color} stopOpacity={c.dark ? 0.4 : 0.32} />
                  <Stop offset="1" stopColor={color} stopOpacity={0} />
                </LinearGradient>
              </Defs>
              {[0.25, 0.5, 0.75, 1].map(fraction => <Line key={fraction} x1={0} x2={width}
                y1={baselineY - plotHeight * fraction} y2={baselineY - plotHeight * fraction}
                stroke={c.line} strokeWidth={1} />)}
              <Line x1={0} x2={width} y1={baselineY} y2={baselineY}
                stroke={c.dark ? '#404040' : '#dcdcdc'} strokeWidth={2} strokeLinecap="round" />
              {points.length > 1 ? <Path d={area} fill={`url(#${gradId})`} /> : null}
              {activeCoord ? <Line x1={activeCoord.x} x2={activeCoord.x} y1={padTop} y2={baselineY}
                stroke={color} strokeWidth={1} strokeDasharray="3 4" opacity={0.45} /> : null}
              {points.length > 1 ? (
                <Path d={line} fill="none" stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
              ) : (
                <Circle cx={coords[0].x} cy={coords[0].y} r={4} fill={color} />
              )}
              {coords.map((coord, i) => i === activeIdx ? null : (
                <Circle key={i} cx={coord.x} cy={coord.y} r={3} fill={c.paper} stroke={color} strokeWidth={2} />
              ))}
              {activeCoord ? (
                <>
                  <Circle cx={activeCoord.x} cy={activeCoord.y} r={12} fill={color} opacity={0.2} />
                  <Circle cx={activeCoord.x} cy={activeCoord.y} r={4.5} fill={color} />
                </>
              ) : null}
            </Svg>
            <View style={[StyleSheet.absoluteFill, { flexDirection: 'row' }]}>
              {points.map((p, i) => {
                const formatted = formatPoint(p);
                const isSelected = activeIdx === i;
                return (
                  <NativePressable
                    key={`${p.label}-${i}`}
                    accessibilityRole="button"
                    accessibilityLabel={p.accessibilityLabel ?? `${p.tagLabel ?? p.label}, ${formatted}`}
                    accessibilityState={{ selected: isSelected }}
                    onPress={() => setSelected((cur) => (cur === i ? null : i))}
                    style={{ flex: 1, height: '100%' }}
                  />
                );
              })}
            </View>
          </>
        ) : null}
      </View>
      <View style={[chartStyles.axisRow, { justifyContent: 'flex-start' }]}>
        {points.map((p, i) => {
          const isSelected = activeIdx === i;
          return (
            <Text
              key={`lbl-${p.label}-${i}`}
              numberOfLines={1}
              style={{
                flex: 1,
                textAlign: 'center',
                fontSize: 11,
                lineHeight: 14,
                color: isSelected ? c.ink : c.muted,
                fontWeight: isSelected ? '700' : '500',
              }}
            >
              {p.label}
            </Text>
          );
        })}
      </View>
    </Animated.View>
  );

  if (bare) return chartBody;
  return (
    <Entrance>
      <Card>{chartBody}</Card>
    </Entrance>
  );
}

export type DonutRingProps = {
  progress: number;
  size?: number;
  strokeWidth?: number;
  accent?: string;
  trackColor?: string;
  children?: ReactNode;
  accessibilityLabel?: string;
};

/** Progress arc ring using react-native-svg, respecting reduced motion. */
export function DonutRing({
  progress,
  size: diameter = 72,
  strokeWidth = 7,
  accent,
  trackColor,
  children,
  accessibilityLabel,
}: DonutRingProps) {
  const c = useTheme();
  const config = useContext(BusinessStyle);
  const clamped = Math.min(1, Math.max(0, Number.isFinite(progress) ? progress : 0));
  const animated = useTransition(clamped, false, 0);
  const color = graphColor(accent ?? config?.graph ?? c.primary, c.dark);
  const r = (diameter - strokeWidth) / 2;
  const center = diameter / 2;
  const circumference = 2 * Math.PI * r;
  const pct = Math.round(clamped * 100);

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel ?? `${pct}%`}
      accessibilityValue={{ min: 0, max: 100, now: pct }}
      style={{ width: diameter, height: diameter, alignItems: 'center', justifyContent: 'center' }}
    >
      <Svg width={diameter} height={diameter}>
        <Circle cx={center} cy={center} r={r} stroke={trackColor ?? color} strokeOpacity={trackColor ? 1 : 0.18} strokeWidth={strokeWidth} fill="none" />
        {clamped > 0 ? (
          <AnimatedCircle
            cx={center}
            cy={center}
            r={r}
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            fill="none"
            strokeDasharray={circumference}
            strokeDashoffset={animated.interpolate({ inputRange: [0, 1], outputRange: [circumference, 0] })}
            rotation="-90"
            origin={`${center}, ${center}`}
          />
        ) : null}
      </Svg>
      {children ? (
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
          {children}
        </View>
      ) : null}
    </View>
  );
}

const compare = (now: number, before: number, show: (n: number) => string, prev: string) =>
  now === before ? 'Same as ' + prev : show(Math.abs(now - before)) + (now > before ? ' more than ' : ' less than ') + prev;

/** Spending per month for the last six months; hidden until at least two months have orders. */
export function SpendChart({ rib, months }: { rib: Portal; months: Home['spend_by_month'] }) {
  const hidden = useBalanceHidden();
  if (hidden || !months || months.filter((m) => m.amount > 0).length < 2) return null;
  const points: TrendPoint[] = months.map((m, n) => {
    const caption = (n === months.length - 1 ? 'This month' : monthName(m.month)) +
      (n > 0 ? ' · ' + compare(m.amount, months[n - 1].amount, rib.money, monthName(months[n - 1].month)) : '');
    const headline = rib.money(m.amount);
    return {
      label: monthName(m.month),
      value: m.amount,
      caption,
      accessibilityLabel: caption + ', ' + headline,
    };
  });
  return (
    <TrendAreaChart
      title="Your spending"
      points={points}
      lowerIsBetter
      followSelection
      formatValue={rib.money}
    />
  );
}

/** Visits per week for the last eight weeks; hidden until at least two weeks have visits. */
export function VisitsChart({ rib, weeks }: { rib: Portal; weeks: Home['visits_by_week'] }) {
  if (!weeks || weeks.filter((w) => w.visits > 0).length < 2) return null;
  const visits = (n: number) => n + (n === 1 ? ' visit' : ' visits');
  const points: TrendPoint[] = weeks.map((w, n) => {
    const caption = (n === weeks.length - 1 ? 'This week' : 'Week of ' + dayMonth(w.week)) +
      (n > 0 ? ' · ' + compare(w.visits, weeks[n - 1].visits, visits, 'the week before') : '');
    const headline = visits(w.visits);
    return {
      label: n === weeks.length - 1 ? 'Now' : dayMonth(w.week),
      tagLabel: dayMonth(w.week),
      value: w.visits,
      caption,
      accessibilityLabel: caption + ', ' + headline,
    };
  });
  return (
    <TrendAreaChart
      title="Your visits"
      points={points}
      lowerIsBetter={false}
      followSelection
      formatValue={visits}
    />
  );
}
