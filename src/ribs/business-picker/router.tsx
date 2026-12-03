import { useState } from 'react';
import type { buildBusinessPicker } from './builder';
import { BusinessPickerView } from './view';

export function BusinessPickerRouter({ build, busy, selected }: {
  build: () => ReturnType<typeof buildBusinessPicker>; busy: boolean; selected: string | null;
}) {
  const [interactor] = useState(build);
  return <BusinessPickerView businesses={interactor.businesses} choose={interactor.choose} busy={busy} selected={selected} />;
}
