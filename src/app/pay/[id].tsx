/**
 * Record payment (DEMO-SCRIPT beat 3, "the money moment"). Amount, UPI or cash,
 * the day, and for a part payment when the rest is promised. Saving writes one
 * payment and the plan's new promise together, then opens the receipt.
 *
 * Double taps: the payment id is made when this screen opens, so a second tap
 * carries the same id and the database stores nothing the second time.
 */

import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Avatar, Button, Empty, Screen, Segmented, T, noWebOutline } from '@/components/ui';
import {
  DEFAULT_PROMISE_DAYS,
  PLAN_LABEL,
  RuleError,
  owingTerm,
  recordPayment,
  rs,
  shiftDays,
  shortDate,
  termBalance,
  type Method,
} from '@/data/model';
import { useStore } from '@/data/store';
import { inter, radii, type as typeScale, useTheme } from '@/theme';

const PROMISES = [3, DEFAULT_PROMISE_DAYS, 14];

export default function PayScreen() {
  const { c } = useTheme();
  const store = useStore();
  const { id } = useLocalSearchParams<{ id: string }>();
  const member = store.members.find((m) => m.id === id);
  const term = member ? owingTerm(member) : null;
  const due = member && term ? termBalance(member, term) : 0;

  const [paymentId] = useState(() => store.ids.id());
  const [text, setText] = useState(String(due || ''));
  const [method, setMethod] = useState<Method>('upi');
  const [day, setDay] = useState<'today' | 'yesterday'>('today');
  const [promiseDays, setPromiseDays] = useState(DEFAULT_PROMISE_DAYS);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  if (!member || !term) {
    return (
      <Screen tabs={false}>
        <Bar onCancel={close} />
        <Empty icon="checkmark-circle-outline" title="Nothing is owed" sub="This member has no balance to collect." />
      </Screen>
    );
  }

  const amount = Number(text.replace(/[^\d]/g, '')) || 0;
  const left = due - amount;
  const valid = amount > 0 && amount <= due;
  const olderDues = term.id !== member.term.id;
  const promisedBy = shiftDays(store.today, promiseDays);

  const save = () => {
    if (saving || !valid) return;
    setSaving(true);
    setError(null);
    try {
      const r = recordPayment(
        member,
        {
          id: paymentId,
          amount,
          method,
          date: day === 'today' ? store.today : shiftDays(store.today, -1),
          receiptNo: store.nextReceipt(member.branchId),
          promisedBy: left > 0 ? promisedBy : null,
          by: store.staffId,
          today: store.today,
        },
        store.ids,
      );
      store.savePayment(r.payment, r.term);
      router.replace({ pathname: '/receipt/[id]', params: { id: r.payment.id, fresh: '1' } });
    } catch (e) {
      setError(e instanceof RuleError || e instanceof Error ? e.message : 'Could not save this payment.');
      setSaving(false);
    }
  };

  const chips = [
    { label: `Full ${rs(due)}`, value: due },
    ...(due >= 400 ? [{ label: `Half ${rs(Math.round(due / 2))}`, value: Math.round(due / 2) }] : []),
  ];

  return (
    <Screen tabs={false}>
      <Bar onCancel={close} />

      <View style={[styles.who, { backgroundColor: c.surface }]}>
        <Avatar name={member.name} />
        <View style={{ flex: 1 }}>
          <T v="headline" numberOfLines={1}>
            {member.name}
          </T>
          <T v="callout" ink="muted" num numberOfLines={2}>
            #{member.number} · {rs(due)} due on {PLAN_LABEL[term.plan]}
            {olderDues ? ` (ended ${shortDate(term.end)}, cleared first)` : ''}
          </T>
        </View>
      </View>

      <View style={styles.amountBox}>
        <T v="footnote" ink="muted">
          Amount received
        </T>
        <View style={styles.amountRow}>
          <T v="amount" ink={valid || amount === 0 ? 'ink' : 'red'}>
            ₹
          </T>
          <TextInput
            value={text}
            onChangeText={(t) => setText(t.replace(/[^\d]/g, '').slice(0, 6))}
            keyboardType="number-pad"
            accessibilityLabel="Amount received in rupees"
            selectTextOnFocus
            maxFontSizeMultiplier={1.2}
            style={[
              typeScale.amount,
              styles.amountInput,
              // Sized to its digits: a web input is ~20 characters wide by default and pushed the row off screen.
              { width: Math.max(1, text.length) * 36 + 8, color: valid || amount === 0 ? c.ink : c.red },
              noWebOutline,
            ]}
          />
        </View>
        <T v="callout" ink={amount > due ? 'red' : 'muted'} num>
          {amount > due ? `Only ${rs(due)} is due` : left === 0 ? 'Clears the balance' : amount > 0 ? `${rs(left)} will still be due` : 'Enter the amount'}
        </T>
      </View>

      <View style={styles.chips}>
        {chips.map((ch) => {
          const on = amount === ch.value;
          return (
            <Pressable
              key={ch.label}
              accessibilityRole="button"
              onPress={() => setText(String(ch.value))}
              style={[styles.chip, { backgroundColor: on ? c.accentWash : c.surface, borderColor: on ? c.accent : 'transparent' }]}
            >
              <T v="footnote" ink={on ? 'ink' : 'ink2'} num>
                {ch.label}
              </T>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.section}>
        <Segmented
          options={[
            { key: 'upi', label: 'UPI' },
            { key: 'cash', label: 'Cash' },
          ]}
          value={method}
          onChange={setMethod}
        />
        <Segmented
          options={[
            { key: 'today', label: `Today, ${shortDate(store.today)}` },
            { key: 'yesterday', label: 'Yesterday' },
          ]}
          value={day}
          onChange={setDay}
        />
      </View>

      {left > 0 && amount > 0 ? (
        <View style={[styles.promise, { backgroundColor: c.surface }]}>
          <T v="footnote" ink="muted">
            Rest promised by · {shortDate(promisedBy)}
          </T>
          <Segmented
            options={PROMISES.map((d) => ({ key: String(d), label: d === 7 ? '1 week' : d === 14 ? '2 weeks' : `${d} days` }))}
            value={String(promiseDays)}
            onChange={(k) => setPromiseDays(Number(k))}
          />
          <T v="callout" ink="muted">
            The card is handed over once the rest is paid.
          </T>
        </View>
      ) : null}

      {error ? (
        <T v="callout" ink="red" style={{ marginTop: 12 }}>
          {error}
        </T>
      ) : null}

      <View style={{ marginTop: 18 }}>
        <Button label={saving ? 'Saving…' : `Save ${rs(amount)}`} onPress={save} disabled={!valid || saving} />
      </View>
    </Screen>
  );
}

function Bar({ onCancel }: { onCancel: () => void }) {
  return (
    <View style={styles.bar}>
      <Pressable accessibilityRole="button" onPress={onCancel} hitSlop={8} style={styles.barButton}>
        <T v="body" ink="accent">
          Cancel
        </T>
      </Pressable>
      <T v="headline">Record payment</T>
      <View style={styles.barButton} />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 52 },
  barButton: { minWidth: 64, minHeight: 44, justifyContent: 'center' },
  who: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: radii.lg, padding: 12, marginTop: 6 },
  amountBox: { alignItems: 'center', paddingTop: 22, paddingBottom: 6, gap: 2 },
  amountRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  amountInput: { paddingVertical: 0, paddingHorizontal: 0, textAlign: 'left', fontFamily: inter.bold },
  chips: { flexDirection: 'row', gap: 8, justifyContent: 'center', flexWrap: 'wrap', marginVertical: 14 },
  chip: { paddingHorizontal: 14, minHeight: 44, justifyContent: 'center', borderRadius: radii.pill, borderWidth: 1.5 },
  section: { gap: 10 },
  promise: { borderRadius: radii.lg, padding: 14, gap: 10, marginTop: 12 },
});
