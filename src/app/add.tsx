/**
 * New member (DEMO-SCRIPT beat 5: under 30 seconds, both thumbs). Name, phone,
 * start day, plan. The end date is worked out live so staff can check it by eye.
 *
 * Saving is wired in phase 3 of fitcore/PLAN-2026-11-29-revamp-mvp.md; until
 * then Save says so plainly instead of pretending.
 */

import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button, Field, Screen, Segmented, T } from '@/components/ui';
import { PLAN_LABEL, PLANS, PLAN_MONTHS, addMonths, rs, shiftDays, shortDate, type Plan } from '@/data/model';
import { FEES } from '@/data/seed';
import { useBranchName, useStore } from '@/data/store';
import { radii, useTheme } from '@/theme';

type Start = 'today' | 'yesterday' | 'other';

const ISO = /^\d{4}-\d{2}-\d{2}$/;

export default function AddScreen() {
  const { c } = useTheme();
  const { today, gymName } = useStore();
  const branch = useBranchName();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [start, setStart] = useState<Start>('today');
  const [other, setOther] = useState(today);
  const [plan, setPlan] = useState<Plan>('monthly');
  const [tried, setTried] = useState(false);

  const startDate = start === 'today' ? today : start === 'yesterday' ? shiftDays(today, -1) : other;
  const dateOk = ISO.test(startDate) && !Number.isNaN(Date.parse(startDate));
  const ends = useMemo(() => (dateOk ? addMonths(startDate, PLAN_MONTHS[plan]) : null), [dateOk, startDate, plan]);

  const digits = phone.replace(/\D/g, '');
  const nameOk = name.trim().length > 1;
  const phoneOk = digits.length === 10;
  const ready = nameOk && phoneOk && dateOk;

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
        <Field
          label="Phone"
          value={phone}
          onChangeText={setPhone}
          placeholder="10-digit mobile"
          keyboardType="phone-pad"
          maxLength={14}
          accessibilityLabel="Member phone number"
        />
        {tried && !phoneOk ? (
          <T v="footnote" ink="red">
            Phone needs 10 digits ({digits.length} now).
          </T>
        ) : null}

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
      </View>

      <View style={styles.footer}>
        {tried && ready ? (
          <View style={[styles.notice, { backgroundColor: c.blueWash }]}>
            <T v="callout" ink="blue">
              Not saved: this preview build does not store members yet.
            </T>
          </View>
        ) : null}
        <Button label="Save member" onPress={() => setTried(true)} disabled={!nameOk} />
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
  notice: { borderRadius: radii.md, padding: 12 },
});
