/**
 * One member (DEMO-SCRIPT beat 2): who they are, what is still due, the plan,
 * and every payment. Money left is the reason this screen exists, so it sits
 * in the card under the name, not as one row among many.
 */

import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { statusChip } from '@/components/member-row';
import { Avatar, Button, Chip, Empty, Group, KeyValue, Screen, SectionHeader, T } from '@/components/ui';
import { reminderText, waLink } from '@/data/messages';
import { PLAN_LABEL, balance, cardDue, giveCard, paid, paymentsDesc, rs, shortDate } from '@/data/model';
import { useBranchName, useStore } from '@/data/store';
import { radii, useTheme } from '@/theme';

function BackButton() {
  const { c } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Back"
      onPress={() => (router.canGoBack() ? router.back() : router.replace('/members'))}
      hitSlop={8}
      style={styles.back}
    >
      <Ionicons name="chevron-back" size={26} color={c.accent} />
      <T v="body" ink="accent">
        Back
      </T>
    </Pressable>
  );
}

function Action({ icon, label, onPress }: { icon: 'call' | 'logo-whatsapp'; label: string; onPress: () => void }) {
  const { c } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.action, { backgroundColor: pressed ? c.surface2 : c.surface }]}
    >
      <Ionicons name={icon} size={22} color={c.accent} />
      <T v="footnote" ink="accent">
        {label}
      </T>
    </Pressable>
  );
}

export default function MemberScreen() {
  const { c } = useTheme();
  const params = useLocalSearchParams<{ id?: string }>();
  const id = typeof params.id === 'string' ? params.id : '';
  const store = useStore();
  const { members, today, gymName, endingWithin } = store;
  const member = members.find((m) => m.id === id);
  const branch = useBranchName(member?.branchId);

  if (!member) {
    return (
      <Screen tabs={false}>
        <BackButton />
        <Empty icon="person-outline" title="Member not found" sub="This link does not match anyone on the list." />
      </Screen>
    );
  }

  const place = `${gymName} · ${branch}`;
  const due = balance(member);
  const paidSoFar = paid(member);
  const progress = member.fee > 0 ? Math.min(1, paidSoFar / member.fee) : 1;
  const chip = statusChip(member, today, endingWithin);
  const payments = paymentsDesc(member);

  return (
    <Screen tabs={false}>
      <BackButton />

      <View style={styles.head}>
        <Avatar name={member.name} size={76} />
        <T v="title" style={styles.name} accessibilityRole="header">
          {member.name}
        </T>
        <T v="callout" ink="muted" num>
          ID No. {member.number} · {member.phone.replace(/(\d{5})(\d{5})/, '$1 $2')}
        </T>
        <View style={{ marginTop: 8 }}>
          <Chip label={chip.label} tone={chip.tone} />
        </View>
      </View>

      <View style={styles.actions}>
        <Action icon="call" label="Call" onPress={() => Linking.openURL(`tel:${member.phone}`)} />
        <Action
          icon="logo-whatsapp"
          label="WhatsApp"
          onPress={() => Linking.openURL(waLink(member.phone, reminderText(member, place, today)))}
        />
      </View>

      <View style={[styles.money, { backgroundColor: c.surface }]}>
        <T v="footnote" ink="muted">
          {due > 0 ? 'Still due' : 'Plan fee'}
        </T>
        <T v="display" ink={due > 0 ? 'red' : 'heroNum'} num style={{ marginTop: 2 }}>
          {due > 0 ? rs(due) : rs(member.fee)}
        </T>
        <View style={[styles.track, { backgroundColor: c.surface2 }]}>
          <View style={[styles.fill, { width: `${progress * 100}%`, backgroundColor: due > 0 ? c.amber : c.green }]} />
        </View>
        <T v="callout" ink="muted" num>
          {due > 0 ? `${rs(paidSoFar)} of ${rs(member.fee)} paid` : 'Paid in full'}
        </T>
      </View>

      <View style={styles.buttons}>
        {due > 0 ? (
          <Button label="Record payment" icon="wallet-outline" onPress={() => router.push({ pathname: '/pay/[id]', params: { id: member.id } })} />
        ) : null}
        <Button
          label="Renew"
          icon="refresh"
          variant={due > 0 ? 'secondary' : 'primary'}
          onPress={() => router.push({ pathname: '/renew/[id]', params: { id: member.id } })}
        />
      </View>

      {cardDue(member) ? (
        <View style={[styles.cardDue, { backgroundColor: c.accentWash, borderColor: c.accent }]}>
          <Ionicons name="card-outline" size={22} color={c.ink} />
          <View style={{ flex: 1 }}>
            <T v="headline">Card not given yet</T>
            <T v="callout" ink="ink2">
              Paid in full for this plan.
            </T>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => store.saveTerm(giveCard(member.term))}
            style={[styles.given, { backgroundColor: c.accent }]}
          >
            <T v="footnote" style={{ color: c.accentInk }}>
              Card given
            </T>
          </Pressable>
        </View>
      ) : null}

      <SectionHeader title="Plan" />
      <Group inset={16}>
        <KeyValue k="Plan" v={PLAN_LABEL[member.plan]} />
        <KeyValue k="Joined" v={shortDate(member.joinDate)} />
        <KeyValue k="Valid till" v={shortDate(member.expiryDate)} strong />
        <KeyValue k="Fee" v={rs(member.fee)} />
      </Group>

      <SectionHeader title="Payments" />
      <Group inset={16}>
        {payments.length > 0 ? (
          payments.map((p) => (
            <Pressable
              key={p.id}
              accessibilityRole="button"
              accessibilityLabel={`${rs(p.amount)} on ${shortDate(p.date)}${p.voidedAt ? ', voided' : ''}. Open receipt`}
              onPress={() => router.push({ pathname: '/receipt/[id]', params: { id: p.id } })}
              style={({ pressed }) => [styles.payment, pressed && { backgroundColor: c.surface2 }]}
            >
              <View style={{ flex: 1 }}>
                <T v="headline" num>
                  {shortDate(p.date)}
                </T>
                <T v="callout" ink="muted" num numberOfLines={1}>
                  {p.method === 'upi' ? 'UPI' : 'Cash'} · {p.receiptNo ?? 'no receipt'} · {store.staffName(p.createdBy)}
                </T>
              </View>
              <View style={{ alignItems: 'flex-end', gap: 3 }}>
                <T v="headline" num ink={p.voidedAt ? 'muted' : 'ink'} style={p.voidedAt ? styles.struck : undefined}>
                  {rs(p.amount)}
                </T>
                {p.voidedAt ? <Chip label="Voided" tone="red" /> : null}
              </View>
              <Ionicons name="chevron-forward" size={18} color={c.muted} />
            </Pressable>
          ))
        ) : (
          <Empty icon="wallet-outline" title="No payments yet" />
        )}
      </Group>
    </Screen>
  );
}

const styles = StyleSheet.create({
  back: { flexDirection: 'row', alignItems: 'center', minHeight: 44, alignSelf: 'flex-start', marginLeft: -8, paddingRight: 8 },
  head: { alignItems: 'center', marginTop: 4, marginBottom: 18 },
  name: { marginTop: 12, fontSize: 28, lineHeight: 34 },
  actions: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  action: { flex: 1, minHeight: 64, borderRadius: radii.lg, alignItems: 'center', justifyContent: 'center', gap: 4 },
  money: { borderRadius: radii.xl, padding: 20, gap: 6 },
  track: { height: 8, borderRadius: 4, overflow: 'hidden', marginTop: 8, marginBottom: 2 },
  fill: { height: 8, borderRadius: 4 },
  buttons: { gap: 10, marginTop: 12 },
  cardDue: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: radii.lg, borderWidth: 1.5, padding: 12, marginTop: 12 },
  given: { minHeight: 44, paddingHorizontal: 12, borderRadius: 12, justifyContent: 'center' },
  payment: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 10, minHeight: 60 },
  struck: { textDecorationLine: 'line-through' },
});
