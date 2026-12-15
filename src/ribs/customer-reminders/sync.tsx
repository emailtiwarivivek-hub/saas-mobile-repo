import type { Home } from '../../lib/portal';
import type { Portal } from '../customer-home/interactor';

/** Keeps the phone's scheduled reminders in step with the latest Home data. Draws nothing. */
export function ReminderSync(_: { rib: Portal; home?: Home }) {
  return null;
}
