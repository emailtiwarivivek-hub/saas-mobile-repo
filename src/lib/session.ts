import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { Store } from '../ribs/core';

export type SessionKind = 'customer' | 'staff';
type Session = { generation: number; token: string | null; kind: SessionKind };
const empty: Session = { generation: 0, token: null, kind: 'customer' };
const key = 'blade.session';

export class SessionStore extends Store<Session> {
  constructor(private readonly onClear: () => Promise<void>) { super(empty); }

  async restore() {
    const raw = Platform.OS === 'web' ? localStorage.getItem(key) : await SecureStore.getItemAsync(key);
    if (!raw) return;
    let saved;
    try { saved = JSON.parse(raw); } catch { /* Discard an unreadable session. */ }
    if ((saved?.kind === 'customer' || saved?.kind === 'staff') && typeof saved.token === 'string' && saved.token) this.update({ token: saved.token, kind: saved.kind });
    else await this.clear();
  }

  async save(token: string, kind: SessionKind = 'customer') {
    const value = JSON.stringify({ kind, token });
    if (Platform.OS === 'web') localStorage.setItem(key, value);
    else await SecureStore.setItemAsync(key, value);
    this.update({ token, kind });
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
