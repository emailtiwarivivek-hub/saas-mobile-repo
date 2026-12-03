import { Store } from '../core';

export class ProfileInteractor extends Store<{ busy: boolean }> {
  constructor(readonly name: string, readonly business: string, readonly picker: () => void,
    private logout: () => Promise<void>, readonly openWeb: () => void) { super({ busy: false }); }

  signOut = async () => {
    if (this.state.busy) return;
    this.update({ busy: true });
    try { await this.logout(); } finally { this.update({ busy: false }); }
  };
}
