/** Online payment: Blade makes a one-hour link and the phone's browser opens it. The payment itself never happens in the app. */
import { useRef, useState } from 'react';
import { Linking, View } from 'react-native';
import { message } from '../../../lib/api';
import type { Due } from '../../../lib/portal';
import { space } from '../../../theme';
import { Action, Copy, Notice } from '../../../ui';
import { FitnessField } from '../../customer-fitness/view';
import type { Portal } from '../interactor';

// Home reloads by itself when the app comes back to the front, so the new balance shows after paying.
function usePaymentLink() {
  const busyRef = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function open(makeLink: () => Promise<{ url: string }>) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError('');
    try {
      const { url } = await makeLink();
      if (!/^https?:\/\//i.test(url)) throw new Error('not a web address');
      await Linking.openURL(url);
    } catch (e) {
      setError(message(e));
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }
  return { busy, error, setError, open };
}

/** A due too small for an online payment (under ₹1) has no button. */
export const payable = (due: Due) => !!due.id && due.amount >= 1;

export function PayDue({ rib, due }: { rib: Portal; due: Due }) {
  const { busy, error, open } = usePaymentLink();
  return <View style={{ gap: space.sm }}>
    <Action compact primary label="Pay now" loading={busy} onPress={() => void open(() => rib.payBill(due.id!))} />
    <Notice text={error} />
  </View>;
}

export function TopUp({ rib }: { rib: Portal }) {
  const { busy, error, setError, open } = usePaymentLink();
  const [text, setText] = useState('');
  function submit() {
    const amount = /^\d+(\.\d{1,2})?$/.test(text.trim()) ? Math.round(Number(text) * 100) : 0;
    if (amount < 100 || amount > 10_000_000) return setError('Enter an amount from ₹1 to ₹1,00,000.');
    void open(() => rib.topUp(amount));
  }
  return <View style={{ gap: space.sm }}>
    <FitnessField label="Amount to add (₹)" keyboardType="decimal-pad" value={text} editable={!busy} maxLength={9}
      onChangeText={value => { setText(value); setError(''); }} onSubmitEditing={submit} />
    <Action primary label="Top up" loading={busy} disabled={!text.trim()} onPress={submit} />
    <Notice text={error} />
    <Copy muted>Opens a secure payment page in your browser.</Copy>
  </View>;
}
