import { useState } from 'react';
import type { buildProfilePicker } from './builder';
import { ProfilePickerView } from './view';
export function ProfilePickerRouter({ build, ...props }: { build: () => ReturnType<typeof buildProfilePicker>; busy: boolean; selected: string | null }) {
  const [rib] = useState(build);
  return <ProfilePickerView {...props} choices={rib.choices()} choose={rib.choose}/>;
}
