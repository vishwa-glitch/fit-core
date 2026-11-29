/**
 * New member (DEMO-SCRIPT beat 5: under 30 seconds, both thumbs). Name, phone,
 * start day, plan. The end date is worked out live so staff can check it by eye.
 *
 * Saves the member, the first plan period and (if any) the money taken now in
 * one transaction, then opens the receipt — or the member when nothing was paid.
 */

import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button, Field, Screen, Segmented, T } from '@/components/ui';
import { PLAN_LABEL, PLANS, PLAN_MONTHS, RuleError, addMonths, isIsoDate, newMember, nextMemberNumber, rs, shiftDays, shortDate, type Method, type Plan } from '@/data/model';
import { FEES } from '@/data/seed';
import { useBranchName, useStore } from '@/data/store';
import { radii, useTheme } from '@/theme';

type Start = 'today' | 'yesterday' | 'other';

const ISO = /^\d{4}-\d{2}-\d{2}$/;

export default function AddScreen() {
  const { c } = useTheme();
  const store = useStore();
  const { today, gymName } = store;
  const branch = useBranchName();
  const [number, setNumber] = useState(() => String(nextMemberNumber(store.records, store.branchId)));
  const [paidNow, setPaidNow] = useState<'full' | 'part' | 'none'>('full');
  const [partText, setPartText] = useState('');
  const [method, setMethod] = useState<Method>('upi');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [start, setStart] = useState<Start>('today');
  const [other, setOther] = useState(today);
  const [plan, setPlan] = useState<Plan>('monthly');
  const [tried, setTried] = useState(false);

  const startDate = start === 'today' ? today : start === 'yesterday' ? shiftDays(today, -1) : other;
  const dateOk = ISO.test(startDate) && isIsoDate(startDate);
  const ends = useMemo(() => (dateOk ? addMonths(startDate, PLAN_MONTHS[plan]) : null), [dateOk, startDate, plan]);

  const digits = phone.replace(/\D/g, '');
  const nameOk = name.trim().length > 1;
  const phoneOk = digits.length === 10;
  const fee = FEES[plan];
  const amount = paidNow === 'full' ? fee : paidNow === 'part' ? Number(partText.replace(/\D/g, '')) || 0 : 0;
  const numberOk = /^\d+$/.test(number) && Number(number) > 0;
  const amountOk = paidNow !== 'part' || (amount > 0 && amount < fee);
  const ready = nameOk && phoneOk && dateOk && numberOk && amountOk;

  const save = () => {
    setTried(true);
    if (!ready || saving) return;
    setSaving(true);
    setError(null);
    try {
      const rows = newMember(
        {
          branchId: store.branchId,
          number: Number(number),
          name,
          phone,
          start: startDate,
          plan,
          fee,
          amount,
          method,
          receiptNo: amount > 0 ? store.nextReceipt(store.branchId) : null,
          by: store.staffId,
          today,
        },
        store.ids,
      );
      store.saveNewMember(rows);
      if (rows.payment) router.replace({ pathname: '/receipt/[id]', params: { id: rows.payment.id, fresh: '1' } });
      else router.replace({ pathname: '/member/[id]', params: { id: rows.member.id } });
    } catch (e) {
      const msg = e instanceof RuleError || e instanceof Error ? e.message : 'Could not save.';
      setError(/UNIQUE/i.test(msg) ? `ID No. ${number} is already used on this branch.` : msg);
      setSaving(false);
    }
  };

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  return (
    <Screen tabs={false}>
      <View style={styles.bar}>
        <Pressable accessibilityRole="button" onPress={close} hitSlop={8} style={styles.barButton}>
          <T v="body" ink="accent">
            Cancel
          </T>
        </Pressable>
        <T v="headline">New member</T>
        <View style={styles.barButton} />
      </View>

      <T v="callout" ink="muted" style={styles.where}>
        {gymName} · {branch}
      </T>

      <View style={[styles.card, { backgroundColor: c.surface }]}>
        <Field
          label="Name"
          value={name}
          onChangeText={setName}
          placeholder="Full name"
          autoCapitalize="words"
          autoFocus
          accessibilityLabel="Member name"
        />
        <View style={styles.pair}>
          <View style={{ flex: 2 }}>
            <Field
              label="Phone"
              value={phone}
              onChangeText={setPhone}
              placeholder="10-digit mobile"
              keyboardType="phone-pad"
              maxLength={14}
              accessibilityLabel="Member phone number"
            />
          </View>
          <View style={{ flex: 1 }}>
            <Field
              label="ID No."
              value={number}
              onChangeText={(t) => setNumber(t.replace(/\D/g, '').slice(0, 6))}
              keyboardType="number-pad"
              accessibilityLabel="Card ID number"
            />
          </View>
        </View>

        <View style={{ gap: 6 }}>
          <T v="footnote" ink="muted">
            Starts
          </T>
          <Segmented
            options={[
              { key: 'today', label: 'Today' },
              { key: 'yesterday', label: 'Yesterday' },
              { key: 'other', label: 'Other day' },
            ]}
            value={start}
            onChange={setStart}
          />
          {start === 'other' ? (
            <Field label="Date (YYYY-MM-DD)" value={other} onChangeText={setOther} autoCapitalize="none" />
          ) : null}
        </View>

        <View style={{ gap: 6 }}>
          <T v="footnote" ink="muted">
            Plan
          </T>
          <View style={styles.plans}>
            {PLANS.map((p) => {
              const on = p === plan;
              return (
                <Pressable
                  key={p}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on }}
                  onPress={() => setPlan(p)}
                  style={[
                    styles.plan,
                    { backgroundColor: on ? c.accentWash : c.surface2, borderColor: on ? c.accent : 'transparent' },
                  ]}
                >
                  <T v="headline" style={{ fontSize: 15 }}>
                    {PLAN_LABEL[p]}
                  </T>
                  <T v="callout" ink={on ? 'ink2' : 'muted'} num>
                    {rs(FEES[p])}
                  </T>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={[styles.summary, { backgroundColor: c.surface2 }]}>
          <Ionicons name="calendar-outline" size={22} color={c.ink2} />
          <View style={{ flex: 1 }}>
            <T v="footnote" ink="muted">
              Valid till
            </T>
            <T v="headline" num>
              {ends ? shortDate(ends) : 'Check the date'}
            </T>
          </View>
          <T v="headline" num>
            {rs(FEES[plan])}
          </T>
        </View>

        <View style={{ gap: 8 }}>
          <T v="footnote" ink="muted">
            Paid now
          </T>
          <Segmented
            options={[
              { key: 'full', label: 'In full' },
              { key: 'part', label: 'Part' },
              { key: 'none', label: 'Not yet' },
            ]}
            value={paidNow}
            onChange={setPaidNow}
          />
          {paidNow === 'part' ? (
            <Field
              label={`Amount (less than ${rs(fee)})`}
              value={partText}
              onChangeText={(t) => setPartText(t.replace(/\D/g, '').slice(0, 6))}
              keyboardType="number-pad"
              placeholder="e.g. 800"
            />
          ) : null}
          {paidNow !== 'none' ? (
            <Segmented
              options={[
                { key: 'upi', label: 'UPI' },
                { key: 'cash', label: 'Cash' },
              ]}
              value={method}
              onChange={setMethod}
            />
          ) : null}
          {paidNow === 'part' ? (
            <T v="callout" ink="muted">
              The rest is promised in a week; the card is handed over once it is paid.
            </T>
          ) : null}
        </View>
      </View>

      <View style={styles.footer}>
        {tried && !ready ? (
          <T v="callout" ink="red">
            {!nameOk ? 'Enter the name. ' : ''}
            {!phoneOk ? 'Phone needs 10 digits. ' : ''}
            {!numberOk ? 'Enter the ID No. ' : ''}
            {!amountOk ? `Part payment must be between ₹1 and ${rs(fee - 1)}.` : ''}
          </T>
        ) : null}
        {error ? (
          <T v="callout" ink="red">
            {error}
          </T>
        ) : null}
        <Button
          label={saving ? 'Saving…' : amount > 0 ? `Save and take ${rs(amount)}` : 'Save member'}
          onPress={save}
          disabled={saving}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 52 },
  barButton: { minWidth: 64, minHeight: 44, justifyContent: 'center' },
  where: { textAlign: 'center', marginBottom: 14 },
  card: { borderRadius: radii.xl, padding: 16, gap: 16 },
  plans: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  plan: { flexBasis: '48%', flexGrow: 1, borderRadius: radii.md, paddingVertical: 12, paddingHorizontal: 10, borderWidth: 1.5, gap: 2, minHeight: 64 },
  summary: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: radii.md, padding: 14 },
  footer: { marginTop: 16, gap: 10 },
  pair: { flexDirection: 'row', gap: 10 },
});
