import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import type { Tab } from '../verticals';

const web = Platform.OS === 'web';

/** The open tab. In a browser it is also in the address (#fees), so refresh and Back keep the place. */
export function useTab(tabs: readonly Tab[]) {
  const [tab, setTab] = useState<Tab>(() => web ? tabInAddress(tabs) : 'Home');
  useEffect(() => {
    if (!web) return;
    const follow = () => setTab(tabInAddress(tabs));
    window.addEventListener('popstate', follow);
    return () => {
      window.removeEventListener('popstate', follow);
      // Signed out or switched profile: the next one starts on Home.
      history.replaceState(null, '', location.pathname + location.search);
    };
  }, [tabs]);
  const select = useCallback((next: Tab) => {
    if (web && next !== tab) history.pushState(null, '', next === 'Home' ? location.pathname + location.search : '#' + next.toLowerCase());
    setTab(next);
  }, [tab]);
  return [tab, select] as const;
}

function tabInAddress(tabs: readonly Tab[]): Tab {
  const name = location.hash.slice(1);
  return ([...tabs, 'Profile'] as Tab[]).find(tab => tab.toLowerCase() === name) ?? 'Home';
}
