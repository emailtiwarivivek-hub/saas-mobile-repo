import type { SessionStore } from '../../lib/session';
import { Store } from '../core';

export class RootInteractor extends Store<{ status: 'initial' | 'loading' | 'ready' | 'error' }> {
  constructor(private session: SessionStore) { super({ status: 'initial' }); }
  start = async () => {
    if (this.state.status === 'loading' || this.state.status === 'ready') return;
    this.update({ status: 'loading' });
    try {
      await this.session.restore();
      this.update({ status: 'ready' });
    } catch { this.update({ status: 'error' }); }
  };
}
