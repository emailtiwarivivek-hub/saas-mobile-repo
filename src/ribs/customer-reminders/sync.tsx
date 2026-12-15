import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';
import type { Home } from '../../lib/portal';
import { planReminders } from '../../lib/reminders';
import type { Portal } from '../customer-home/interactor';
import { reminderKey, reminderKind, setRemindersEnabled, useRemindersEnabled } from './preferences';

// Android cannot raise the importance of the old channel after it is created.
const channel = 'blade-reminders-alerts';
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
      name: 'Reminders', importance: local.AndroidImportance.HIGH,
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
  return queue;
}

async function cancelReminders(local: Local, identifiers: string[]) {
  const results = await Promise.allSettled(identifiers.map(id => local.cancelScheduledNotificationAsync(id)));
  // Wait for every cancellation, even if one fails, before another run starts.
  for (const result of results) {
    if (result.status === 'rejected') throw result.reason;
  }
}

async function cancelMatching(matches: (identifier: string) => boolean = () => true) {
  const local = await import('./local');
  const scheduled = await local.getAllScheduledNotificationsAsync();
  await cancelReminders(local, scheduled.map(({ identifier }) => identifier)
    .filter(id => id.startsWith(prefix) && matches(id)));
}

export function initializeReminders() {
  if (isPhone) void enqueue(async () => { await import('./local'); });
}

export async function clearReminders() {
  if (isPhone) await enqueue(() => cancelMatching());
}

/** Keeps the phone's scheduled reminders in step with the latest Home data. Draws nothing. */
export function ReminderSync({ rib, home }: { rib: Portal; home?: Home }) {
  const enabled = useRemindersEnabled(rib);
  const kind = reminderKind(rib);
  const owner = prefix + reminderKey(rib) + '/';
  const timeZone = rib.profile.timezone;

  useEffect(() => {
    if (!isPhone) return;
    void enqueue(() => cancelMatching(id => !id.startsWith(owner)));
    // This component stays mounted across tabs and leaves with the customer profile.
    return () => { void clearReminders(); };
  }, [owner]);

  useEffect(() => {
    if (!isPhone) return;
    let revision = 0;
    const session = rib.deps.session.snapshot();
    const sync = () => {
      const current = ++revision;
      const isCurrent = () => current === revision && !!session.token && rib.deps.session.snapshot() === session;
      void enqueue(async () => {
        if (!isCurrent()) return;
        if (!kind || enabled === false) {
          await cancelMatching();
          return;
        }
        if (!enabled || !home) return;
        const local = await import('./local');
        await ensureChannel(local);
        const permitted = allowed(local, await local.getPermissionsAsync());
        const reminders = permitted ? planReminders(home, kind, timeZone) : [];
        const pending = new Map(reminders.map(reminder => [owner + reminder.id, reminder]));
        const scheduled = await local.getAllScheduledNotificationsAsync();
        if (!isCurrent()) return;
        const obsolete = scheduled.filter(({ identifier, content }) => {
          if (!identifier.startsWith(owner)) return false;
          const reminder = pending.get(identifier);
          if (!reminder || content.title !== reminder.title || (content.body ?? undefined) !== reminder.body) return true;
          pending.delete(identifier);
          return false;
        });
        await cancelReminders(local, obsolete.map(({ identifier }) => identifier));
        for (const [identifier, reminder] of pending) {
          if (!isCurrent()) return;
          if (reminder.at <= Date.now()) continue;
          await local.scheduleNotificationAsync({
            identifier,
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
  }, [enabled, home, kind, owner, rib, timeZone]);

  return null;
}
