import { Picker, type Choice } from '../../picker';
export function ProfilePickerView(props: { refresh: () => void; choices: Choice[]; choose: (id: string) => void; busy: boolean; selected: string | null }) {
  return <Picker title="Choose a profile" {...props}/>;
}
