/** Charts on Home and detail screens: soft bar charts, trend area charts, and donut progress rings. */
import { useContext, useId, useState, type ReactNode } from 'react';
import { Animated, Pressable as NativePressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg';
import { Text } from '../../../text';
import type { Home } from '../../../lib/portal';
import { Entrance, useTransition } from '../../../motion';
import { Card, HeroFigure, PeriodPill, Pressable } from '../../../ui';
import { BusinessStyle, space, type, useTheme } from '../../../theme';
import type { Portal } from '../interactor';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const monthName = (ym: string) => MONTHS[Number(ym.slice(5, 7)) - 1];
const dayMonth = (d: string) => Number(d.slice(8, 10)) + ' ' + MONTHS[Number(d.slice(5, 7)) - 1];

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const chartStyles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  barRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: space.sm,
    height: 118,
    marginTop: space.md,
  },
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
  valuePill: {
    position: 'absolute',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export type SoftBarItem = {
  key?: string;
  label: string;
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

  const rise = useTransition(1, false, 0);
  if (!bars.length) return null;

  const rawIndex = isControlled ? selectedIndex : picked;
  const activeIndex = Math.min(Math.max(0, rawIndex), bars.length - 1);
  const activeBar = bars[activeIndex];
  const max = scaleMax ?? Math.max(1, ...bars.map((b) => Math.max(0, b.value)));
  const height = (value: number) => Math.max(0, Math.min(92, (value / max) * 92));
  const color = accent ?? (config ? (c.dark ? config.tint : config.accent) : c.primary);
  const inactiveOpacity = c.dark ? 0.28 : 0.2;

  const shownFigure = activeBar.figure !== undefined ? activeBar.figure : figure;
  const shownCaption = activeBar.caption ?? activeBar.hint ?? caption;

  const currentPeriod = period ?? periods?.[0];
  const handlePeriod = onPeriod && currentPeriod
    ? () => {
        if (periods && periods.length > 1) {
          const idx = Math.max(0, periods.indexOf(currentPeriod));
          onPeriod(periods[(idx + 1) % periods.length]);
        } else {
          onPeriod(currentPeriod);
        }
      }
    : undefined;

  return (
    <Entrance>
      <Card>
        <View style={chartStyles.header}>
          <Text style={[type.label, { color: c.muted, flex: 1 }]}>{title}</Text>
          {handlePeriod && currentPeriod ? (
            <PeriodPill
              label={currentPeriod}
              onPress={handlePeriod}
              accessibilityLabel={`Period: ${currentPeriod}`}
            />
          ) : null}
        </View>
        {shownFigure !== undefined ? (
          <HeroFigure value={shownFigure} unit={unit} hidden={hidden} size={28} />
        ) : null}
        {shownCaption ? (
          <Text style={[type.label, { color: c.muted, fontWeight: '400' }]}>{shownCaption}</Text>
        ) : null}
        <View style={chartStyles.barRow}>
          {bars.map((b, i) => {
            const isSelected = i === activeIndex;
            const positive = b.value > 0;
            const targetHeight = scaleMax === undefined ? Math.max(12, Math.round(height(b.value))) : height(b.value);
            const a11y = b.accessibilityLabel ?? [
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
                style={chartStyles.barCol}
              >
                <View style={chartStyles.barTrack}>
                  {positive ? (
                    <Animated.View
                      style={[
                        chartStyles.barFill,
                        {
                          height: rise.interpolate({ inputRange: [0, 1], outputRange: [scaleMax === undefined ? 2 : 0, targetHeight] }),
                          backgroundColor: color,
                          opacity: isSelected ? 1 : inactiveOpacity,
                        },
                      ]}
                    />
                  ) : (
                    <View style={[chartStyles.zeroTick, { backgroundColor: isSelected ? color : c.line },
                      scaleMax === undefined ? undefined : { height: StyleSheet.hairlineWidth }]} />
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
                    color: isSelected ? c.ink : c.subtle,
                    fontWeight: isSelected ? '600' : '500',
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
  value: number;
  display?: string;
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

/** Smooth trend line with soft vertical gradient fill; tap a point to inspect its value in a dark pill. */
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
}: TrendAreaChartProps) {
  const c = useTheme();
  const config = useContext(BusinessStyle);
  const [width, setWidth] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const fade = useTransition(1, true, 0);
  const gradId = 'trend' + useId().replace(/[^a-zA-Z0-9]/g, '');

  if (!points.length) return null;

  const color = accent ?? (config ? (c.dark ? config.tint : config.accent) : c.primary);
  const padX = 10;
  const padTop = 34;
  const padBottom = 10;
  const plotHeight = Math.max(48, height - padTop - padBottom);
  const baselineY = padTop + plotHeight;

  const values = points.map((p) => p.value);
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const span = maxVal - minVal;

  const coords = width > 0
    ? points.map((p, i) => {
        const x = points.length === 1
          ? width / 2
          : padX + (i / (points.length - 1)) * (width - padX * 2);
        const ratio = span === 0 ? 0.5 : (p.value - minVal) / span;
        const y = padTop + (1 - ratio) * plotHeight;
        return { x, y };
      })
    : [];

  const { line, area } = smoothPaths(coords, baselineY);
  const activeIdx = selected !== null && selected < points.length ? selected : null;
  const activePt = activeIdx !== null ? points[activeIdx] : null;
  const activeCoord = activeIdx !== null ? coords[activeIdx] : null;
  const activeText = activePt ? (formatValue ? formatValue(activePt.value, activePt) : activePt.display ?? String(activePt.value)) : '';

  const currentPeriod = period ?? periods?.[0];
  const handlePeriod = onPeriod && currentPeriod
    ? () => {
        if (periods && periods.length > 1) {
          const idx = Math.max(0, periods.indexOf(currentPeriod));
          onPeriod(periods[(idx + 1) % periods.length]);
        } else {
          onPeriod(currentPeriod);
        }
      }
    : undefined;

  const pillWidth = Math.max(64, activeText.length * 8 + 20);
  const pillLeft = activeCoord ? Math.min(Math.max(0, activeCoord.x - pillWidth / 2), Math.max(0, width - pillWidth)) : 0;
  const pillTop = activeCoord ? Math.max(0, activeCoord.y - 34) : 0;

  const labelStep = points.length > 6 ? Math.ceil(points.length / 5) : 1;

  const chartBody = (
    <Animated.View style={{ opacity: fade }}>
      {title || (handlePeriod && currentPeriod) ? (
        <View style={[chartStyles.header, { marginBottom: space.xs }]}>
          {title ? <Text style={[type.label, { color: c.muted, flex: 1 }]}>{title}</Text> : <View style={{ flex: 1 }} />}
          {handlePeriod && currentPeriod ? (
            <PeriodPill
              label={currentPeriod}
              onPress={handlePeriod}
              accessibilityLabel={`Period: ${currentPeriod}`}
            />
          ) : null}
        </View>
      ) : null}
      <View
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        style={{ height, width: '100%' }}
      >
        {width > 0 ? (
          <>
            <Svg width={width} height={height}>
              <Defs>
                <LinearGradient id={gradId} x1="0" y1={padTop} x2="0" y2={baselineY} gradientUnits="userSpaceOnUse">
                  <Stop offset="0" stopColor={color} stopOpacity={c.dark ? 0.34 : 0.24} />
                  <Stop offset="1" stopColor={color} stopOpacity={0} />
                </LinearGradient>
              </Defs>
              {points.length > 1 ? <Path d={area} fill={`url(#${gradId})`} /> : null}
              {points.length > 1 ? (
                <Path d={line} fill="none" stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
              ) : (
                <Circle cx={coords[0].x} cy={coords[0].y} r={4} fill={color} />
              )}
              {activeCoord ? (
                <>
                  <Line
                    x1={activeCoord.x}
                    y1={activeCoord.y}
                    x2={activeCoord.x}
                    y2={baselineY}
                    stroke={c.line}
                    strokeWidth={1.5}
                    strokeDasharray="3 3"
                  />
                  <Circle cx={activeCoord.x} cy={activeCoord.y} r={5} fill={c.paper} stroke={color} strokeWidth={2.5} />
                </>
              ) : null}
            </Svg>
            <View style={[StyleSheet.absoluteFill, { flexDirection: 'row' }]}>
              {points.map((p, i) => {
                const formatted = formatValue ? formatValue(p.value, p) : p.display ?? String(p.value);
                const isSelected = activeIdx === i;
                return (
                  <NativePressable
                    key={`${p.label}-${i}`}
                    accessibilityRole="button"
                    accessibilityLabel={`${p.label}, ${formatted}`}
                    accessibilityState={{ selected: isSelected }}
                    onPress={() => setSelected((cur) => (cur === i ? null : i))}
                    style={{ flex: 1, height: '100%' }}
                  />
                );
              })}
            </View>
            {activePt && activeCoord ? (
              <View
                pointerEvents="none"
                style={[
                  chartStyles.valuePill,
                  {
                    left: pillLeft,
                    top: pillTop,
                    minWidth: pillWidth,
                    backgroundColor: c.cta,
                  },
                ]}
              >
                <Text numberOfLines={1} style={[type.mono, { fontSize: 12, lineHeight: 16, fontWeight: '600', color: c.ctaInk }]}>
                  {activeText}
                </Text>
              </View>
            ) : null}
          </>
        ) : null}
      </View>
      <View style={chartStyles.axisRow}>
        {points.map((p, i) => {
          const show = i === 0 || i === points.length - 1 || i % labelStep === 0;
          const isSelected = activeIdx === i;
          return (
            <Text
              key={`lbl-${p.label}-${i}`}
              numberOfLines={1}
              style={{
                fontSize: 11,
                lineHeight: 14,
                color: isSelected ? c.ink : c.subtle,
                fontWeight: isSelected ? '600' : '500',
                opacity: show || isSelected ? 1 : 0,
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
  const color = accent ?? (config ? (c.dark ? config.tint : config.accent) : c.primary);
  const track = trackColor ?? (c.dark ? c.tile : c.line);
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
        <Circle cx={center} cy={center} r={r} stroke={track} strokeWidth={strokeWidth} fill="none" />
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
  const c = useTheme();
  if (!months || months.filter((m) => m.amount > 0).length < 2) return null;
  const bars: SoftBarItem[] = months.map((m, n) => {
    const caption = (n === months.length - 1 ? 'This month' : monthName(m.month)) +
      (n > 0 ? ' · ' + compare(m.amount, months[n - 1].amount, rib.money, monthName(months[n - 1].month)) : '');
    const headline = rib.money(m.amount);
    return {
      key: m.month,
      label: monthName(m.month),
      value: m.amount,
      figure: headline,
      caption,
      hint: caption,
      accessibilityLabel: caption + ', ' + headline,
    };
  });
  return (
    <SoftBarChart
      title="Your spending"
      bars={bars}
      accent={c.dark ? rib.config.tint : rib.config.accent}
    />
  );
}

/** Visits per week for the last eight weeks; hidden until at least two weeks have visits. */
export function VisitsChart({ rib, weeks }: { rib: Portal; weeks: Home['visits_by_week'] }) {
  const c = useTheme();
  if (!weeks || weeks.filter((w) => w.visits > 0).length < 2) return null;
  const visits = (n: number) => n + (n === 1 ? ' visit' : ' visits');
  const bars: SoftBarItem[] = weeks.map((w, n) => {
    const caption = (n === weeks.length - 1 ? 'This week' : 'Week of ' + dayMonth(w.week)) +
      (n > 0 ? ' · ' + compare(w.visits, weeks[n - 1].visits, visits, 'the week before') : '');
    const headline = visits(w.visits);
    return {
      key: w.week,
      label: n === weeks.length - 1 ? 'Now' : dayMonth(w.week),
      value: w.visits,
      figure: headline,
      caption,
      hint: caption,
      accessibilityLabel: caption + ', ' + headline,
    };
  });
  return (
    <SoftBarChart
      title="Your visits"
      bars={bars}
      accent={c.dark ? rib.config.tint : rib.config.accent}
    />
  );
}
