import { Store } from '../core';

export type Tab = 'Dashboard' | 'Orders';
export class HomeInteractor extends Store<{ tab: Tab }> {
  constructor() { super({ tab: 'Dashboard' }); }
  select = (tab: Tab) => this.update({ tab });
}
