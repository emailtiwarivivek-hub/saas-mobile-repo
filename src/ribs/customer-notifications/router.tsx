import { memo, useCallback, useEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BedDouble, CalendarDays, Check, ChevronRight, ClipboardList, Clock, Dumbbell, GraduationCap, MessageSquare, Package, Pill, ReceiptText, Stethoscope, Truck } from 'lucide-react-native';
import { message } from '../../lib/api';
import type { HelpRequest, Home, RequestInput, Requests } from '../../lib/portal';
import { Entrance, EntranceGroup, Refreshing, RefreshRow } from '../../motion';
import { Text, TextInput } from '../../text';
import { radius, space, type, useTheme } from '../../theme';
import { Action, Card, Copy, ConfirmDialog, DateGroupCard, DetailSheet, EmptyState, InfoRow, Notice, Pressable, Segmented, Skeleton } from '../../ui';
import { dueText, groupByDay, lessonsOn } from '../customer-home/home/shared';
import { SolidBed, SolidBox, SolidCalendar, SolidChat, SolidDumbbell, SolidTruck } from '../../solid-icons';
import { showToast } from '../../toast';
import { ParcelTiles, type ParcelIcon, type ParcelTile, StatusPill, parcelStyles, statusInfo } from '../customer-home/home/parcels';
import { ordersOf, shipmentLabel, type Portal } from '../customer-home/interactor';

/** `subject` names the request and fills its Subject box; with `example` the box starts empty and shows that instead. */
type RequestCategory = { label: string; icon: typeof ClipboardList; subject?: string; example?: string; dates?: boolean };
const requestCategories = new Map<string, RequestCategory>([
  ['order_issue', { label: 'Order issue', icon: ClipboardList }],
  ['housekeeping', { label: 'Housekeeping', icon: ClipboardList }],
  ['student_leave', { label: 'Student leave', icon: ClipboardList, example: 'e.g. Sick leave', dates: true }],
  ['freeze_membership', { label: 'Freeze membership', icon: ClipboardList, dates: true }],
  ['general', { label: 'General', icon: ClipboardList }],
  ['appointment', { label: 'Appointment', icon: Stethoscope, subject: 'Request an appointment', dates: true }],
  ['late_checkout', { label: 'Late check-out', icon: Clock, subject: 'Request late check-out' }],
  ['extend_stay', { label: 'Extend stay', icon: BedDouble, subject: 'Extend my stay', dates: true }],
  ['trainer_question', { label: 'Trainer question', icon: Dumbbell, subject: 'Question for a trainer' }],
  ['teacher_message', { label: 'Teacher message', icon: GraduationCap, subject: 'Message for a teacher', example: 'e.g. Help with fractions' }],
  ['pickup', { label: 'Pickup', icon: Truck, subject: 'Request a pickup', dates: true }],
  ['delivery_change', { label: 'Delivery change', icon: Package, subject: 'Change a delivery' }],
]);
function subjectFor(category: string) {
  const { subject = '', example } = requestCategories.get(category) ?? {};
  return example ? '' : subject;
}
export type NotificationsTab = 'updates' | 'requests';
const tabs = [
  { value: 'updates', label: 'Updates' },
  { value: 'requests', label: 'Requests' },
] satisfies { value: NotificationsTab; label: string }[];

type Update = { id: string; at: number; title: string; status?: string; detail?: string; icon: typeof ReceiptText; parcel?: { number: number; status: string } };
type Seen = { update: number; reminderDay: string };
const emptyUpdates: Update[] = [];
const noTiles: ParcelTile[] = [];
const byTime = (a: Update, b: Update) => b.at - a.at;

function timeOf(value: string) {
  const match = /^(\d{1,2}):(\d{2})(?::|$)/.exec(value);
  return match ? match[1].padStart(2, '0') + ':' + match[2] : '';
}

function reminders(rib: Portal, home: Home | undefined, day: string, time: string) {
  if (!home) return [];
  const result = [];
  const nextClass = home.class_bookings?.map(booking => ({ booking, at: timeOf(booking.starts_at) }))
    .filter(({ booking, at }) => at && (booking.on_date > day || (booking.on_date === day && at > time)))
    .sort((a, b) => a.booking.on_date.localeCompare(b.booking.on_date) || a.at.localeCompare(b.at))[0];
  if (nextClass) result.push({
    id: 'class', title: 'Upcoming class', icon: CalendarDays,
    detail: nextClass.booking.name + ' · ' + rib.date(nextClass.booking.on_date) + ' · ' + nextClass.at,
  });
  const weekday = new Date(day).getUTCDay() || 7;
  const lessons = lessonsOn(home, weekday);
  const nextLesson = lessons.map(lesson => ({ lesson, at: timeOf(lesson.starts_at) }))
    .filter(({ at }) => at > time).sort((a, b) => a.at.localeCompare(b.at))[0];
  if (nextLesson) result.push({
    id: 'lesson', title: 'Upcoming lesson', icon: CalendarDays,
    detail: nextLesson.lesson.subject + ' · ' + nextLesson.at,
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
      detail: first.title + ' · ' + dueText(rib, first.due_on) + more + (home.online_payment_available && !('due' in first) ? '. Pay online or at the ' : '. Pay at the ') + rib.config.desk + '.' });
  }
  return result;
}

export function useCustomerNotifications(rib: Portal, home: Home | undefined, homeUpdatedAt: number, active: boolean, tab: NotificationsTab | null) {
  const requests = useQuery({
    queryKey: rib.requestsKey,
    queryFn: rib.listRequests,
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
        title: 'Order #' + order.number, icon: ReceiptText };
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
        parcel: { number: parcel.number, status: event.status },
      }));
    }) ?? emptyUpdates;
    const replies = requests.data?.requests?.flatMap(request => request.reply && request.replied_at ? [{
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
const dayMs = 86400000;
const addDays = (day: string, days: number) => new Date(Date.parse(day) + days * dayMs).toISOString().slice(0, 10);
const daysBetween = (first: string, last: string) => (Date.parse(last) - Date.parse(first)) / dayMs;
const dateLimit = 365;
const lastRequestDay = (today: string, first: string) => addDays(first < today ? first : today, dateLimit);

/** A row of days to swipe through and tap, so nobody types a date. */
function DayPicker({ rib, label, today, first, last, selected, select, disabled, error = '' }: {
  rib: Portal; label: string; today: string; first: string; last: string; selected: string; select: (day: string) => void; disabled: boolean; error?: string;
}) {
  const c = useTheme();
  const { fontScale } = useWindowDimensions();
  const width = Math.ceil(116 * Math.max(1, fontScale));
  const days = useMemo(() => Array.from({ length: daysBetween(first, last) + 1 }, (_, index) => addDays(first, index)), [first, last]);
  const initialDay = selected || today;
  const initialIndex = Math.max(0, Math.min(days.length - 1, daysBetween(first, initialDay)));
  return <View style={styles.field}>
    <Text style={[type.label, { color: c.ink }]}>{label}</Text>
    <FlatList horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled"
      data={days} keyExtractor={day => day} initialScrollIndex={initialIndex}
      ItemSeparatorComponent={DaySeparator}
      getItemLayout={(_, index) => ({ length: width, offset: (width + space.sm) * index, index })}
      renderItem={({ item: day }) => {
        const active = day === selected;
        const name = day === today ? 'Today' : rib.weekday(day);
        return <Pressable accessibilityRole="button" accessibilityLabel={label + ', ' + name} accessibilityState={{ selected: active, disabled }}
          disabled={disabled} onPress={() => select(day)}
          style={[styles.category, styles.day, { width, borderColor: active ? c.cta : error ? c.danger : c.line, backgroundColor: active ? c.cta : c.paper, borderRadius: c.buttonRadius }]}>
          <Text style={[type.label, { color: active ? c.ctaInk : c.ink }]}>{name}</Text>
        </Pressable>;
      }} />
    <Notice text={error} tone="danger" />
  </View>;
}

function DaySeparator() {
  return <View style={styles.dayGap} />;
}

type FormErrors = { teacher?: string; subject?: string; body?: string; dates?: string };

function RequestForm({ rib, categories, submit, sending, error, cancel, preset, initialSubject }: {
  rib: Portal; categories: string[]; submit: (input: RequestInput) => void; sending: boolean; error: string; cancel: () => void;
  preset?: string; initialSubject?: string;
}) {
  const c = useTheme();
  // Home fetches this; here it is only watched, so the teachers appear if the form opened first.
  const { data: home, refetch } = useQuery({ queryKey: ['portal', rib.profile.person_id, 'home'], queryFn: rib.home, enabled: false });
  const teachers = [...new Set(home?.timetable_week?.flatMap(lesson => lesson.teacher?.trim() || []))].sort();
  const [teacher, setTeacher] = useState('');
  const [category, setCategory] = useState(preset ?? categories[0] ?? 'general');
  const [subject, setSubject] = useState(initialSubject ?? subjectFor(category));
  const [body, setBody] = useState('');
  const [reference, setReference] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const clearError = (field: keyof FormErrors) => setErrors(current => ({ ...current, [field]: undefined }));
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const [focused, setFocused] = useState('');
  const needsDates = requestCategories.get(category)?.dates;
  const picksTeacher = category === 'teacher_message' && teachers.length > 0;
  // Leave is often reported after a day at home; everything else is about days to come.
  const today = rib.clock().day;
  const firstDay = addDays(today, category === 'student_leave' ? -14 : 0);
  const lastDay = addDays(today, dateLimit);
  const changeCategory = (next: string) => {
    if (!subject.trim() || subject === subjectFor(category)) setSubject(subjectFor(next));
    setTeacher('');
    setCategory(next);
    setFrom('');
    setTo('');
    setErrors({});
  };
  const send = () => {
    const found: FormErrors = {
      teacher: category === 'teacher_message' && !home ? 'The teachers haven’t loaded yet. Try again in a moment.' :
        picksTeacher && !teachers.includes(teacher) ? 'Choose a teacher.' : undefined,
      subject: subject.trim() ? undefined : 'Enter a subject.',
      body: body.trim() ? undefined : 'Enter the details.',
      dates: needsDates && (!from || !to) ? 'Choose the first and last day.' : undefined,
    };
    setErrors(found);
    if (found.teacher && !home) void refetch().then(({ data }) => { if (data) clearError('teacher'); });
    // The first missing field may be above the screen on a small phone.
    if (found.teacher || found.subject) scroll.current?.scrollTo({ y: 0 });
    if (Object.values(found).some(Boolean)) return;
    submit({ category, subject: subject.trim(), body: body.trim(),
      ...(picksTeacher ? { teacher } : {}),
      ...(category === 'order_issue' && reference.trim() ? { ref_number: reference.trim() } : {}),
      ...(needsDates ? { date_from: from, date_to: to } : {}) });
  };
  const field = (label: string, value: string, change: (value: string) => void, maxLength: number, options?: { multiline?: boolean; placeholder?: string }, error = '') =>
    <View style={styles.field}>
      <Text style={[type.label, { color: c.ink }]}>{label}</Text>
      <TextInput accessibilityLabel={error ? label + ', ' + error : label} editable={!sending} value={value} onChangeText={change} maxLength={maxLength}
        placeholderTextColor={c.muted} onFocus={() => setFocused(label)} onBlur={() => setFocused('')} {...options}
        style={[type.text, styles.input, { color: c.ink, backgroundColor: c.flat ? c.paper : c.tile, borderColor: error ? c.danger : focused === label ? c.focus : c.muted + 'a6' }, options?.multiline ? styles.details : undefined]} />
      <Notice text={error} tone="danger" />
    </View>;
  return <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets={false} contentContainerStyle={styles.list}>
    <Copy heading>{preset ? requestCategories.get(preset)?.subject : 'New request'}</Copy>
    <Copy muted>{category === 'teacher_message' ? `The ${rib.config.desk} gets this message and passes it to the teacher.` : `Your request goes to the ${rib.config.desk}.`}</Copy>
    {!preset ? <View style={styles.field}>
      <Text style={[type.label, { color: c.ink }]}>Category</Text>
      <View style={styles.chips}>
        {categories.map(key => {
          const option = requestCategories.get(key);
          const Icon = option?.icon ?? ClipboardList;
          const selected = key === category;
          const color = selected ? c.ctaInk : c.ink;
          return <Pressable key={key} accessibilityRole="button" accessibilityState={{ selected, disabled: sending }}
            disabled={sending} onPress={() => changeCategory(key)}
            style={[styles.category, { borderColor: selected ? c.cta : c.line, backgroundColor: selected ? c.cta : c.paper, borderRadius: c.buttonRadius }]}>
            <Icon size={16} color={color} />
            <Text style={[type.label, styles.confirmationText, { color }]}>{option?.label ?? shipmentLabel(key)}</Text>
          </Pressable>;
        })}
      </View>
    </View> : null}
    {category === 'teacher_message' && !home ? <Notice text={errors.teacher ?? ''} tone="danger" /> : null}
    {picksTeacher ? <View style={styles.field}>
      <Text style={[type.label, { color: c.ink }]}>Teacher</Text>
      <View style={styles.chips}>
        {teachers.map(name => {
          const selected = name === teacher;
          return <Pressable key={name} accessibilityRole="button" accessibilityState={{ selected, disabled: sending }} disabled={sending}
            onPress={() => { setTeacher(name); clearError('teacher'); }}
            style={[styles.category, { borderColor: selected ? c.cta : errors.teacher ? c.danger : c.line, backgroundColor: selected ? c.cta : c.paper, borderRadius: c.buttonRadius }]}>
            <Text style={[type.label, styles.confirmationText, { color: selected ? c.ctaInk : c.ink }]}>{name}</Text>
          </Pressable>;
        })}
      </View>
      <Notice text={errors.teacher ?? ''} tone="danger" />
    </View> : null}
    {field('Subject', subject, value => { setSubject(value); clearError('subject'); }, 120,
      { placeholder: requestCategories.get(category)?.example ?? 'What is it about?' }, errors.subject)}
    {field('Details', body, value => { setBody(value); clearError('body'); }, 2000,
      { multiline: true, placeholder: category === 'teacher_message' ? 'Write your message for the teacher' : `Add any details for the ${rib.config.desk}` }, errors.body)}
    {category === 'order_issue' ? field('Order reference (optional)', reference, setReference, 40) : null}
    {needsDates ? <>
      <DayPicker key={firstDay} rib={rib} label="First day" today={today} first={firstDay} last={lastDay} selected={from} disabled={sending}
        select={day => {
          setFrom(day);
          if (!to || to < day || to > lastRequestDay(today, day)) setTo(day);
          clearError('dates');
        }} error={errors.dates} />
      <DayPicker key={firstDay + '/' + from} rib={rib} label="Last day" today={today} first={from || firstDay}
        last={from ? lastRequestDay(today, from) : lastDay} selected={to} disabled={sending || !from}
        select={day => { setTo(day); clearError('dates'); }} />
    </> : null}
    <Notice text={error} tone="danger" />
    <Action primary label="Send request" loading={sending} onPress={send} />
    <Action label="Cancel" disabled={sending} onPress={cancel} />
  </ScrollView>;
}

function useSendRequest(rib: Portal, onSent: (number: number) => void) {
  const client = useQueryClient();
  const submitting = useRef(false);
  const mutation = useMutation({
    mutationFn: rib.sendRequest,
    onSuccess: async created => {
      const key = rib.requestsKey;
      await client.cancelQueries({ queryKey: key });
      client.setQueryData<Requests>(key, data => data && ({
        ...data, requests: [created, ...(data.requests ?? []).filter(row => row.id !== created.id)].slice(0, 50),
      }));
      void client.invalidateQueries({ queryKey: key });
      onSent(created.number);
    },
    onSettled: () => { submitting.current = false; },
  });
  const submit = (input: RequestInput) => {
    if (submitting.current) return;
    submitting.current = true;
    mutation.mutate(input);
  };
  return { mutation, submit };
}

export function CustomerNotificationsSheet({ rib, tab, change, close, notifications, refreshHome, homeLoading, homeError, openParcel, openReminder }: {
  rib: Portal; tab: NotificationsTab; change: (tab: NotificationsTab) => void; close: () => void;
  notifications: ReturnType<typeof useCustomerNotifications>; refreshHome: () => Promise<unknown>;
  homeLoading: boolean; homeError: string; openParcel?: (number: number) => void; openReminder: (id: string) => void;
}) {
  const c = useTheme();
  const { requests, updates, upcoming } = notifications;
  const [compose, setCompose] = useState(false);
  const [sent, setSent] = useState<number | null>(null);
  const [opened, setOpened] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [openingParcel, setOpeningParcel] = useState<number | null>(null);
  const { mutation, submit } = useSendRequest(rib, number => { setSent(number); setCompose(false); });
  const start = () => { mutation.reset(); setSent(null); setCompose(true); };
  const refresh = async () => {
    setRefreshing(true);
    try { await Promise.all([requests.refetch(), tab === 'updates' ? refreshHome() : undefined]); }
    finally { setRefreshing(false); }
  };
  const groups = useMemo(() => groupByDay(updates, updateTime, rib), [updates, rib]);
  const followParcel = useCallback((number: number) => {
    // iOS must finish dismissing this native modal before it can present the detail.
    if (Platform.OS === 'ios') setOpeningParcel(number);
    else openParcel?.(number);
  }, [openParcel]);
  const renderUpdates = useCallback(({ item }: { item: (typeof groups)[number] }) =>
    <Entrance><DateGroupCard date={rib.date(item.day)}>
      {item.items.map(row => row.parcel && openParcel
        ? <ParcelUpdate key={row.id} parcel={row.parcel} time={rib.clock(row.at).time} open={followParcel} />
        : <Card key={row.id} style={{ paddingVertical: space.sm }}>
          <InfoRow icon={row.icon} label={row.title} subtitle={[rib.clock(row.at).time, row.detail].filter(Boolean).join(' · ')}
            trailing={row.status ? <StatusPill status={row.status} /> : undefined} />
        </Card>)}
    </DateGroupCard></Entrance>, [rib, openParcel, followParcel]);
  const renderRequest = useCallback(({ item }: { item: HelpRequest }) => <RequestRow item={item} rib={rib} open={setOpened} />, [rib]);
  const request = requests.data?.requests?.find(item => item.id === opened);
  const error = requests.error ? message(requests.error) : tab === 'updates' ? homeError : '';
  const loading = requests.isPending || (tab === 'updates' && homeLoading);
  const retry = error ? <View style={styles.field}><Notice text={error} /><Action compact label="Retry" onPress={refresh} loading={refreshing} /></View> : null;
  const categories = requests.data?.categories ?? [];
  const shown = tab === 'requests' ? request : undefined;
  return <DetailSheet close={close} locked={mutation.isPending} visible={openingParcel === null}
    onDismiss={() => { if (openingParcel !== null) openParcel?.(openingParcel); }}>
    <NotificationsContent>
      {!compose && !shown ? <View style={styles.controls}>
        <Segmented label="Notifications" options={tabs} value={tab} change={change} />
      </View> : null}
      <Refreshing.Provider value={refreshing}><EntranceGroup>
        {compose ? <RequestForm rib={rib} categories={categories} sending={mutation.isPending} submit={submit} cancel={() => setCompose(false)}
          error={mutation.error ? message(mutation.error) : ''} /> :
          shown ? <RequestDetail item={shown} rib={rib} back={() => setOpened(null)} /> :
          tab === 'updates' ? <FlatList key="updates" data={groups} keyExtractor={dayKey} renderItem={renderUpdates} refreshing={refreshing} onRefresh={refresh}
            contentContainerStyle={styles.list}
            ListHeaderComponent={<>{retry}{upcoming.length > 0 ? <Entrance><Card>
              <Copy heading>Reminders</Copy>
              {upcoming.map(row => <InfoRow key={row.id} icon={row.icon} label={row.title} subtitle={row.detail}
                onPress={() => openReminder(row.id)} trailing={<ChevronRight size={18} color={c.muted} />} />)}
            </Card></Entrance> : null}</>}
            ListEmptyComponent={loading ? <Skeleton /> : !error && upcoming.length === 0 ? <EmptyState text="No updates yet." /> : undefined} /> :
          <FlatList key="requests" data={requests.data?.requests ?? []} keyExtractor={keyOf} renderItem={renderRequest} refreshing={refreshing} onRefresh={refresh}
            contentContainerStyle={styles.list}
            ListHeaderComponent={<View style={styles.field}>{retry}
              {sent !== null ? <RequestSent number={sent} desk={rib.config.desk} /> : null}
              {categories.length > 0 ? <Action primary label="New request" onPress={start} /> : null}
            </View>}
            ListEmptyComponent={loading ? <Skeleton /> : !error ? <EmptyState text="No requests yet." /> : undefined} />}
      </EntranceGroup></Refreshing.Provider>
    </NotificationsContent>
  </DetailSheet>;
}

function ParcelUpdate({ parcel, time, open }: { parcel: NonNullable<Update['parcel']>; time: string; open: (number: number) => void }) {
  const c = useTheme();
  const { label, update } = statusInfo(parcel);
  const number = '#' + parcel.number;
  return <Entrance><Pressable accessibilityRole="button"
    accessibilityLabel={['Parcel ' + number, label, update, time].filter(Boolean).join(', ')} onPress={() => open(parcel.number)}>
    <Card>
      <View style={parcelStyles.row}>
        <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <StatusPill status={parcel.status} />
          <View style={[parcelStyles.pill, { borderWidth: 0, borderColor: c.line }]}>
            <Text style={{ color: c.ink, fontSize: 13, fontWeight: '600' }}>{number}</Text>
          </View>
        </View>
        <ChevronRight size={18} color={c.ink} />
      </View>
      {update ? <Text style={{ color: c.ink, fontSize: 14, lineHeight: 20, marginTop: 8 }}>{update}</Text> : null}
      <Text style={{ color: c.muted, fontSize: 13, lineHeight: 18 }}>{time}</Text>
    </Card>
  </Pressable></Entrance>;
}

const requestTitle = (item: HelpRequest) => '#' + item.number + ' · ' + (requestCategories.get(item.category)?.label ?? shipmentLabel(item.category)) + (item.teacher ? ' · ' + item.teacher : '');
const requestStatus = (item: HelpRequest) => item.cancelled_at ? 'cancelled' : item.status;

const RequestRow = memo(function RequestRow({ item, rib, open }: { item: HelpRequest; rib: Portal; open: (id: string) => void }) {
  const c = useTheme();
  return <Entrance><RefreshRow revision={requestStatus(item) + '|' + (item.replied_at ?? '')}>
    <Pressable accessibilityRole="button" accessibilityLabel={[requestTitle(item), item.subject, shipmentLabel(requestStatus(item)), item.reply && 'has a reply'].filter(Boolean).join(', ')}
      onPress={() => open(item.id)}><Card>
      <View style={styles.request}>
        <Text style={[type.label, { flex: 1, color: c.muted }]}>{requestTitle(item)}</Text>
        <ChevronRight size={18} color={c.muted} />
      </View>
      <Copy heading>{item.subject}</Copy>
      <View style={[styles.request, { flexWrap: 'wrap', justifyContent: 'space-between' }]}>
        <Copy muted>{rib.timestamp(item.created_at)}</Copy><StatusPill status={requestStatus(item)} />
      </View>
      {item.reply ? <Text numberOfLines={2} style={[type.text, { color: c.muted }]}>Reply: {item.reply}</Text> : null}
    </Card></Pressable>
  </RefreshRow></Entrance>;
});

function RequestDetail({ item, rib, back }: { item: HelpRequest; rib: Portal; back: () => void }) {
  const client = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const cancel = useMutation({
    mutationFn: () => rib.cancelRequest(item.id),
    onSuccess: () => {
      client.setQueryData<Requests>(rib.requestsKey, data => data && ({
        ...data, requests: data.requests?.map(row => row.id === item.id ? { ...row, status: 'resolved', cancelled_at: new Date().toISOString() } : row),
      }));
      setConfirming(false);
      showToast('Request cancelled');
    },
    // Also after a failure: the team may have resolved it meanwhile.
    onSettled: () => client.invalidateQueries({ queryKey: rib.requestsKey }),
  });
  const cancellable = item.status === 'open' && item.cancelled_at === null;
  return <ScrollView contentContainerStyle={styles.list}>
    <Card>
      <Copy muted>{requestTitle(item)}</Copy>
      <Copy heading>{item.subject}</Copy>
      <View style={[styles.request, { flexWrap: 'wrap', justifyContent: 'space-between' }]}>
        <Copy muted>{rib.timestamp(item.created_at)}</Copy><StatusPill status={requestStatus(item)} />
      </View>
      <Copy>{item.body}</Copy>
      {item.ref_number ? <Copy muted>Reference {item.ref_number}</Copy> : null}
      {item.date_from && item.date_to ? <Copy muted>{item.date_from === item.date_to ? rib.date(item.date_from) : rib.date(item.date_from) + ' – ' + rib.date(item.date_to)}</Copy> : null}
    </Card>
    {item.reply ? <Card>
      <Copy heading>Reply from the {rib.config.desk}</Copy>
      {item.replied_at ? <Copy muted>{rib.timestamp(item.replied_at)}</Copy> : null}
      <Copy>{item.reply}</Copy>
    </Card> : null}
    <Action label="Back to requests" onPress={back} />
    {cancellable ? <Action destructive label="Cancel request" onPress={() => { cancel.reset(); setConfirming(true); }} /> : null}
    <ConfirmDialog visible={confirming} title={`Cancel request #${item.number}?`} detail={`The ${rib.config.desk} will see that you cancelled it.`}
      confirmLabel="Yes, cancel request" dismissLabel="Keep request" onConfirm={() => cancel.mutate()}
      onDismiss={() => { if (!cancel.isPending) setConfirming(false); }} loading={cancel.isPending} disabled={!cancellable} error={cancel.error ? message(cancel.error) : ''} />
  </ScrollView>;
}

/** Buttons on Home for the requests this business takes, so they aren't only behind the bell. */
const requestIcons: Record<string, ParcelIcon> = {
  appointment: SolidCalendar, late_checkout: SolidCalendar, extend_stay: SolidBed, trainer_question: SolidDumbbell, teacher_message: SolidChat,
  pickup: SolidTruck, delivery_change: SolidBox,
};
/** Home's shortcut tiles: the business's own first, then the requests its front desk accepts for this profile. */
export function RequestActions({ rib, first = noTiles }: { rib: Portal; first?: ParcelTile[] }) {
  const categories = useQuery({ queryKey: rib.requestsKey, queryFn: rib.listRequests, select: data => data.categories, retry: false });
  const [category, setCategory] = useState<string | null>(null);
  const items = [...first, ...Object.keys(requestIcons).filter(key => categories.data?.includes(key))
    .map(key => ({ label: requestCategories.get(key)!.subject!, icon: requestIcons[key], onPress: () => setCategory(key) }))];
  return <>
    {items.length ? <Entrance><ParcelTiles items={items} /></Entrance> : null}
    {category ? <RequestSheet rib={rib} category={category} close={() => setCategory(null)} /> : null}
  </>;
}

export function RequestSheet({ rib, category, close, subject, back, children }: {
  rib: Portal; category: string | null; close: () => void; subject?: string; back?: () => void; children?: ReactNode;
}) {
  const [sent, setSent] = useState<number | null>(null);
  const { mutation, submit } = useSendRequest(rib, setSent);
  const dismiss = category && back ? () => { mutation.reset(); setSent(null); back(); } : close;
  return <DetailSheet close={dismiss} locked={mutation.isPending} sheetKey={back ? category ?? 'detail' : undefined}>
    {category ? <NotificationsContent title="Request">
      {sent === null ? <RequestForm rib={rib} categories={[category]} preset={category} initialSubject={subject} sending={mutation.isPending}
        submit={submit} cancel={dismiss} error={mutation.error ? message(mutation.error) : ''} /> : <View style={styles.list}>
        <RequestSent number={sent} desk={rib.config.desk} />
        <Action primary label="Done" onPress={dismiss} />
      </View>}
    </NotificationsContent> : children}
  </DetailSheet>;
}

function NotificationsContent({ children, title = 'Notifications' }: { children: ReactNode; title?: string }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  return <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : Platform.OS === 'android' ? 'height' : undefined}
    style={[styles.content, { backgroundColor: c.page, paddingBottom: insets.bottom }]}>
    <View style={styles.header}><Copy heading>{title}</Copy></View>
    {children}
  </KeyboardAvoidingView>;
}

function RequestSent({ number, desk }: { number: number; desk: string }) {
  const c = useTheme();
  return <Card><View style={styles.confirmation}>
    <Check size={20} color={c.success} />
    <Text accessibilityLiveRegion="polite" style={[type.text, styles.confirmationText, { color: c.success }]}>Request #{number} sent to the {desk}.</Text>
  </View></Card>;
}

const styles = StyleSheet.create({
  content: { flex: 1 },
  header: { paddingHorizontal: space.lg },
  controls: { paddingHorizontal: space.lg, paddingVertical: space.sm },
  list: { gap: space.md, padding: space.lg },
  field: { gap: space.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  day: { justifyContent: 'center' },
  dayGap: { width: space.sm },
  category: { flexDirection: 'row', alignItems: 'center', gap: space.xs, minHeight: 44, paddingHorizontal: space.md, paddingVertical: space.sm, borderWidth: 1 },
  input: { minHeight: 48, borderWidth: 1, borderRadius: radius, borderCurve: 'continuous', paddingHorizontal: space.md, paddingVertical: space.sm },
  details: { minHeight: 104, textAlignVertical: 'top' },
  request: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  confirmation: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  confirmationText: { flexShrink: 1 },
});
