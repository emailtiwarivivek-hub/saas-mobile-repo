import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';
import type { Home } from '../../lib/portal';
import { planReminders } from '../../lib/reminders';
import type { Portal } from '../customer-home/interactor';
import { reminderKey, reminderKind, setRemindersEnabled, useRemindersEnabled } from './preferences';

const channel = 'blade-reminders';
const prefix = 'blade.reminder/';
type Local = typeof import('./local');
type Permissions = Awaited<ReturnType<Local['getPermissionsAsync']>>;
const isPhone = Platform.OS === 'ios' || Platform.OS === 'android';

function allowed(local: Local, permission: Permissions) {
  return permission.granted || permission.ios?.status === local.IosAuthorizationStatus.PROVISIONAL;
}

async function ensureChannel(local: Local) {
  if (Platform.OS === 'android') {
    await local.setNotificationChannelAsync(channel, {
      name: 'Reminders', importance: local.AndroidImportance.DEFAULT,
    });
  }
}

export async function changeReminders(rib: Portal, enabled: boolean) {
  if (!reminderKind(rib)) return false;
  if (enabled) {
    const local = await import('./local');
    await ensureChannel(local);
    const permission = await local.getPermissionsAsync();
    if (!allowed(local, permission)) {
      if (!permission.canAskAgain || !allowed(local, await local.requestPermissionsAsync())) return false;
    }
  }
  await setRemindersEnabled(reminderKey(rib), enabled);
  return enabled;
}

let queue = Promise.resolve();
function enqueue(work: () => Promise<void>) {
  queue = queue.then(work).catch(error => {
    console.warn('Could not sync local reminders.', error);
  });
}

async function cancelReminders(local: Local, matches: (identifier: string) => boolean = () => true) {
  const scheduled = await local.getAllScheduledNotificationsAsync();
  const results = await Promise.allSettled(scheduled
    .filter(({ identifier }) => identifier.startsWith(prefix) && matches(identifier))
    .map(({ identifier }) => local.cancelScheduledNotificationAsync(identifier)));
  // Wait for every cancellation, even if one fails, before another run starts.
  for (const result of results) {
    if (result.status === 'rejected') throw result.reason;
  }
}

/** Keeps the phone's scheduled reminders in step with the latest Home data. Draws nothing. */
export function ReminderSync({ rib, home }: { rib: Portal; home?: Home }) {
  const enabled = useRemindersEnabled(rib);
  const kind = reminderKind(rib);
  const owner = prefix + reminderKey(rib) + '/';
  const timeZone = rib.profile.timezone;

  useEffect(() => {
    if (!isPhone) return;
    enqueue(async () => cancelReminders(await import('./local'), id => !id.startsWith(owner)));
    // This component stays mounted across tabs and leaves with the customer profile.
    return () => enqueue(async () => cancelReminders(await import('./local')));
  }, [owner]);

  useEffect(() => {
    if (!isPhone) return;
    let revision = 0;
    const sync = () => {
      const current = ++revision;
      enqueue(async () => {
        if (current !== revision) return;
        const local = await import('./local');
        if (current !== revision) return;
        if (!kind || enabled === false) {
          await cancelReminders(local);
          return;
        }
        if (!enabled || !home) return;
        await cancelReminders(local, id => id.startsWith(owner));
        if (current !== revision) return;
        await ensureChannel(local);
        if (!allowed(local, await local.getPermissionsAsync())) return;
        const reminders = planReminders(home, kind, timeZone);
        for (const [index, reminder] of reminders.entries()) {
          if (current !== revision) return;
          if (reminder.at <= Date.now()) continue;
          await local.scheduleNotificationAsync({
            identifier: owner + index,
            content: { title: reminder.title, body: reminder.body, sound: 'default' },
            trigger: {
              type: local.SchedulableTriggerInputTypes.DATE,
              date: reminder.at,
              channelId: Platform.OS === 'android' ? channel : undefined,
            },
          });
        }
      });
    };

    sync();
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') sync();
    });
    return () => {
      revision++;
      subscription.remove();
    };
  }, [enabled, home, kind, owner, timeZone]);

  return null;
}
