import type { SessionStore } from '../../lib/session';
import { Store } from '../core';
import { initializeReminders } from '../customer-reminders/sync';

export class RootInteractor extends Store<{ status: 'initial' | 'loading' | 'ready' | 'error' }> {
  constructor(private session: SessionStore) { super({ status: 'initial' }); }
  start = async () => {
    if (this.state.status === 'loading' || this.state.status === 'ready') return;
    this.update({ status: 'loading' });
    initializeReminders();
    try {
      await this.session.restore();
      this.update({ status: 'ready' });
    } catch { this.update({ status: 'error' }); }
  };
}
