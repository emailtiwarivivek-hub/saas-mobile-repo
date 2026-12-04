import type { ReactNode } from 'react';
import { View } from 'react-native';
import type { VerticalConfig } from '../../verticals';
import { TabContent } from '../../motion';
import { Header, Notice, PillTabBar, type Tab } from '../../ui';

export function HomeView({ config, name, active, select, picker, search, error, children }: {
  config: VerticalConfig; name: string; active: Tab; select: (tab: Tab) => void; picker: () => void; search: () => void; error: string; children: ReactNode;
}) {
  return <View style={{ flex: 1 }}>
    {active === 'Home' && <Header search={search} name={name} config={config} picker={picker} profile={() => select('Profile')} />}
    <Notice text={error} /><TabContent active={active}>{children}</TabContent>
    <PillTabBar live={config.live} active={active} select={select} />
  </View>;
}
