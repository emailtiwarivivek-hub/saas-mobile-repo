import { useEffect, useSyncExternalStore } from 'react';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import type { ReminderKind } from '../../lib/reminders';
import type { Portal } from '../customer-home/interactor';

const isPhone = Platform.OS === 'ios' || Platform.OS === 'android';
const descriptions: Record<ReminderKind, string> = {
  gym: 'Classes 1 hour before',
  hospital: 'Medicine at each dose time',
  school: 'Homework due tomorrow at 18:00 and fees due tomorrow at 10:00',
  food: 'Table booking 1 hour before',
};

export function reminderKind(rib: Portal): ReminderKind | undefined {
  if (!isPhone || rib.config.layout === 'empty') return;
  const { vertical } = rib.profile;
  if (vertical === 'gym' || vertical === 'school' || vertical === 'hospital') return vertical;
  if (vertical === 'cafeteria' || vertical === 'restaurant') return 'food';
}

export function reminderDescription(rib: Portal) {
  const kind = reminderKind(rib);
  return kind && descriptions[kind];
}

export function reminderKey(rib: Portal) {
  const { tenant_id, person_id } = rib.profile;
  const profile = JSON.stringify([tenant_id, person_id]);
  return 'blade.reminders.' + profile.replace(/[^A-Za-z0-9-]/g, char => '_' + char.charCodeAt(0).toString(16) + '_');
}

const values = new Map<string, boolean>();
const listeners = new Set<() => void>();
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

function publish(key: string, value: boolean) {
  values.set(key, value);
  listeners.forEach(listener => listener());
}

export function useRemindersEnabled(rib: Portal) {
  const key = reminderKind(rib) && reminderKey(rib);
  const enabled = useSyncExternalStore(subscribe, () => key ? values.get(key) : undefined);
  useEffect(() => {
    if (!key || enabled !== undefined) return;
    void SecureStore.getItemAsync(key).then(value => {
      if (!values.has(key)) publish(key, value === 'on');
    }).catch(() => {
      if (!values.has(key)) publish(key, false);
    });
  }, [key, enabled]);
  return enabled;
}

export async function setRemindersEnabled(key: string, enabled: boolean) {
  await SecureStore.setItemAsync(key, enabled ? 'on' : 'off');
  publish(key, enabled);
}
