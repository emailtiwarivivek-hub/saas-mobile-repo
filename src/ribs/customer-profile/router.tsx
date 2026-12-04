import { Action, Card, Copy } from '../../ui';
import type { Portal } from '../customer-home/interactor';

export function CustomerProfileRouter({ rib, busy }: { rib: Portal; busy: boolean }) {
  return (
    <Card>
      <Copy heading>{rib.profile.name}</Copy>
      <Copy>{rib.profile.business}</Copy>
      <Copy muted>{rib.email}</Copy>
      {rib.picker && <Action label="Switch profile" disabled={busy} onPress={rib.picker} />}
      <Action primary label="Sign out" disabled={busy} onPress={rib.logout} />
    </Card>
  );
}
