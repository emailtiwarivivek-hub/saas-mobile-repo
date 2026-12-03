import { useState } from 'react';
import { useStore } from '../core';
import type { buildHome } from './builder';
import { HomeView } from './view';

export function HomeRouter({ build }: { build: () => ReturnType<typeof buildHome> }) {
  const [home] = useState(build);
  const { tab } = useStore(home.interactor);
  return <HomeView business={home.business} openPicker={home.openPicker} tab={tab} select={home.interactor.select} />;
}
