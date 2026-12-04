import type { Business } from '../../lib/business';
import { Picker } from '../../picker';
export function BusinessPickerView({ businesses, ...props }: {
  businesses: Business[]; choose: (id: string) => void; busy: boolean; selected: string | null;
}) {
  return <Picker title="Choose a business" choices={businesses} {...props}/>;
}
