import type { Home } from './portal';

export type ReminderKind = 'gym' | 'hospital' | 'school' | 'food';
type Reminder = { id: string; at: number; title: string; body?: string };

const hour = 60 * 60 * 1000;
const day = 24 * hour;

function businessClock(timeZone: string) {
  const format = new Intl.DateTimeFormat('en-GB', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  });

  const wall = (at: number) => {
    const parts = Object.fromEntries(format.formatToParts(at).map(({ type, value }) => [type, value]));
    return parts.year + '-' + parts.month + '-' + parts.day + 'T' + parts.hour + ':' + parts.minute + ':' + parts.second;
  };
  return {
    date: (at: number) => wall(at).slice(0, 10),
    instant(date: string, time: string) {
      const target = Date.parse(date + 'T' + (time.length === 5 ? time + ':00' : time) + 'Z');
      if (!Number.isFinite(target)) return NaN;
      const wallTime = (at: number) => Date.parse(wall(at) + 'Z');
      // Try offsets on both sides of DST. Use the first occurrence in an overlap
      // and move forward by the gap when the wall time does not exist.
      const matches: number[] = [];
      const after: number[] = [];
      for (const sample of [target - day, target + day]) {
        const at = target + sample - wallTime(sample);
        const actual = wallTime(at);
        if (actual === target) matches.push(at);
        else if (actual > target) after.push(at);
      }
      return Math.min(...(matches.length ? matches : after.length ? after : [NaN]));
    },
  };
}

export function businessInstant(date: string, time: string, timeZone: string) {
  return businessClock(timeZone).instant(date, time);
}

function addDays(date: string, days: number) {
  const at = Date.parse(date) + days * day;
  return Number.isFinite(at) ? new Date(at).toISOString().slice(0, 10) : '';
}

export function planReminders(home: Home, kind: ReminderKind, timeZone: string, now = Date.now()): Reminder[] {
  const clock = businessClock(timeZone);
  const planned = new Map<string, Reminder>();
  const end = now + 7 * day;
  const add = (id: string, at: number, title: string, body?: string) => {
    if (at > now && at <= end) {
      const identifier = id + '/' + at;
      planned.set(identifier, { id: identifier, at, title, body });
    }
  };

  switch (kind) {
    case 'gym':
      for (const booking of home.class_bookings ?? []) {
        add(booking.id, clock.instant(booking.on_date, booking.starts_at) - hour, 'Class in 1 hour', booking.name);
      }
      break;
    case 'hospital': {
      const lastDay = clock.date(end);
      for (let date = clock.date(now); date <= lastDay; date = addDays(date, 1)) {
        for (const prescription of home.prescriptions ?? []) {
          if (date < prescription.starts_on || (prescription.ends_on && date > prescription.ends_on)) continue;
          for (const time of prescription.times) {
            const at = clock.instant(date, time);
            add('dose', at, 'Time for your medicine');
          }
        }
      }
      break;
    }
    case 'school':
      for (const homework of home.homework ?? []) {
        if (!homework.done) {
          add('homework/' + homework.id, clock.instant(addDays(homework.due_on, -1), '18:00'), 'Homework due tomorrow', homework.title);
        }
      }
      for (const fee of home.fees_due ?? []) {
        if (fee.amount > 0) add('fee/' + fee.number, clock.instant(addDays(fee.due_on, -1), '10:00'), 'Fees due tomorrow', fee.title);
      }
      break;
    case 'food':
      for (const booking of home.table_bookings ?? []) {
        const local = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2}(?::\d{2})?)(?:\.\d+)?$/.exec(booking.starts_at);
        const starts = local ? clock.instant(local[1], local[2]) : Date.parse(booking.starts_at);
        add(booking.id, starts - hour, 'Table booking in 1 hour', booking.site);
      }
      break;
  }

  return [...planned.values()].sort((a, b) => a.at - b.at).slice(0, 40);
}
