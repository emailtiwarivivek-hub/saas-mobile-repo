import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { Store } from '../ribs/core';

export type SessionKind = 'staff' | 'customer';
type Session = { generation: number; kind: SessionKind | null; token: string | null; business: string | null };
const empty: Session = { generation: 0, kind: null, token: null, business: null };
const key = 'blade.session';

export class SessionStore extends Store<Session> {
  constructor() { super(empty); }

  async restore() {
    const raw = Platform.OS === 'web' ? localStorage.getItem(key) : await SecureStore.getItemAsync(key);
    if (!raw) return;
    let saved;
    try { saved = JSON.parse(raw); } catch { /* Discard an unreadable session. */ }
    if (typeof saved?.token === 'string' && saved.token) {
      if (saved.kind !== undefined && saved.kind !== 'customer' && saved.kind !== 'staff') return this.clear();
      const business = typeof saved.business === 'string' ? saved.business : null;
      if (saved.kind === undefined) await this.save(saved.token, business, 'staff');
      else this.update({ token: saved.token, business, kind: saved.kind });
    } else {
      await this.clear();
    }
  }

  async save(token: string, business: string | null = null, kind: SessionKind = 'staff') {
    const value = JSON.stringify({ kind, token, business });
    if (Platform.OS === 'web') localStorage.setItem(key, value);
    else await SecureStore.setItemAsync(key, value);
    this.update({ kind, token, business });
  }

  async clear() {
    try {
      if (Platform.OS === 'web') localStorage.removeItem(key);
      else await SecureStore.deleteItemAsync(key);
    } finally {
      this.update({ ...empty, generation: this.state.generation + 1 });
    }
  }
}
