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
