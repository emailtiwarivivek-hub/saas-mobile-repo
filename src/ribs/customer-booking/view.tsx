import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Minus, Plus } from 'lucide-react-native';
import { SolidCalendar } from '../../solid-icons';
import { message } from '../../lib/api';
import type { Home, TableBooking, TableBookingInput } from '../../lib/portal';
import { Entrance, EntranceGroup, RefreshRow } from '../../motion';
import { Text, TextInput } from '../../text';
import { space, type, useTheme } from '../../theme';
import { showToast } from '../../toast';
import { Action, Card, ConfirmDialog, Copy, DetailSheet, IconButton, ListPage, Notice, Pressable } from '../../ui';
import type { Portal } from '../customer-home/interactor';

const payment = 'We hold your table; pay at the counter.';
const halfHours = Array.from({ length: 29 }, (_, i) => `${String(8 + Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`);
const dayAfter = (day: string, offset: number) => new Date(Date.parse(day) + offset * 86400000).toISOString().slice(0, 10);

function earliest(rib: Portal) {
  // Round up to a whole minute so a slot must be at least 30 minutes away, including seconds.
  return rib.clock(Math.ceil(Date.now() / 60000) * 60000 + 30 * 60000);
}

function Choices({ label, items, selected, select, disabled }: {
  label: string; items: { value: string; label: string }[]; selected: string; select: (value: string) => void; disabled: boolean;
}) {
  const c = useTheme();
  return <View style={styles.field}>
    <Text accessibilityRole="header" style={[type.label, { color: c.ink }]}>{label}</Text>
    <View style={styles.chips}>
      {items.map(item => {
        const active = item.value === selected;
        return <Pressable key={item.value} accessibilityRole="button" accessibilityState={{ selected: active, disabled }}
          disabled={disabled} onPress={() => select(item.value)}
          style={[styles.chip, { borderRadius: 8, borderColor: active ? c.cta : c.line, backgroundColor: active ? c.cta : c.paper }]}>
          <Text style={[type.label, type.mono, { fontWeight: active ? '600' : '500', color: active ? c.ctaInk : c.ink }]}>{item.label}</Text>
        </Pressable>;
      })}
    </View>
  </View>;
}

function BookingSheet({ rib, sites, close, save }: {
  rib: Portal; sites: NonNullable<Home['booking_sites']>; close: () => void;
  save: (input: TableBookingInput) => Promise<void>;
}) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const [selectedSite, setSelectedSite] = useState(sites[0]?.id ?? '');
  const siteId = sites.length === 1 ? sites[0].id : selectedSite;
  const { day: today } = rib.clock();
  const [day, setDay] = useState(today);
  const [time, setTime] = useState('');
  const [guests, setGuests] = useState(2);
  const [note, setNote] = useState('');
  const [validation, setValidation] = useState('');
  const [focused, setFocused] = useState(false);
  const sending = useRef(false);
  const booking = useMutation({
    mutationFn: save,
    onSuccess: () => {
      close();
      showToast('Table booked');
    },
    onSettled: () => { sending.current = false; },
  });
  const pending = booking.isPending;
  const days = Array.from({ length: 14 }, (_, i) => dayAfter(today, i));
  const limit = earliest(rib);
  const times = halfHours.filter(slot => day > limit.day || (day === limit.day && slot >= limit.time));
  const select = (set: (value: string) => void, value: string) => {
    set(value);
    setValidation('');
    booking.reset();
  };
  const submit = () => {
    if (sending.current) return;
    if (!sites.some(site => site.id === siteId)) return setValidation('Choose a site.');
    const next = earliest(rib);
    if (!days.includes(day) || !times.includes(time) || day < next.day || (day === next.day && time < next.time)) {
      setTime('');
      booking.reset();
      return setValidation('Choose an available day and time.');
    }
    sending.current = true;
    setValidation('');
    booking.mutate({ site_id: siteId, on_date: day, time, guests, note: note.trim() });
  };

  return <DetailSheet close={close} locked={pending}>
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : Platform.OS === 'android' ? 'height' : undefined}
      style={{ flex: 1, paddingBottom: insets.bottom }}>
      <ListPage><EntranceGroup>
        <Copy heading>Book a table</Copy>
        <Copy muted>{payment}</Copy>
        {sites.length > 1 ? <Choices label="Site" items={sites.map(site => ({ value: site.id, label: site.name }))}
          selected={siteId} select={value => select(setSelectedSite, value)} disabled={pending} /> : null}
        <Choices label="Day" items={days.map(value => ({ value, label: value === today ? 'Today' : rib.weekday(value) }))}
          selected={day} select={value => { select(setDay, value); setTime(''); }} disabled={pending} />
        {times.length ? <Choices label="Time" items={times.map(value => ({ value, label: value }))}
          selected={time} select={value => select(setTime, value)} disabled={pending} /> : <Copy muted>Choose another day for available times.</Copy>}
        <View style={styles.field}>
          <Text style={[type.label, { color: c.ink }]}>Guests</Text>
          <View style={[styles.stepper, { backgroundColor: c.paper, borderColor: c.line }]}>
            <IconButton label="Remove a guest" disabled={pending || guests <= 1} onPress={() => setGuests(n => Math.max(1, n - 1))}>
              <Minus size={18} color={guests <= 1 ? c.muted : c.ink} />
            </IconButton>
            <Text accessibilityLiveRegion="polite" accessibilityLabel={guests === 1 ? '1 guest' : `${guests} guests`}
              style={[type.mono, styles.guests, { color: c.ink }]}>{guests}</Text>
            <IconButton label="Add a guest" disabled={pending || guests >= 20} onPress={() => setGuests(n => Math.min(20, n + 1))}>
              <Plus size={18} color={guests >= 20 ? c.muted : c.ink} />
            </IconButton>
          </View>
        </View>
        <View style={styles.field}>
          <Text style={[type.label, { color: c.ink }]}>Note (optional)</Text>
          <TextInput accessibilityLabel="Note (optional)" value={note} onChangeText={setNote} editable={!pending}
            multiline maxLength={300} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
            style={[type.text, styles.note, { color: c.ink, backgroundColor: c.paper, borderColor: focused ? c.focus : c.line, borderRadius: c.buttonRadius }]} />
        </View>
        <Notice text={validation || (booking.error ? message(booking.error) : '')} />
        <Action primary label="Book table" onPress={submit} disabled={!time || !times.includes(time)} loading={pending} />
      </EntranceGroup></ListPage>
    </KeyboardAvoidingView>
  </DetailSheet>;
}

function bookingDetails(rib: Portal, booking: TableBooking) {
  const guests = booking.guests === 1 ? '1 guest' : `${booking.guests} guests`;
  return [rib.timestamp(booking.starts_at), guests, booking.table ? 'Table ' + booking.table : null].filter(Boolean).join(' · ');
}

export function TableBookings({ rib, home }: { rib: Portal; home: Home }) {
  const c = useTheme();
  const client = useQueryClient();
  const homeKey = ['portal', rib.profile.person_id, 'home'];
  const sites = home.booking_sites ?? [];
  const bookings = home.table_bookings ?? [];
  const now = rib.clock();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<TableBooking | null>(null);
  const cancelling = useRef(false);
  const updateBookings = async (update: (bookings: TableBooking[]) => TableBooking[]) => {
    await client.cancelQueries({ queryKey: homeKey, exact: true });
    client.setQueryData<Home>(homeKey, data => data && ({ ...data, table_bookings: update(data.table_bookings ?? []) }));
    void client.invalidateQueries({ queryKey: homeKey, exact: true });
  };
  const save = async (input: TableBookingInput) => {
    const created = await rib.bookTable(input);
    await updateBookings(rows => [...rows.filter(row => row.id !== created.id), created]
      .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at)));
  };
  const cancel = useMutation({
    mutationFn: rib.cancelTable,
    onSuccess: async (_, id) => {
      await updateBookings(rows => rows.filter(booking => booking.id !== id));
      setSelected(null);
      showToast('Booking cancelled');
    },
    onSettled: () => { cancelling.current = false; },
  });
  const confirm = () => {
    if (!selected || cancelling.current) return;
    cancelling.current = true;
    cancel.mutate(selected.id);
  };

  return <>
    {sites.length ? <Entrance><Card>
      <Copy heading>Book a table</Copy>
      <Copy muted>{payment}</Copy>
      <Action primary label="Book a table" onPress={() => setOpen(true)} />
    </Card></Entrance> : null}
    {bookings.length ? <Entrance><Copy heading>Table bookings</Copy></Entrance> : null}
    {bookings.map(booking => {
      const start = rib.clock(Date.parse(booking.starts_at));
      const upcoming = start.day > now.day || (start.day === now.day && start.time > now.time);
      return <Entrance key={booking.id}><RefreshRow revision={booking}><Card>
        <View style={styles.bookingRow}>
          <View style={[styles.squareTile, { backgroundColor: c.tile, ...c.edge }]}>
            <SolidCalendar size={20} color={c.primary} />
          </View>
          <View style={styles.bookingBody}>
            <Copy heading>{booking.site}</Copy>
            <Text style={[type.label, type.mono, { fontWeight: '400', color: c.muted }]}>{bookingDetails(rib, booking)}</Text>
          </View>
        </View>
        {upcoming ? <Action compact label="Cancel booking"
          onPress={() => { cancel.reset(); setSelected(booking); }} /> : null}
      </Card></RefreshRow></Entrance>;
    })}
    {open ? <BookingSheet rib={rib} sites={sites} close={() => setOpen(false)} save={save} /> : null}
    <ConfirmDialog visible={selected !== null} title="Cancel booking?"
      detail={selected ? bookingDetails(rib, selected) : ''} confirmLabel="Cancel booking" dismissLabel="Keep booking"
      onConfirm={confirm} onDismiss={() => setSelected(null)} loading={cancel.isPending} error={cancel.error ? message(cancel.error) : ''} />
  </>;
}

const styles = StyleSheet.create({
  field: { gap: space.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.sm },
  chip: { minHeight: 44, justifyContent: 'center', paddingHorizontal: space.md, paddingVertical: space.sm, borderWidth: 0 },
  note: { minHeight: 80, padding: space.md, borderWidth: 0, borderCurve: 'continuous', textAlignVertical: 'top' },
  stepper: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: space.md, minHeight: 56, paddingHorizontal: space.sm, borderWidth: 0, borderRadius: 12, borderCurve: 'continuous' },
  guests: { minWidth: 32, textAlign: 'center', fontSize: 18, lineHeight: 24, fontWeight: '600' },
  bookingRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  bookingBody: { flex: 1, gap: 2 },
  squareTile: { width: 44, height: 44, borderRadius: 8, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center' },
});
