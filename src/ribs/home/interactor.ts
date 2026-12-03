import { openWebPage } from '../../lib/web';
import { Store } from '../core';
import type { VerticalConfig } from '../../verticals';


export class HomeInteractor extends Store<{ search: string; orderNumber: string; linkError: string }> {
  constructor(readonly config: VerticalConfig) { super({ search: '', orderNumber: '', linkError: '' }); }
  orderInSearch(term = this.state.search) { return /^#?\d+$/.test(term.trim()) ? term.trim() : ''; }
  search = (search: string) => this.update({ search, orderNumber: this.orderInSearch(search) });
  setOrderNumber = (orderNumber: string) => this.update({ orderNumber });
  tiles() {
    const term = this.state.search.trim().toLowerCase();
    return this.config.tiles.filter(tile => tile.label.toLowerCase().includes(term));
  }
  openWeb = async (route = '') => {
    this.update({ linkError: '' });
    try { await openWebPage(route); }
    catch { this.update({ linkError: 'Could not open the web app. Check the web address and try again.' }); }
  };
}
