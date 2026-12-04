import { useRef, useState } from 'react';
import { View } from 'react-native';
import type { GymClass, Home } from '../../lib/portal';
import { message } from '../../lib/api';
import { Action, Copy, Notice } from '../../ui';
import type { Portal } from '../customer-home/interactor';
import { Section } from '../customer-home/view';

export function CustomerClassesRouter({
  rib,
  home,
  refresh,
}: {
  rib: Portal;
  home: Home;
  refresh: () => Promise<unknown>;
}) {
  const [busy, setBusy] = useState(false),
    lock = useRef(false),
    [error, setError] = useState('');
  const bookings = home.class_bookings ?? [];
  const clock = rib.clock();
  const end = new Date(Date.parse(clock.day) + 7 * 86400000).toISOString().slice(0, 10);
  const key = (item: GymClass) => item.class_id + '/' + item.on_date;
  const occurrences = new Map(
    [...bookings, ...(home.classes ?? [])]
      .filter((x) => x.on_date >= clock.day && x.on_date < end)
      .map((x) => [key(x), x]),
  );
  const sorted = [...occurrences.values()].sort((a, b) =>
    (a.on_date + a.starts_at).localeCompare(b.on_date + b.starts_at),
  );
  async function change(item: GymClass, id?: string) {
    if (lock.current) return;
    const now = rib.clock();
    if (item.on_date < now.day || (item.on_date === now.day && item.starts_at.slice(0, 5) <= now.time)) {
      setError('This class has started.');
      await refresh();
      return;
    }
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      const path = rib.base + '/class-bookings';
      if (id) await rib.deps.api.request(path + '/' + encodeURIComponent(id), 'DELETE');
      else await rib.deps.api.request(path, 'POST', { class_id: item.class_id, on_date: item.on_date });
      await refresh();
    } catch (e) {
      setError(message(e));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <>
      <Notice text={error} />
      {!sorted.length && <Copy muted>No classes this week.</Copy>}
      {[...new Set(sorted.map((x) => x.on_date))].map((day) => (
        <Section
          key={day}
          title={rib.date(day)}
          rows={sorted
            .filter((x) => x.on_date === day)
            .map((item) => {
              const booking = bookings.find((b) => key(b) === key(item));
              const started = day === clock.day && item.starts_at.slice(0, 5) <= clock.time;
              return (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <View style={{ flex: 1, gap: 4 }}>
                    <Copy heading>
                      {item.starts_at.slice(0, 5)} · {item.name}
                    </Copy>
                    <Copy muted>
                      {[item.trainer, item.site, item.minutes + ' min', booking ? 'Booked' : null]
                        .filter(Boolean)
                        .join(' · ')}
                    </Copy>
                  </View>
                  {!started && (
                    <Action
                      compact
                      primary={!booking}
                      disabled={busy}
                      label={booking ? 'Cancel' : 'Book'}
                      onPress={() => void change(item, booking?.id)}
                    />
                  )}
                </View>
              );
            })}
        />
      ))}
    </>
  );
}
