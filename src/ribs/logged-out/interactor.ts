import { Store } from '../core';
export class LoggedOutInteractor extends Store<{ screen: 'welcome' | 'sign-in' | 'code' | 'staff'; email: string }> {
  constructor() { super({ screen: 'welcome', email: '' }); }
  start = () => this.update({ screen: 'sign-in' });
  code = (email: string) => this.update({ screen: 'code', email });
  staff = () => this.update({ screen: 'staff' });
  back = () => {
    if (this.state.screen === 'welcome') return false;
    if (this.state.screen === 'code' || this.state.screen === 'staff') this.start();
    else this.update({ screen: 'welcome', email: '' });
    return true;
  };
}
