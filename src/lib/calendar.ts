import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

const mimeType = 'text/calendar';
const utc = (date: Date) => date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
const escapeText = (value: string) => value
  .replace(/\\/g, '\\\\')
  .replace(/\r\n|\r|\n/g, '\\n')
  .replace(/[;,]/g, '\\$&');

function fold(line: string) {
  let result = '';
  let bytes = 0;
  for (const character of line) {
    const code = character.codePointAt(0)!;
    const size = code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4;
    if (bytes + size > 75) {
      result += '\r\n ';
      bytes = 1;
    }
    result += character;
    bytes += size;
  }
  return result;
}

export async function addToCalendar(title: string, start: Date, minutes: number, place: string | null, uid: string) {
  if (!Number.isFinite(start.getTime()) || !Number.isFinite(minutes) || minutes <= 0) {
    throw new Error('This event has an invalid date or duration.');
  }
  const end = new Date(start.getTime() + minutes * 60_000);
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Blade//Customer Calendar//EN',
    'BEGIN:VEVENT',
    'UID:' + escapeText(uid),
    'DTSTAMP:' + utc(new Date()),
    'DTSTART:' + utc(start),
    'DTEND:' + utc(end),
    'SUMMARY:' + escapeText(title),
    ...(place ? ['LOCATION:' + escapeText(place)] : []),
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'TRIGGER:-PT1H',
    'DESCRIPTION:' + escapeText(title),
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].map(fold).join('\r\n');
  const safeUid = uid.replace(/[^a-z0-9-]/g, character => '_' + character.charCodeAt(0).toString(16) + '_');
  const name = 'blade-event-' + safeUid + '.ics';

  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(new Blob([ics], { type: mimeType + ';charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return;
  }

  if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing is not available on this device.');
  const file = new File(Paths.cache, name);
  file.writeSync(ics);
  await Sharing.shareAsync(file.uri, { mimeType, UTI: 'com.apple.ical.ics', dialogTitle: 'Add to calendar' });
}
