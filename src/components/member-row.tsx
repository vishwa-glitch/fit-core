/**
 * One member in a list: avatar, name, plan and date, status chip, and a
 * one-tap WhatsApp nudge (decision 3). Tapping the row opens the member.
 */

import { router } from 'expo-router';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { Avatar, Chip, IconButton, T, type Tone } from '@/components/ui';
import { reminderText, waLink } from '@/data/messages';
import type { Member } from '@/data/model';
import { useStore } from '@/data/store';
import { PLAN_LABEL, balance, daysLeft, rs, shortDate, status } from '@/data/model';
import { useTheme } from '@/theme';

export function statusChip(member: Member, today: string, within?: number): { label: string; tone: Tone } {
  switch (status(member, today, within)) {
    case 'expired':
      return { label: 'Ended', tone: 'red' };
    case 'owing':
      return { label: 'Owes', tone: 'amber' };
    case 'ending': {
      const d = daysLeft(member, today);
      return { label: d === 0 ? 'Ends today' : `In ${d} ${d === 1 ? 'day' : 'days'}`, tone: 'blue' };
    }
    default:
      return { label: 'Paid', tone: 'green' };
  }
}

/** The second line: plan, then the date that matters for this status. */
export function rowSub(member: Member, today: string): string {
  const plan = PLAN_LABEL[member.plan];
  const d = daysLeft(member, today);
  const id = `#${member.number}`;
  if (d < 0) {
    const ago = Math.abs(d);
    return `${id} · ended ${ago}d ago`;
  }
  // The chip already says "Ends today"; repeating it here only truncates.
  if (d === 0) return `${id} · ${plan}`;
  return `${id} · till ${shortDate(member.expiryDate)}`;
}

export function MemberRow({
  member,
  today,
  gym,
  nudge = true,
}: {
  member: Member;
  today: string;
  gym: string;
  /** Show the WhatsApp button. */
  nudge?: boolean;
}) {
  const { c } = useTheme();
  const { endingWithin } = useStore();
  const chip = statusChip(member, today, endingWithin);
  const due = balance(member);

  // The row and the WhatsApp button are siblings, not nested: a button inside
  // a button is invalid on web and confuses screen readers on phones.
  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${member.name}, ${chip.label}${due > 0 ? `, ${rs(due)} due` : ''}`}
        onPress={() => router.push({ pathname: '/member/[id]', params: { id: member.id } })}
        style={({ pressed }) => [styles.open, pressed && { backgroundColor: c.surface2 }]}
      >
        <Avatar name={member.name} />
        <View style={styles.main}>
          <T v="headline" numberOfLines={1}>
            {member.name}
          </T>
          <T v="callout" ink="muted" numberOfLines={1} style={{ marginTop: 1 }}>
            {rowSub(member, today)}
          </T>
        </View>
        <View style={styles.end}>
          {due > 0 ? (
            <T v="headline" num>
              {rs(due)}
            </T>
          ) : null}
          <Chip label={chip.label} tone={chip.tone} />
        </View>
      </Pressable>
      {nudge ? (
        <View style={styles.nudge}>
          <IconButton
            icon="chatbubble-ellipses-outline"
            label={`Message ${member.name} on WhatsApp`}
            onPress={() => Linking.openURL(waLink(member.phone, reminderText(member, gym, today)))}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'stretch' },
  open: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 14, paddingRight: 8, paddingVertical: 10, minHeight: 66 },
  nudge: { justifyContent: 'center', paddingRight: 12 },
  main: { flex: 1, minWidth: 0 },
  end: { alignItems: 'flex-end', gap: 3 },
});
