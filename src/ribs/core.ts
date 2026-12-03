import { AppState } from 'react-native';
import { useSyncExternalStore } from 'react';

export class Store<S> {
  private listeners = new Set<() => void>();
  constructor(protected state: S) {}
  snapshot = () => this.state;
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };
  protected update(change: Partial<S>) {
    this.state = { ...this.state, ...change };
    this.listeners.forEach(listener => listener());
  }
}

export function useStore<S>(store: Store<S>) {
  return useSyncExternalStore(store.subscribe, store.snapshot, store.snapshot);
}

function subscribeActive(listener: () => void) {
  const subscription = AppState.addEventListener('change', listener);
  return () => subscription?.remove();
}
export function useAppActive() {
  return useSyncExternalStore(subscribeActive, () => AppState.currentState === 'active', () => false);
}
