
import type { buildProfilePicker } from './builder';
import { ProfilePickerView } from './view';
export function ProfilePickerRouter({ build, ...props }: { build: () => ReturnType<typeof buildProfilePicker>; refresh: () => void; busy: boolean; selected: string | null }) {
  const rib = build();
  return <ProfilePickerView {...props} choices={rib.choices()} choose={rib.choose}/>;
}
