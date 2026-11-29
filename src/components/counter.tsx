/**
 * Shared pieces for the counter screens.
 *
 * Everything is plain React Native (View / Text / Pressable) so the same code
 * renders in the browser and on the phone. No icons library: the design is type
 * and rules, and a missing font glyph on one target is a bug we do not need.
 */

import { Link, router } from 'expo-router';
import type { Href } from 'expo-router';
import type { ReactNode } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { Member } from '@/data/model';
import { PLAN_LABEL, balance, owes, rs, shortDate, status, statusLabel } from '@/data/model';
import { color, font, radius, space, tabular } from '@/theme';

const MAX_WIDTH = 760;

/** Page frame: paper background, one readable column, wide margins on desktop. */
export function Screen({ children }: { children: ReactNode }) {
  const { width } = useWindowDimensions();
  const gutter = width >= 720 ? space.xxl : space.lg;

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.page, { paddingHorizontal: gutter }]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.column}>{children}</View>
      </ScrollView>
    </SafeAreaView>
  );
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return <Text style={styles.eyebrow}>{children}</Text>;
}

export function Headline({ children }: { children: ReactNode }) {
  return <Text style={styles.headline}>{children}</Text>;
}

export function Lede({ children }: { children: ReactNode }) {
  return <Text style={styles.lede}>{children}</Text>;
}

export function Card({ children, tint }: { children: ReactNode; tint?: 'paper' | 'white' }) {
  return <View style={[styles.card, tint === 'paper' && styles.cardPaper]}>{children}</View>;
}

export function SectionTitle({ children, count }: { children: ReactNode; count?: number }) {
  return (
    <View style={styles.sectionTitle}>
      <Text style={styles.sectionTitleText}>{children}</Text>
      {count === undefined ? null : <Text style={styles.sectionCount}>{count}</Text>}
    </View>
  );
}

export function Rule() {
  return <View style={styles.rule} />;
}

/** The desk nav. Three screens, so no tab bar — a line of links does the job. */
export function Nav({ active }: { active: 'counter' | 'members' | 'owner' }) {
  const items: { key: 'counter' | 'members' | 'owner'; label: string; href: Href }[] = [
    { key: 'counter', label: 'Counter', href: '/' },
    { key: 'members', label: 'Members', href: '/members' },
    { key: 'owner', label: 'Owner', href: '/owner' },
  ];

  return (
    <View style={styles.nav}>
      {items.map((item) => {
        const isActive = item.key === active;
        return (
          <Link
            key={item.key}
            href={item.href}
            style={[styles.navItem, isActive && styles.navItemActive]}
            accessibilityState={{ selected: isActive }}
          >
            <Text style={[styles.navText, isActive && styles.navTextActive]}>{item.label}</Text>
          </Link>
        );
      })}
    </View>
  );
}

type ChipTone = 'alert' | 'warn' | 'accent' | 'muted';

const CHIP: Record<ChipTone, { bg: string; fg: string }> = {
  alert: { bg: color.alertWash, fg: color.alert },
  warn: { bg: color.warnWash, fg: color.warn },
  accent: { bg: color.accentWash, fg: color.accentInk },
  muted: { bg: '#EEF0EA', fg: color.muted },
};

export function Chip({ label, tone }: { label: string; tone: ChipTone }) {
  return (
    <View style={[styles.chip, { backgroundColor: CHIP[tone].bg }]}>
      <Text style={[styles.chipText, { color: CHIP[tone].fg }]}>{label}</Text>
    </View>
  );
}

function toneFor(member: Member, today: string): ChipTone {
  switch (status(member, today)) {
    case 'expired':
      return 'alert';
    case 'owing':
      return 'warn';
    case 'ending':
      return 'accent';
    default:
      return 'muted';
  }
}

export function StatusChip({ member, today }: { member: Member; today: string }) {
  return <Chip label={statusLabel(member, today)} tone={toneFor(member, today)} />;
}

/**
 * One member, one line. The right-hand figure is the thing the desk is looking
 * for: money still owed, otherwise the date the plan runs out.
 */
export function MemberRow({ member, today }: { member: Member; today: string }) {
  const owed = balance(member);
  const isOwed = owes(member);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${member.name}, ${statusLabel(member, today)}`}
      onPress={() => router.push({ pathname: '/member/[id]', params: { id: member.id } })}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={styles.rowMain}>
        <Text style={styles.rowName} numberOfLines={1}>
          {member.name}
        </Text>
        {/* Two lines at 390px: "3 months · expires 8 Jan · 984902211" is 227px
            wide in a 219px column, so one line clipped the last digit. */}
        <Text style={styles.rowMeta} numberOfLines={2}>
          {PLAN_LABEL[member.plan]} · expires {shortDate(member.expiryDate)} · {member.phone}
        </Text>
      </View>
      <View style={styles.rowRight}>
        {isOwed ? (
          <Text style={[styles.rowAmount, styles.rowAmountDue]}>{rs(owed)} left</Text>
        ) : (
          <Text style={styles.rowAmount}>{rs(member.fee)}</Text>
        )}
        <Text style={styles.rowMeta} numberOfLines={1}>
          {isOwed ? `of ${rs(member.fee)}` : 'settled'}
        </Text>
      </View>
    </Pressable>
  );
}

export function Stat({
  label,
  value,
  hint,
  emphasis,
}: {
  label: string;
  value: string;
  hint?: string;
  emphasis?: boolean;
}) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={[styles.statValue, emphasis && styles.statValueEmphasis]}>{value}</Text>
      {hint ? <Text style={styles.statHint}>{hint}</Text> : null}
    </View>
  );
}

export function Button({
  label,
  onPress,
  tone = 'solid',
}: {
  label: string;
  onPress: () => void;
  tone?: 'solid' | 'quiet';
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        tone === 'solid' ? styles.buttonSolid : styles.buttonQuiet,
        pressed && styles.pressed,
      ]}
    >
      <Text style={[styles.buttonText, tone === 'quiet' && styles.buttonTextQuiet]}>{label}</Text>
    </Pressable>
  );
}

/** Honest note where a control would be: says which milestone brings it. */
export function NotYet({ children }: { children: ReactNode }) {
  return (
    <View style={styles.notYet}>
      <Text style={styles.notYetText}>{children}</Text>
    </View>
  );
}

export function EmptyNote({ children }: { children: ReactNode }) {
  return <Text style={styles.empty}>{children}</Text>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: color.paper },
  scroll: { flex: 1 },
  page: { paddingBottom: space.xxl * 2, alignItems: 'center' },
  column: { width: '100%', maxWidth: MAX_WIDTH, gap: space.lg },

  eyebrow: {
    ...font.eyebrow,
    color: color.muted,
    textTransform: 'uppercase',
  },
  headline: { ...font.headline, color: color.ink },
  lede: { ...font.body, color: color.ink2 },

  card: {
    backgroundColor: color.card,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: color.rule,
    overflow: 'hidden',
  },
  cardPaper: { backgroundColor: '#FBFBF8' },

  sectionTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    marginBottom: -space.sm,
  },
  sectionTitleText: {
    ...font.smallStrong,
    color: color.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  sectionCount: {
    ...font.micro,
    ...tabular,
    color: color.ink2,
    backgroundColor: '#EAEDE5',
    borderRadius: radius,
    paddingHorizontal: space.sm,
    paddingVertical: 1,
    overflow: 'hidden',
  },

  rule: { height: 1, backgroundColor: color.rule },

  nav: { flexDirection: 'row', gap: space.xs },
  // 44px tall: a link in a line of text is 18px high, which is below the
  // minimum comfortable target for a thumb at the desk phone.
  navItem: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderRadius: radius,
  },
  navItemActive: { backgroundColor: color.accentWash },
  navText: { ...font.smallStrong, color: color.muted },
  navTextActive: { color: color.accentInk },

  chip: {
    borderRadius: radius,
    paddingHorizontal: space.sm,
    paddingVertical: 3,
    alignSelf: 'flex-start',
  },
  chipText: { ...font.micro, fontWeight: '700' },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: color.rule,
  },
  rowMain: { flex: 1, gap: 2 },
  rowRight: { alignItems: 'flex-end', gap: 2 },
  rowName: { ...font.bodyStrong, color: color.ink },
  rowMeta: { ...font.micro, color: color.muted },
  rowAmount: { ...font.bodyStrong, ...tabular, color: color.ink },
  rowAmountDue: { color: color.alert },

  stat: { flex: 1, minWidth: 132, gap: 2, padding: space.lg },
  statLabel: { ...font.micro, color: color.muted, textTransform: 'uppercase', letterSpacing: 0.8 },
  statValue: { ...font.title, ...tabular, color: color.ink },
  statValueEmphasis: { color: color.accentInk },
  statHint: { ...font.micro, color: color.muted },

  button: {
    borderRadius: radius,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    alignItems: 'center',
  },
  buttonSolid: { backgroundColor: color.accent },
  buttonQuiet: { backgroundColor: 'transparent', borderWidth: 1, borderColor: color.ruleStrong },
  buttonText: { ...font.bodyStrong, color: '#FFFFFF' },
  buttonTextQuiet: { color: color.ink2 },

  notYet: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: color.ruleStrong,
    borderRadius: radius,
    padding: space.md,
  },
  notYetText: { ...font.small, color: color.muted },

  empty: { ...font.small, color: color.muted, paddingHorizontal: space.lg, paddingVertical: space.lg },

  pressed: { opacity: 0.6 },
});

