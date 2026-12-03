import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { Store } from '../ribs/core';

type Session = { token: string | null; business: string | null };
const empty: Session = { token: null, business: null };
const key = 'blade.session';

export class SessionStore extends Store<Session> {
  constructor() { super(empty); }

  async restore() {
    const raw = Platform.OS === 'web' ? localStorage.getItem(key) : await SecureStore.getItemAsync(key);
    if (!raw) return;
    let saved;
    try { saved = JSON.parse(raw); } catch { /* Discard an unreadable session. */ }
    if (typeof saved?.token === 'string' && saved.token) {
      this.update({ token: saved.token, business: typeof saved.business === 'string' ? saved.business : null });
    } else {
      await this.clear();
    }
  }

  async save(token: string, business: string | null = null) {
    const value = JSON.stringify({ token, business });
    if (Platform.OS === 'web') localStorage.setItem(key, value);
    else await SecureStore.setItemAsync(key, value);
    this.update({ token, business });
  }

  async clear() {
    try {
      if (Platform.OS === 'web') localStorage.removeItem(key);
      else await SecureStore.deleteItemAsync(key);
    } finally {
      this.update(empty);
    }
  }
}
