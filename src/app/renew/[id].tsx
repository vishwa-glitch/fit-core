/**
 * Renew (DEMO-SCRIPT beat 4). The new period starts at the later of today and
 * the current end (decision 13), so renewing early never loses paid days and
 * renewing late never starts in the past. The screen says which one applies.
 */

import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Avatar, Button, Empty, Screen, T } from '@/components/ui';
import { PLAN_LABEL, PLANS, dayDiff, fullDate, renew, rs, shortDate, type Plan } from '@/data/model';
import { FEES } from '@/data/seed';
import { useStore } from '@/data/store';
import { radii, useTheme } from '@/theme';

export default function RenewScreen() {
  const { c } = useTheme();
  const store = useStore();
  const { id } = useLocalSearchParams<{ id: string }>();
  const member = store.members.find((m) => m.id === id);
  const [plan, setPlan] = useState<Plan>(member?.plan ?? 'monthly');
  const [saving, setSaving] = useState(false);

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  if (!member) {
    return (
      <Screen tabs={false}>
        <Empty icon="person-outline" title="Member not found" />
      </Screen>
    );
  }

  // A preview with throwaway ids; the real ids are made on save.
  const preview = renew(member, { plan, fee: FEES[plan], by: store.staffId, today: store.today }, { id: () => 'preview', now: () => '' });
  const early = dayDiff(store.today, member.expiryDate);
  const why =
    early > 0
      ? `Starts when the current plan ends, so the ${early} ${early === 1 ? 'day' : 'days'} already paid for are kept.`
      : early === 0
        ? 'The current plan ends today; the new one carries on from today.'
        : `The last plan ended ${-early} ${-early === 1 ? 'day' : 'days'} ago, so the new one starts today.`;

  const save = (thenPay: boolean) => {
    if (saving) return;
    setSaving(true);
    const term = renew(member, { plan, fee: FEES[plan], by: store.staffId, today: store.today }, store.ids);
    store.saveNewTerm(term);
    if (thenPay) router.replace({ pathname: '/pay/[id]', params: { id: member.id } });
    else router.replace({ pathname: '/member/[id]', params: { id: member.id } });
  };

  return (
    <Screen tabs={false}>
      <View style={styles.bar}>
        <Pressable accessibilityRole="button" onPress={close} hitSlop={8} style={styles.barButton}>
          <T v="body" ink="accent">
            Cancel
          </T>
        </Pressable>
        <T v="headline">Renew</T>
        <View style={styles.barButton} />
      </View>

      <View style={[styles.who, { backgroundColor: c.surface }]}>
        <Avatar name={member.name} />
        <View style={{ flex: 1 }}>
          <T v="headline">{member.name}</T>
          <T v="callout" ink="muted" num>
            #{member.number} · {PLAN_LABEL[member.plan]} till {shortDate(member.expiryDate)}
          </T>
        </View>
      </View>

      <T v="footnote" ink="muted" style={styles.label}>
        New plan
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
              style={[styles.plan, { backgroundColor: on ? c.accentWash : c.surface, borderColor: on ? c.accent : 'transparent' }]}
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

      <View style={[styles.dates, { backgroundColor: c.surface }]}>
        <Ionicons name="calendar-outline" size={22} color={c.ink2} />
        <View style={{ flex: 1, gap: 2 }}>
          <T v="headline" num>
            {shortDate(preview.start)} → {fullDate(preview.end)}
          </T>
          <T v="callout" ink="muted">
            {why}
          </T>
        </View>
      </View>

      <View style={styles.actions}>
        <Button label={`Renew and take ${rs(FEES[plan])}`} onPress={() => save(true)} disabled={saving} />
        <Button label="Renew, pay later" variant="secondary" onPress={() => save(false)} disabled={saving} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 52 },
  barButton: { minWidth: 64, minHeight: 44, justifyContent: 'center' },
  who: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: radii.lg, padding: 12, marginTop: 6 },
  label: { marginTop: 18, marginBottom: 8, marginHorizontal: 4 },
  plans: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  plan: { flexBasis: '48%', flexGrow: 1, borderRadius: radii.md, paddingVertical: 12, paddingHorizontal: 12, borderWidth: 1.5, gap: 2, minHeight: 64 },
  dates: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: radii.lg, padding: 14, marginTop: 14 },
  actions: { gap: 10, marginTop: 18 },
});
