import { useState } from 'react';
import type { buildWelcome } from './builder';
import { WelcomeView } from './view';
export function WelcomeRouter({ build }: { build: () => ReturnType<typeof buildWelcome> }) {
  const [rib] = useState(build);
  return <WelcomeView start={rib.start}/>;
}
