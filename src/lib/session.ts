import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { Store } from '../ribs/core';

type Session = { generation: number; token: string | null };
const empty: Session = { generation: 0, token: null };
const key = 'blade.session';

export class SessionStore extends Store<Session> {
  constructor(private readonly onClear: () => Promise<void>) { super(empty); }

  async restore() {
    const raw = Platform.OS === 'web' ? localStorage.getItem(key) : await SecureStore.getItemAsync(key);
    if (!raw) return;
    let saved: { kind?: string; token?: unknown } | null = null;
    try { saved = JSON.parse(raw); } catch { /* Discard an unreadable session. */ }
    const token = typeof saved?.token === 'string' ? saved.token : '';
    if (token && saved?.kind === undefined) this.update({ token });
    // Older builds also saved who signed in. Only customers do now: keep theirs without the word, drop a staff one.
    // The rewrite is only tidying up, so a full or blocked storage must not stop the app from opening.
    else if (token && saved?.kind === 'customer') await this.save(token).catch(() => this.update({ token }));
    else await this.clear();
  }

  async save(token: string) {
    const value = JSON.stringify({ token });
    if (Platform.OS === 'web') localStorage.setItem(key, value);
    else await SecureStore.setItemAsync(key, value, { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY });
    this.update({ token });
  }

  async clear() {
    try {
      if (Platform.OS === 'web') localStorage.removeItem(key);
      else await SecureStore.deleteItemAsync(key);
    } finally {
      const cleanup = this.onClear();
      this.update({ ...empty, generation: this.state.generation + 1 });
      await cleanup;
    }
  }
}
