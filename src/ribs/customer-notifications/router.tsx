import { memo, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarDays, Check, ClipboardList, MessageSquare, Package, Pill, ReceiptText, X } from 'lucide-react-native';
import { message } from '../../lib/api';
import type { Home } from '../../lib/portal';
import { Entrance, EntranceGroup, Refreshing, RefreshRow, useCloseSheet } from '../../motion';
import { Text, TextInput } from '../../text';
import { radius, space, type, useTheme } from '../../theme';
import { Action, Card, Copy, DateGroupCard, DetailSheet, EmptyState, FilterChip, IconButton, InfoRow, Notice, Segmented, Skeleton } from '../../ui';
import { groupByDay } from '../customer-home/home/shared';
import { ordersOf, shipmentLabel, type Portal } from '../customer-home/interactor';

const labels = {
  order_issue: 'Order issue',
  housekeeping: 'Housekeeping',
  student_leave: 'Student leave',
  freeze_membership: 'Freeze membership',
  general: 'General',
} as const;
type Category = keyof typeof labels;
type RequestInput = {
  category: Category;
  subject: string;
  body: string;
  ref_number?: string | null;
  date_from?: string | null;
  date_to?: string | null;
};
type HelpRequest = RequestInput & {
  id: string;
  number: number;
  status: 'open' | 'resolved';
  created_at: string;
  reply: string | null;
  replied_at: string | null;
};
type Requests = { categories: Category[]; requests: HelpRequest[] };
export type NotificationsTab = 'updates' | 'requests';
const tabs = [
  { value: 'updates', label: 'Updates' },
  { value: 'requests', label: 'Requests' },
] satisfies { value: NotificationsTab; label: string }[];
const requestsKey = (rib: Portal) => ['portal', rib.profile.tenant_id, rib.profile.person_id, 'requests'];
const listRequests = (rib: Portal) => rib.deps.api.request<Requests>(rib.base + '/requests');
const sendRequest = (rib: Portal, input: RequestInput) =>
  rib.deps.api.request<HelpRequest>(rib.base + '/requests', 'POST', input);

type Update = { id: string; at: number; title: string; detail?: string; icon: typeof ReceiptText };
type Seen = { update: number; reminderDay: string };
const emptyUpdates: Update[] = [];
const byTime = (a: Update, b: Update) => b.at - a.at;

function reminders(rib: Portal, home: Home | undefined, day: string, time: string) {
  if (!home) return [];
  const result = [];
  const nextClass = home.class_bookings?.find(c => c.on_date + c.starts_at.slice(0, 5) >= day + time);
  if (nextClass) result.push({
    id: 'class', title: 'Upcoming class', icon: CalendarDays,
    detail: nextClass.name + ' · ' + rib.date(nextClass.on_date) + ' · ' + nextClass.starts_at.slice(0, 5),
  });
  const nextLesson = home.timetable_today?.find(lesson => lesson.starts_at.slice(0, 5) >= time);
  if (nextLesson) result.push({
    id: 'lesson', title: 'Upcoming lesson', icon: CalendarDays,
    detail: nextLesson.subject + ' · ' + nextLesson.starts_at.slice(0, 5),
  });
  const tomorrow = new Date(Date.parse(day) + 86400000).toISOString().slice(0, 10);
  for (const date of [day, tomorrow]) {
    const dose = home.prescriptions?.flatMap(rx => {
      if (rx.starts_on > date || (rx.ends_on && rx.ends_on < date)) return [];
      return rx.times.filter(t => date !== day || t.slice(0, 5) >= time).map(t => ({ name: rx.medicine, time: t.slice(0, 5) }));
    }).sort((a, b) => a.time.localeCompare(b.time))[0];
    if (!dose) continue;
    result.push({ id: 'dose', title: 'Upcoming dose', icon: Pill, detail: dose.name + ' · ' + rib.date(date) + ' · ' + dose.time });
    break;
  }
  const due = [
    ...[...(home.dues ?? []), ...(home.fees_due ?? [])].filter(item => item.amount > 0),
    ...(home.bills ?? []).filter(bill => bill.due > 0),
  ].sort((a, b) => a.due_on.localeCompare(b.due_on));
  if (due.length > 0) {
    const first = due[0]!;
    const more = due.length > 1 ? ' · ' + (due.length - 1) + ' more' : '';
    result.push({ id: 'due', title: 'Payment reminder', icon: ReceiptText,
      detail: first.title + ' · Due ' + rib.date(first.due_on) + more + '. Pay at the front desk.' });
  }
  return result;
}

export function useCustomerNotifications(rib: Portal, home: Home | undefined, homeUpdatedAt: number, active: boolean, tab: NotificationsTab | null) {
  const requests = useQuery({
    queryKey: requestsKey(rib),
    queryFn: () => listRequests(rib),
    enabled: active,
    refetchInterval: active ? 30000 : false,
    retry: false,
  });
  const [orders, setOrders] = useState<{ home?: Home; updates: (Update & { status: string })[] }>({ updates: [] });
  // Home exposes the order status and creation time. Timestamp transitions as the app observes them.
  if (home && home !== orders.home) {
    const previous = new Map(orders.updates.map(row => [row.id, row]));
    setOrders({ home, updates: ordersOf(home).map(order => {
      const id = 'order-' + order.number;
      const old = previous.get(id);
      if (old?.status === order.status) return old;
      return { id, at: old ? homeUpdatedAt : Date.parse(order.created_at), status: order.status,
        title: 'Order #' + order.number + ' · ' + shipmentLabel(order.status), icon: ReceiptText };
    }) });
  }
  const updates = useMemo<Update[]>(() => {
    const parcels = home?.shipments?.flatMap(parcel => {
      const events = parcel.events?.length ? parcel.events : parcel.latest_event ? [parcel.latest_event] : [];
      return events.map((event, index) => ({
        id: `parcel-${parcel.track_token}-${event.at}-${event.status}-${index}`,
        at: Date.parse(event.at),
        title: 'Parcel #' + parcel.number + ' · ' + shipmentLabel(event.status),
        icon: Package,
      }));
    }) ?? emptyUpdates;
    const replies = requests.data?.requests.flatMap(request => request.reply && request.replied_at ? [{
      id: 'reply-' + request.id, at: Date.parse(request.replied_at), title: 'Reply to request #' + request.number,
      detail: request.subject + ' · ' + request.reply, icon: MessageSquare,
    }] : []) ?? emptyUpdates;
    return [...orders.updates, ...parcels, ...replies].filter(row => Number.isFinite(row.at)).sort(byTime);
  }, [home?.shipments, orders.updates, requests.data]);
  const { day, time } = rib.clock();
  const upcoming = useMemo(() => reminders(rib, home, day, time), [rib, home, day, time]);
  const latest = updates[0]?.at ?? 0;
  const storageKey = 'blade.notifications.' + rib.profile.tenant_id + '.' + rib.profile.person_id;
  const [seen, setSeen] = useState<Seen | null>(null);
  const pendingSave = useRef<Promise<Seen> | null>(null);
  useEffect(() => {
    let active = true;
    const restore = async () => {
      try {
        const stored = Platform.OS === 'web' ? localStorage.getItem(storageKey) : await SecureStore.getItemAsync(storageKey);
        const [update, reminderDay] = (stored ?? '').split('|');
        if (active) setSeen({ update: Number(update) || 0, reminderDay: reminderDay ?? '' });
      } catch {
        if (active) setSeen({ update: 0, reminderDay: '' });
      }
    };
    void restore();
    return () => { active = false; };
  }, [storageKey]);
  const unread = seen !== null && (latest > seen.update || (upcoming.length > 0 && seen.reminderDay < day));
  useEffect(() => {
    if (tab !== 'updates' || !unread || !seen) return;
    const save = async (previous: Seen) => {
      const next = {
        update: Math.max(previous.update, latest),
        reminderDay: upcoming.length > 0 && day > previous.reminderDay ? day : previous.reminderDay,
      };
      if (next.update === previous.update && next.reminderDay === previous.reminderDay) return previous;
      const value = `${next.update}|${next.reminderDay}`;
      try {
        if (Platform.OS === 'web') localStorage.setItem(storageKey, value);
        else await SecureStore.setItemAsync(storageKey, value);
      } catch { /* The badge still clears for this session. */ }
      setSeen(next);
      return next;
    };
    pendingSave.current = (pendingSave.current ?? Promise.resolve(seen)).then(save);
  }, [day, latest, seen, storageKey, tab, unread, upcoming.length]);
  return { unread: unread && tab !== 'updates', updates, upcoming, requests };
}

const keyOf = (row: { id: string }) => row.id;
const dayKey = (row: { day: string }) => row.day;
const updateTime = (row: Update) => row.at;
const calendarDate = /^\d{4}-\d{2}-\d{2}$/;
function validDate(value: string) {
  const at = Date.parse(value);
  return calendarDate.test(value) && Number.isFinite(at) && !value.startsWith('0000') &&
    new Date(at).toISOString().slice(0, 10) === value;
}

function RequestForm({ categories, submit, sending, error, cancel }: {
  categories: Category[]; submit: (input: RequestInput) => void; sending: boolean; error: string; cancel: () => void;
}) {
  const c = useTheme();
  const [category, setCategory] = useState<Category>(categories[0] ?? 'general');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [reference, setReference] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [validation, setValidation] = useState('');
  const [focused, setFocused] = useState('');
  const needsDates = category === 'student_leave' || category === 'freeze_membership';
  const send = () => {
    if (!subject.trim() || !body.trim()) return setValidation('Enter a subject and details.');
    const date_from = from.trim();
    const date_to = to.trim();
    if (needsDates) {
      if (!validDate(date_from) || !validDate(date_to)) return setValidation('Enter both dates in YYYY-MM-DD format.');
      if (date_to < date_from) return setValidation('End date must be on or after the start date.');
      if (Date.parse(date_to) - Date.parse(date_from) > 365 * 86400000) return setValidation('Choose a date range of 365 days or fewer.');
    }
    setValidation('');
    submit({ category, subject: subject.trim(), body: body.trim(),
      ...(category === 'order_issue' && reference.trim() ? { ref_number: reference.trim() } : {}),
      ...(needsDates ? { date_from, date_to } : {}) });
  };
  const field = (label: string, value: string, change: (value: string) => void, maxLength: number, options?: { multiline?: boolean; placeholder?: string }) =>
    <View style={styles.field}>
      <Text style={[type.label, { color: c.ink }]}>{label}</Text>
      <TextInput accessibilityLabel={label} editable={!sending} value={value} onChangeText={change} maxLength={maxLength}
        placeholderTextColor={c.muted} onFocus={() => setFocused(label)} onBlur={() => setFocused('')} {...options}
        style={[type.text, styles.input, { color: c.ink, backgroundColor: c.tile, borderColor: focused === label ? c.focus : c.line }, options?.multiline ? styles.details : undefined]} />
    </View>;
  return <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets={false} contentContainerStyle={styles.list}>
    <Copy heading>New request</Copy>
    <Copy muted>Your request goes to the front desk.</Copy>
    <View style={styles.field}>
      <Text style={[type.label, { color: c.ink }]}>Category</Text>
      <View style={styles.chips}>
        {categories.map(key => <FilterChip key={key} label={labels[key]} selected={key === category} onPress={sending ? undefined : () => setCategory(key)} />)}
      </View>
    </View>
    {field('Subject', subject, setSubject, 120)}
    {field('Details', body, setBody, 2000, { multiline: true })}
    {category === 'order_issue' ? field('Order reference (optional)', reference, setReference, 40) : null}
    {needsDates ? <>
      {field('Start date', from, setFrom, 10, { placeholder: 'YYYY-MM-DD' })}
      {field('End date', to, setTo, 10, { placeholder: 'YYYY-MM-DD' })}
    </> : null}
    <Notice text={validation || error} />
    <Action primary label="Send request" loading={sending} onPress={send} />
    <Action label="Cancel" disabled={sending} onPress={cancel} />
  </ScrollView>;
}

export function CustomerNotificationsSheet({ rib, tab, change, close, notifications, refreshHome, homeLoading, homeError }: {
  rib: Portal; tab: NotificationsTab; change: (tab: NotificationsTab) => void; close: () => void;
  notifications: ReturnType<typeof useCustomerNotifications>; refreshHome: () => Promise<unknown>;
  homeLoading: boolean; homeError: string;
}) {
  const { requests, updates, upcoming } = notifications;
  const client = useQueryClient();
  const [compose, setCompose] = useState(false);
  const [sent, setSent] = useState<number | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const submitting = useRef(false);
  const mutation = useMutation({
    mutationFn: (input: RequestInput) => sendRequest(rib, input),
    onSuccess: async created => {
      const key = requestsKey(rib);
      await client.cancelQueries({ queryKey: key });
      client.setQueryData<Requests>(key, data => data && ({
        ...data, requests: [created, ...data.requests.filter(row => row.id !== created.id)].slice(0, 50),
      }));
      void client.invalidateQueries({ queryKey: key });
      setSent(created.number);
      setCompose(false);
    },
    onSettled: () => { submitting.current = false; },
  });
  const start = () => { mutation.reset(); setSent(null); setCompose(true); };
  const submit = (input: RequestInput) => {
    if (submitting.current) return;
    submitting.current = true;
    mutation.mutate(input);
  };
  const refresh = async () => {
    setRefreshing(true);
    try { await Promise.all([requests.refetch(), tab === 'updates' ? refreshHome() : undefined]); }
    finally { setRefreshing(false); }
  };
  const groups = useMemo(() => groupByDay(updates, updateTime, rib), [updates, rib]);
  const renderUpdates = useCallback(({ item }: { item: (typeof groups)[number] }) =>
    <Entrance><DateGroupCard date={rib.date(item.day)}>
      {item.items.map(row => <InfoRow key={row.id} icon={row.icon} label={rib.clock(row.at).time}
        value={row.detail ? row.title + ' · ' + row.detail : row.title} />)}
    </DateGroupCard></Entrance>, [rib]);
  const renderRequest = useCallback(({ item }: { item: HelpRequest }) => <RequestRow item={item} rib={rib} />, [rib]);
  const error = requests.error ? message(requests.error) : tab === 'updates' ? homeError : '';
  const loading = requests.isPending || (tab === 'updates' && homeLoading);
  const retry = error ? <View style={styles.field}><Notice text={error} /><Action compact label="Retry" onPress={refresh} loading={refreshing} /></View> : null;
  const categories = requests.data?.categories ?? [];
  return <DetailSheet close={close} locked={mutation.isPending}>
    <NotificationsContent close={close} locked={mutation.isPending}>
      {!compose ? <View style={styles.controls}>
        <Segmented label="Notifications" options={tabs} value={tab} change={change} />
      </View> : null}
      <Refreshing.Provider value={refreshing}><EntranceGroup>
        {compose ? <RequestForm categories={categories} sending={mutation.isPending} submit={submit} cancel={() => setCompose(false)}
          error={mutation.error ? message(mutation.error) : ''} /> :
          tab === 'updates' ? <FlatList key="updates" data={groups} keyExtractor={dayKey} renderItem={renderUpdates} refreshing={refreshing} onRefresh={refresh}
            contentContainerStyle={styles.list}
            ListHeaderComponent={<>{retry}{upcoming.length > 0 ? <Entrance><Card>
              <Copy heading>Reminders</Copy>
              {upcoming.map(row => <InfoRow key={row.id} icon={row.icon} label={row.title} value={row.detail} />)}
            </Card></Entrance> : null}</>}
            ListEmptyComponent={loading ? <Skeleton /> : !error && upcoming.length === 0 ? <EmptyState text="No updates yet." /> : undefined} /> :
          <FlatList key="requests" data={requests.data?.requests} keyExtractor={keyOf} renderItem={renderRequest} refreshing={refreshing} onRefresh={refresh}
            contentContainerStyle={styles.list}
            ListHeaderComponent={<View style={styles.field}>{retry}
              {sent !== null ? <RequestSent number={sent} /> : null}
              {categories.length > 0 ? <Action primary label="New request" onPress={start} /> : null}
            </View>}
            ListEmptyComponent={loading ? <Skeleton /> : !error ? <EmptyState text="No front-desk requests yet." /> : undefined} />}
      </EntranceGroup></Refreshing.Provider>
    </NotificationsContent>
  </DetailSheet>;
}

const RequestRow = memo(function RequestRow({ item, rib }: { item: HelpRequest; rib: Portal }) {
  const revision = `${item.status}|${item.replied_at ?? ''}|${item.reply ?? ''}`;
  return <Entrance><RefreshRow revision={revision}><Card>
    <InfoRow icon={ClipboardList} label={'#' + item.number + ' · ' + (labels[item.category] ?? item.category) + ' · ' + shipmentLabel(item.status)}
      value={item.subject} />
    <Copy muted>{rib.timestamp(item.created_at)}</Copy>
    <Copy>{item.body}</Copy>
    {item.ref_number ? <Copy muted>Reference {item.ref_number}</Copy> : null}
    {item.date_from && item.date_to ? <Copy muted>{rib.date(item.date_from)} – {rib.date(item.date_to)}</Copy> : null}
    {item.reply ? <InfoRow icon={MessageSquare} label="Front desk reply" value={item.reply} /> : null}
  </Card></RefreshRow></Entrance>;
});

function NotificationsContent({ close, locked, children }: { close: () => void; locked: boolean; children: ReactNode }) {
  const c = useTheme();
  const dismiss = useCloseSheet(close);
  const insets = useSafeAreaInsets();
  return <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : Platform.OS === 'android' ? 'height' : undefined}
    style={[styles.content, { backgroundColor: c.page, paddingBottom: insets.bottom }]}>
    <View style={styles.header}>
      <Copy heading>Notifications</Copy>
      <IconButton label="Close notifications" onPress={dismiss} disabled={locked}><X size={20} color={c.ink} /></IconButton>
    </View>
    {children}
  </KeyboardAvoidingView>;
}

function RequestSent({ number }: { number: number }) {
  const c = useTheme();
  return <Card><View style={styles.confirmation}>
    <Check size={20} color={c.success} />
    <Text accessibilityLiveRegion="polite" style={[type.text, styles.confirmationText, { color: c.success }]}>Request #{number} sent to the front desk.</Text>
  </View></Card>;
}

const styles = StyleSheet.create({
  content: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.lg },
  controls: { paddingHorizontal: space.lg, paddingVertical: space.sm },
  list: { gap: space.md, padding: space.lg },
  field: { gap: space.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  input: { minHeight: 48, borderWidth: 1, borderRadius: radius, borderCurve: 'continuous', paddingHorizontal: space.md, paddingVertical: space.sm },
  details: { minHeight: 104, textAlignVertical: 'top' },
  confirmation: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  confirmationText: { flexShrink: 1 },
});
