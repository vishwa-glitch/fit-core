/**
 * Add member - the form a staff member would fill at the desk.
 *
 * Milestone 1 stubs the screen: fields, plan choice, the computed expiry date,
 * and a submit button that says plainly it is not wired yet. Saving needs the
 * store (milestone 2); adding the member and renewing early is milestone 4.
 *
 * The expiry date is computed live from the join date and the plan, because
 * that arithmetic is the thing worth checking by eye on the demo.
 */

import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Card, Eyebrow, Headline, NotYet, Screen } from '@/components/counter';
import {
  PLAN_LABEL,
  PLANS,
  PLAN_MONTHS,
  addMonths,
  rs,
  shortDate,
  todayLocal,
  type Plan,
} from '@/data/model';
import { DEFAULT_BRANCH_ID, FEES, branchName } from '@/data/seed';
import { color, font, radius, space } from '@/theme';

export default function AddScreen() {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [joinDate, setJoinDate] = useState(todayLocal());
  const [plan, setPlan] = useState<Plan>('monthly');

  const expiry = useMemo(() => {
    // A malformed date would make setUTCMonth produce NaN; fall back to today.
    const safe = /^\d{4}-\d{2}-\d{2}$/.test(joinDate) ? joinDate : todayLocal();
    return addMonths(safe, PLAN_MONTHS[plan]);
  }, [joinDate, plan]);

  const canSubmit = name.trim().length > 1 && phone.trim().length >= 10;

  return (
    <Screen>
      <View style={styles.head}>
        <Eyebrow>{`Heartbeat \u00b7 ${branchName(DEFAULT_BRANCH_ID)}`}</Eyebrow>
        <Headline>Add member</Headline>
        <Text style={styles.meta}>Name, plan, and the date he pays from. Nothing else.</Text>
      </View>

      <Card tint="white">
        <View style={styles.body}>
          <View style={styles.field}>
            <Text style={styles.label}>Name</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Ravi Kumar"
              placeholderTextColor={color.muted}
              autoCapitalize="words"
              style={styles.input}
              accessibilityLabel="Member name"
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Phone</Text>
            <TextInput
              value={phone}
              onChangeText={setPhone}
              placeholder="98490 12345"
              placeholderTextColor={color.muted}
              keyboardType="phone-pad"
              style={styles.input}
              accessibilityLabel="Member phone number"
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Joined</Text>
            <TextInput
              value={joinDate}
              onChangeText={setJoinDate}
              placeholder="2026-11-29"
              placeholderTextColor={color.muted}
              autoCapitalize="none"
              style={styles.input}
              accessibilityLabel="Join date, year dash month dash day"
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Plan</Text>
            <View style={styles.plans}>
              {PLANS.map((option) => {
                const active = option === plan;
                return (
                  <Pressable
                    key={option}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => setPlan(option)}
                    style={({ pressed }) => [
                      styles.plan,
                      active && styles.planActive,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={[styles.planText, active && styles.planTextActive]}>
                      {PLAN_LABEL[option]}
                    </Text>
                    <Text style={[styles.planFee, active && styles.planTextActive]}>
                      {rs(FEES[option])}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.summary}>
            <Text style={styles.summaryLabel}>Expires</Text>
            <Text style={styles.summaryValue}>{shortDate(expiry)}</Text>
            <Text style={styles.summaryHint}>
              {`${rs(FEES[plan])} for ${PLAN_LABEL[plan].toLowerCase()}, worked out from the join date`}
            </Text>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: true }}
            disabled
            onPress={() => {}}
            style={styles.submitDisabled}
          >
            <Text style={[styles.submitText, styles.submitTextDisabled]}>Save member</Text>
          </Pressable>
          <Text style={styles.meta}>
            {canSubmit
              ? 'Ready to save \u2014 the store arrives in milestone 2.'
              : 'Enter a name and a 10-digit phone number.'}
          </Text>
        </View>
      </Card>

      <NotYet>
        This form does not save yet. Milestone 2 adds the local store, and milestone 4 finishes adding
        a member and renewing early.
      </NotYet>

      <Pressable
        accessibilityRole="button"
        onPress={() => router.back()}
        style={({ pressed }) => [styles.back, pressed && styles.pressed]}
      >
        <Text style={styles.backText}>Cancel</Text>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { gap: space.sm, paddingTop: space.lg },
  meta: { ...font.small, color: color.muted },
  body: { padding: space.lg, gap: space.lg },
  field: { gap: space.xs },
  label: { ...font.micro, color: color.muted, textTransform: 'uppercase', letterSpacing: 0.8 },
  input: {
    ...font.body,
    color: color.ink,
    backgroundColor: color.paper,
    borderWidth: 1,
    borderColor: color.rule,
    borderRadius: radius,
    paddingHorizontal: space.md,
    paddingVertical: space.md,
  },
  plans: { flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' },
  plan: {
    flexGrow: 1,
    minWidth: 96,
    gap: 2,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: color.rule,
    backgroundColor: color.paper,
  },
  planActive: { backgroundColor: color.accentWash, borderColor: color.accent },
  planText: { ...font.smallStrong, color: color.ink2 },
  planFee: { ...font.micro, color: color.muted },
  planTextActive: { color: color.accentInk },
  summary: {
    gap: 2,
    padding: space.md,
    borderRadius: radius,
    backgroundColor: color.accentWash,
  },
  summaryLabel: { ...font.micro, color: color.accentInk, textTransform: 'uppercase', letterSpacing: 0.8 },
  summaryValue: { ...font.title, color: color.accentInk },
  summaryHint: { ...font.micro, color: color.accentInk },
  submitDisabled: {
    borderRadius: radius,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    alignItems: 'center',
    backgroundColor: '#EAEDE5',
    borderWidth: 1,
    borderColor: color.rule,
  },
  submitText: { ...font.bodyStrong, color: '#FFFFFF' },
  // White on the old #B9C2BA wash measured 1.8:1. Muted ink on the same light
  // wash reads at ~4.6:1 and still looks plainly not-tappable.
  submitTextDisabled: { color: color.muted },
  back: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: color.ruleStrong,
    borderRadius: radius,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
  },
  backText: { ...font.bodyStrong, color: color.ink2 },
  pressed: { opacity: 0.6 },
});

