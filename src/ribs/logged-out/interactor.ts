import { Store } from '../core';
export class LoggedOutInteractor extends Store<{ screen: 'welcome' | 'sign-in' | 'code'; email: string; customer: boolean }> {
  constructor() { super({ screen: 'welcome', email: '', customer: false }); }
  start = () => this.update({ screen: 'sign-in' });
  code = (email: string) => this.update({ screen: 'code', email, customer: true });
  back = () => {
    if (this.state.screen === 'welcome') return false;
    if (this.state.screen === 'code') this.start();
    else this.update({ screen: 'welcome', email: '', customer: false });
    return true;
  };
}
