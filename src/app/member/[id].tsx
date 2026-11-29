/**
 * One member: the five notebook columns, then the payment history.
 *
 * The amount-left line is the reason this screen exists, so it gets the
 * headline position rather than being one field among many.
 *
 * Recording a payment is milestone 3. The button says so instead of opening a
 * form that would throw the entry away.
 */

import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Card, Chip, Eyebrow, Headline, NotYet, Rule, Screen, SectionTitle } from '@/components/counter';
import {
  PLAN_LABEL,
  balance,
  dayDiff,
  owes,
  paid as paidTotal,
  paymentsDesc,
  rs,
  shortDate,
  statusLabel,
} from '@/data/model';
import { SEED_MEMBERS, TODAY, branchName } from '@/data/seed';
import { color, font, radius, space, tabular } from '@/theme';

function Field({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <Text style={styles.fieldValue}>{value}</Text>
    </View>
  );
}

export default function MemberScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const id = typeof params.id === 'string' ? params.id : '';
  const member = SEED_MEMBERS.find((m) => m.id === id);

  if (!member) {
    return (
      <Screen>
        <View style={styles.head}>
          <Eyebrow>Heartbeat</Eyebrow>
          <Headline>Member not found</Headline>
          <Text style={styles.meta}>Nothing in the seeded list matches that link.</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.replace('/members')}
          style={({ pressed }) => [styles.back, pressed && styles.pressed]}
        >
          <Text style={styles.backText}>Back to members</Text>
        </Pressable>
      </Screen>
    );
  }

  const owed = balance(member);
  const isOwed = owes(member);
  const days = dayDiff(TODAY, member.expiryDate);
  const payments = paymentsDesc(member);
  const collected = paidTotal(member);

  return (
    <Screen>
      <View style={styles.head}>
        <Eyebrow>{`Heartbeat \u00b7 ${branchName(member.branchId)}`}</Eyebrow>
        <Headline>{member.name}</Headline>
        <View style={styles.statusRow}>
          <Chip
            label={statusLabel(member, TODAY)}
            tone={isOwed ? 'warn' : days < 0 ? 'alert' : days <= 7 ? 'accent' : 'muted'}
          />
          <Text style={styles.meta}>{member.phone}</Text>
        </View>
      </View>

      <Card>
        <View style={styles.balance}>
          <View style={styles.balanceMain}>
            <Text style={styles.balanceLabel}>{isOwed ? 'Still owed' : 'Settled'}</Text>
            <Text style={[styles.balanceValue, isOwed && styles.balanceDue]}>{rs(owed)}</Text>
          </View>
          <View style={styles.balanceSide}>
            <Text style={styles.balanceSmall}>{`${rs(collected)} of ${rs(member.fee)} paid`}</Text>
            <Text style={styles.balanceSmall}>
              {days < 0
                ? `ended ${shortDate(member.expiryDate)}`
                : `runs to ${shortDate(member.expiryDate)}`}
            </Text>
          </View>
        </View>
      </Card>

      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          onPress={() => {}}
          style={({ pressed }) => [styles.primary, pressed && styles.pressed]}
        >
          <Text style={styles.primaryText}>Record payment</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.back()}
          style={({ pressed }) => [styles.quiet, pressed && styles.pressed]}
        >
          <Text style={styles.quietText}>Back</Text>
        </Pressable>
      </View>

      <Card tint="white">
        <Field label="Plan" value={PLAN_LABEL[member.plan]} />
        <Rule />
        <Field label="Joined" value={shortDate(member.joinDate)} />
        <Rule />
        <Field label="Expires" value={shortDate(member.expiryDate)} />
        <Rule />
        <Field label="Amount" value={rs(member.fee)} />
        <Rule />
        <Field label="Amount left" value={rs(owed)} />
      </Card>

      <SectionTitle count={payments.length}>Payments</SectionTitle>
      <Card>
        {payments.length === 0 ? (
          <Text style={styles.empty}>Nothing paid on this plan yet.</Text>
        ) : (
          payments.map((payment) => (
            <View key={payment.id} style={styles.paymentRow}>
              <Text style={styles.paymentDate}>{shortDate(payment.date)}</Text>
              <Text style={styles.paymentAmount}>{rs(payment.amount)}</Text>
            </View>
          ))
        )}
      </Card>

      <NotYet>
        Milestone 1 is read-only: this payment history comes from seed data. Recording a payment and
        sending the WhatsApp receipt is milestone 3.
      </NotYet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { gap: space.sm, paddingTop: space.lg },
  meta: { ...font.small, ...tabular, color: color.muted },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap' },

  balance: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', gap: space.lg },
  balanceMain: { padding: space.lg, gap: 2, flexGrow: 1 },
  balanceSide: { padding: space.lg, gap: 2, alignItems: 'flex-end' },
  balanceLabel: { ...font.micro, color: color.muted, textTransform: 'uppercase', letterSpacing: 0.8 },
  balanceValue: { ...font.headline, ...tabular, color: color.ink },
  balanceDue: { color: color.alert },
  balanceSmall: { ...font.micro, ...tabular, color: color.muted },

  actions: { flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' },
  primary: {
    backgroundColor: color.accent,
    borderRadius: radius,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
  },
  primaryText: { ...font.bodyStrong, color: '#FFFFFF' },
  quiet: {
    borderWidth: 1,
    borderColor: color.ruleStrong,
    borderRadius: radius,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
  },
  quietText: { ...font.bodyStrong, color: color.ink2 },
  back: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: color.ruleStrong,
    borderRadius: radius,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
  },
  backText: { ...font.bodyStrong, color: color.ink2 },

  field: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.lg, paddingVertical: space.md, gap: space.md },
  fieldLabel: { ...font.small, color: color.muted },
  fieldValue: { ...font.bodyStrong, ...tabular, color: color.ink },

  paymentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: color.rule,
  },
  paymentDate: { ...font.small, ...tabular, color: color.ink2 },
  paymentAmount: { ...font.bodyStrong, ...tabular, color: color.ink },

  empty: { ...font.small, color: color.muted, padding: space.lg },
  pressed: { opacity: 0.6 },
});

