import { useQuery, useQueryClient } from '@tanstack/react-query';
import { X } from 'lucide-react-native';
import createQrCode from 'qrcode-generator';
import { useEffect, useId, useLayoutEffect, useMemo, useState } from 'react';
import { Animated, AppState, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { ApiError, message } from '../../lib/api';
import { Entrance, EntranceGroup, useCloseSheet, useTransition } from '../../motion';
import { Text } from '../../text';
import { space, type, useTheme } from '../../theme';
import { Action, Copy, DetailSheet, IconButton, Notice } from '../../ui';
import type { Portal } from '../customer-home/interactor';

function encodePass(payload?: string) {
  if (!payload) return null;
  try {
    const qr = createQrCode(0, 'M');
    // Byte mode takes the low byte of each character. Feed it the payload's UTF-8 bytes.
    qr.addData(encodeURIComponent(payload).replace(/%([\dA-F]{2})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16))));
    qr.make();
    const count = qr.getModuleCount();
    const modules = [];
    for (let row = 0; row < count; row++) {
      for (let col = 0; col < count; col++) {
        if (qr.isDark(row, col)) modules.push(`M${col + 4} ${row + 4}h1v1h-1z`);
      }
    }
    return { path: modules.join(''), size: count + 8 };
  } catch {
    return null;
  }
}

function PassCode({ code }: { code: string }) {
  const c = useTheme();
  return <Text accessibilityLabel={'ID code ' + code}
    style={[type.mono, { color: c.ink, fontSize: 26, fontWeight: '600', letterSpacing: 3, textAlign: 'center' }]}>{code}</Text>;
}

function PassContent({ rib, code, close }: { rib: Portal; code?: string | null; close: () => void }) {
  const c = useTheme();
  const client = useQueryClient();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const dismiss = useCloseSheet(close);
  const [now, setNow] = useState(() => performance.now());
  const [foreground, setForeground] = useState(() => ({ active: AppState.currentState === 'active', generation: 0 }));
  const sheetId = useId();
  const queryKey = useMemo(() => ['portal', rib.profile.tenant_id, rib.profile.person_id, 'pass', sheetId, foreground.generation],
    [rib, sheetId, foreground.generation]);
  const query = useQuery({
    queryKey,
    queryFn: async () => {
      // The request can spend part of the refresh window in transit. Use a monotonic clock.
      const startedAt = performance.now();
      const pass = await rib.pass();
      const refreshAt = startedAt + Math.max(1000, (pass.refresh_seconds || 1) * 1000);
      return { pass: performance.now() < refreshAt ? pass : null, startedAt, refreshAt };
    },
    enabled: false,
    retry: false,
    gcTime: 0,
  });
  const { data: response, isFetching, refetch } = query;
  const data = response?.pass;
  const error = foreground.active ? query.error : null;
  const qr = useMemo(() => encodePass(data?.payload), [data?.payload]);
  const retry = () => void refetch();

  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
      const active = state === 'active';
      setForeground(previous => active === previous.active ? previous
        : { active, generation: previous.generation + (active ? 1 : 0) });
    });
    return () => subscription.remove();
  }, []);

  useLayoutEffect(() => {
    if (!foreground.active) return;
    void refetch();
    return () => { void client.cancelQueries({ queryKey, exact: true }); };
  }, [client, foreground.active, queryKey, refetch]);

  useEffect(() => {
    if (!foreground.active || !response || error || isFetching) return;
    const tick = () => setNow(performance.now());
    tick();
    const bar = setInterval(tick, 250);
    const refresh = setTimeout(() => {
      tick();
      void refetch();
    }, Math.max(0, response.refreshAt - performance.now()));
    return () => {
      clearInterval(bar);
      clearTimeout(refresh);
    };
  }, [foreground.active, response, error, isFetching, refetch]);

  const unavailable = error instanceof ApiError && error.status === 503;
  const issue = error ? message(error)
    : foreground.active && data && !qr ? 'The QR code could not be shown.' : '';
  const showPass = foreground.active && !!data && !error && !isFetching && now < response.refreshAt;
  const countdown = response ? Math.max(0, Math.min(1, (response.refreshAt - now) / (response.refreshAt - response.startedAt))) : 0;
  const progress = useTransition(countdown, false);
  const qrSize = Math.max(0, Math.min(260, width - insets.left - insets.right - space.section * 2));
  const accent = c.dark ? rib.config.tint : rib.config.accent;

  return <View style={{ flex: 1, backgroundColor: c.page, paddingLeft: insets.left, paddingRight: insets.right }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.lg }}>
      <Text accessibilityRole="header" style={[c.heading, { flex: 1, color: c.ink }]}>My pass</Text>
      <IconButton label="Close my pass" onPress={dismiss}><X size={20} color={c.ink} /></IconButton>
    </View>
    <ScrollView contentContainerStyle={{ padding: space.lg, paddingBottom: insets.bottom + space.xl, gap: space.lg }}>
      <EntranceGroup><Entrance>
        {unavailable && !isFetching ? <View style={{ gap: space.md }}>
          <Notice text="Your pass isn't available yet. Show your ID code at the desk." />
          {code ? <PassCode code={code} /> : null}
        </View> : showPass && qr ? <View style={{ alignItems: 'center', gap: space.md }}>
          <View accessible accessibilityRole="image" accessibilityLabel="QR pass"
            style={{ borderRadius: c.cardRadius, backgroundColor: '#ffffff', overflow: 'hidden' }}>
            <Svg width={qrSize} height={qrSize} viewBox={`0 0 ${qr.size} ${qr.size}`}>
              <Path d={qr.path} fill="#16181d" />
            </Svg>
          </View>
          <View style={{ width: qrSize, height: 4, backgroundColor: c.line, borderRadius: 2, overflow: 'hidden' }}>
            <Animated.View style={{ height: 4, width: Animated.multiply(progress, qrSize), backgroundColor: accent }} />
          </View>
        </View> : issue && !isFetching ? <View style={{ gap: space.md }}>
          <Notice text={issue} />
          <Action label="Retry" onPress={retry} />
        </View> : <View style={{ minHeight: qrSize, justifyContent: 'center', alignItems: 'center' }}>
          <Text accessibilityLiveRegion="polite" style={[type.text, { color: c.muted }]}>Refreshing</Text>
        </View>}
      </Entrance></EntranceGroup>
      {showPass && data ? <View style={{ alignItems: 'center', gap: space.sm }}>
        <Copy heading>{data.name}</Copy>
        {data.plan_label ? <Copy muted>{data.plan_label}</Copy> : null}
        <PassCode code={data.pass_code} />
        {data.valid_sites?.length ? <Copy muted>{data.valid_sites.join(' · ')}</Copy> : null}
      </View> : null}
    </ScrollView>
  </View>;
}

export function CustomerPassSheet(props: { rib: Portal; code?: string | null; close: () => void }) {
  return <DetailSheet close={props.close}><PassContent {...props} /></DetailSheet>;
}
